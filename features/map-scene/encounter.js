// Controles del encuentro sobre el mapa. El estado de combate vive en encounters.data.
(function initMapEncounter(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const el = (id) => document.getElementById(id);

  function bindTitle(encounterId, narrator, name, notify) {
    const title = el("map-scene-title");
    const edit = el("map-scene-edit");
    const form = el("map-scene-rename");
    const input = el("map-scene-name");
    const cancel = el("map-scene-cancel");
    const save = el("map-scene-save");
    const editable = Boolean(encounterId && narrator);
    title.textContent = name;
    edit.disabled = !editable;
    edit.title = editable ? "Editar nombre del encuentro" : name;
    let disposed = false;

    function finish() {
      form.hidden = true;
      edit.hidden = false;
      edit.focus();
    }
    edit.onclick = () => {
      if (!editable) return;
      input.value = title.textContent;
      edit.hidden = true;
      form.hidden = false;
      input.setCustomValidity("");
      input.focus();
      input.select();
    };
    cancel.onclick = finish;
    form.onkeydown = (event) => {
      event.stopPropagation();
      if (event.key === "Escape" && !save.disabled) finish();
    };
    input.oninput = () => input.setCustomValidity("");
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (!editable || save.disabled) return;
      const next = input.value.trim();
      if (!next) {
        input.setCustomValidity("Ingresá un nombre para el encuentro.");
        input.reportValidity();
        return;
      }
      if (next === title.textContent) return finish();
      input.disabled = cancel.disabled = save.disabled = true;
      try {
        const { data, error } = await global.ABNShared.mapEncounters.rename(encounterId, next);
        if (disposed) return;
        if (error) throw error;
        title.textContent = data;
        finish();
      } catch (error) {
        if (!disposed) notify("No se pudo guardar el nombre. Volvé a intentarlo.", true);
      } finally {
        input.disabled = cancel.disabled = save.disabled = false;
      }
    };
    return () => {
      disposed = true;
      edit.disabled = true;
      form.hidden = true;
      edit.hidden = false;
      title.textContent = "";
    };
  }

  function serialOf(token) {
    if (!["archetype", "npc"].includes(token?.resource?.kind)) return "";
    return token.name.match(/\s+([1-9]\d{0,2})$/)?.[1] || "";
  }

  function numberBadge(token, serial) {
    const badge = document.createElement("span");
    badge.className = "token-serial";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = serial;
    const rgb = token.color;
    if (Number.isInteger(rgb)) {
      badge.style.setProperty("--token-color", "#" + rgb.toString(16).padStart(6, "0"));
      const [r, g, b] = [16, 8, 0].map((shift) => {
        const channel = ((rgb >> shift) & 255) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      badge.classList.toggle("on-light-token", r * .2126 + g * .7152 + b * .0722 > .179);
    }
    if (serial.length > 2) badge.classList.add("long-serial");
    return badge;
  }

  function bindTurns(opening, narrator, notify) {
    const panel = el("map-turns");
    const list = el("map-turns-list");
    const header = panel.querySelector(".turn-header");
    const fold = el("map-turns-toggle");
    const round = el("map-turns-round");
    const empty = el("map-turns-empty");
    const controls = el("map-turns-controls");
    const npcs = el("map-turns-npcs");
    const next = el("map-turns-next");
    const mode = el("map-turns-mode");
    const selectMode = el("map-turns-select");
    const exploreButton = el("map-turns-explore");
    const combatButton = el("map-turns-combat");
    global.ABNMapEngine?.drawAtlasIcons?.(selectMode);
    for (const button of [exploreButton, combatButton]) {
      ns.atlasControls.tooltip(button, () => ({ label: button.getAttribute("aria-label") }));
    }
    selectMode.onclick = controls.onclick = event => event.stopPropagation();
    for (const button of [npcs, next]) ns.atlasControls.tooltip(button, () => ({ label: button.title }));
    const turns = global.AEEncounterTurns;
    let disposed = false, preview = false, busy = false;
    let data, error, expanded, rows = [], showAll = false, firstSnapshot = true;
    panel.hidden = false;
    const gm = () => narrator && !preview;
    const participants = ns.participants.watch(opening, () => { if (data) render(); });

    function element(tag, className, text) {
      const node = document.createElement(tag);
      node.className = className;
      if (text != null) node.textContent = text;
      return node;
    }
    // La mesa 3D ilumina la propia ficha. El plano 2D conserva sus aros.
    function marker(className, cue, onPlace) {
      const ring = element("span", className);
      ring.hidden = true;
      ring.setAttribute("aria-hidden", "true");
      panel.before(ring);
      let current, stop;
      function follow(id, hasBadges = false) {
        ring.classList.toggle("has-badges", hasBadges);
        if (current === id) return;
        stop?.();
        stop = null;
        current = id;
        opening.view.setTokenCue?.(cue, id);
        ring.hidden = true;
        if (!id) return;
        stop = opening.view.followToken(id, (x, y, radius, _scale, _lift, marker) => {
          const h = marker?.halfHeight ?? radius;
          onPlace?.(marker?.bottomX ?? x, y + (radius ? h - radius + (marker?.caption ? 24 : 0) : 0), radius);
          ring.hidden = !radius;
          if (!radius) return;
          ring.style.left = (marker?.topX ?? x) + "px";
          ring.style.top = y + "px";
          ring.style.width = 2 * radius + "px";
          ring.style.height = 2 * h + "px";
        });
      }
      return { follow, remove() { stop?.(); opening.view.setTokenCue?.(cue, null); ring.remove(); } };
    }
    const activeRing = marker("turn-marker", "turn", (x, y, radius) => opening.movement?.place(x, y, radius));
    const spotlight = marker("turn-spotlight", "hover");
    const clearHover = () => spotlight.follow(null);
    let lastActiveId;
    function revealRow(row) {
      if (!row || !showAll) return;
      // Desplazar sólo la lista. La hoja puede estar abierta detrás del mapa.
      const box = list.getBoundingClientRect();
      const rect = row.getBoundingClientRect();
      if (rect.top < box.top) list.scrollTop += rect.top - box.top;
      else if (rect.bottom > box.bottom) list.scrollTop += rect.bottom - box.bottom;
    }

    // La selección es local. Marcar las filas sin recrear los controles ni cambiar el turno.
    function syncSelection(reveal = false) {
      const ids = new Set(gm() ? opening.view.selectedTokens : []);
      const tokens = opening.view.store.getState().tokens;
      // Varias copias del mismo PJ comparten una sola iniciativa.
      const sheets = new Set();
      for (const id of ids) {
        const sheet = tokens[id]?.characterSheetId;
        if (sheet) sheets.add(sheet);
      }
      let firstNew;
      rows.forEach(({ token }, index) => {
        const li = list.children[index];
        const selected = !!token && (ids.has(token.id) || sheets.has(token.characterSheetId));
        if (selected && !li.classList.contains("turn-selected")) firstNew ??= li;
        li.classList.toggle("turn-selected", selected);
      });
      if (reveal && firstNew) revealRow(firstNew);
      if (reveal) {
        opening.exploration?.selection();
        opening.movement?.selection();
      }
    }
    const stopSelection = narrator ? opening.view.onSelectionChange(() => syncSelection(true)) : null;
    // Una sola fila por participante. Plegar conserva el turno visible con sus
    // controles, sin buscar al actor fuera de la lista filtrada para esta vista.
    function syncFold() {
      panel.classList.toggle("turns-compact", !showAll);
      fold.setAttribute("aria-expanded", String(showAll));
      fold.setAttribute("aria-label", showAll ? "Plegar iniciativa" : "Mostrar toda la iniciativa");
      empty.hidden = !showAll || rows.length > 0;
      const current = list.querySelector("[aria-current]");
      list.hidden = showAll ? !rows.length : !current;
      for (const row of list.children) row.hidden = !showAll && row !== current;
    }
    function setListOpen(open) {
      firstSnapshot = false;
      showAll = open;
      clearHover();
      syncFold();
      if (showAll) revealRow(list.querySelector(".turn-selected") || list.querySelector("[aria-current]"));
    }
    header.onclick = () => setListOpen(!showAll);
    syncFold();
    list.onpointerleave = clearHover;
    global.addEventListener("blur", clearHover);

    function rollNpc(item, action = "score") {
      return save(action, item.id, turns.calculateInitiative({
        stats: { Destreza: item.profile.dex, Astucia: item.profile.wits },
      }));
    }

    const combat = ns.combatActions({
      opening, element, notify, participants,
      allowed: () => !disposed && gm() && !busy,
      redraw(id) {
        if (disposed || expanded !== id) return;
        render();
        const current = [...list.children].find((r) => r.dataset.id === id);
        current?.scrollIntoView?.({ block: "nearest" });
      },
    });

    function actions(item) {
      const box = element("div", "turn-actions");
      const row = element("div", "turn-action-row");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", "Acciones de " + item.name);
      box.append(row);
      function add(icon, label, run, subtitle) {
        const button = element("button", "btn-icon btn-icon--lg");
        button.type = "button";
        button.setAttribute("aria-label", label);
        button.append(ns.atlasControls.icon(icon));
        ns.atlasControls.tooltip(button, () => ({ label, subtitle }));
        button.onclick = () => {
          if (!disposed && gm() && !busy) run();
        };
        row.append(button);
        return button;
      }
      const hidden = !!item.token.hidden;
      add(hidden ? "eye" : "eye-off", hidden ? "Mostrar" : "Ocultar", () => {
        void opening.scene.updateTokens([item.token.id], { hidden: !hidden });
      });
      combat.append(item, box, add);
      if (!data.exploreId && pendingNpc(item)) add("list-ordered", "Tirar iniciativa", () => rollNpc(item));
      return box;
    }

    async function save(action, target = null, value = null) {
      if (!gm() || busy || disposed) return false;
      busy = true;
      const before = data;
      controls.inert = true;
      list.inert = true;
      try {
        const result = action === "follow"
          ? await global.supabase.rpc("set_map_follower", {
            p_encounter_id: opening.encounterId, p_target: target, p_leader: value,
          })
          : await global.supabase.rpc("change_map_initiative", {
            p_encounter_id: opening.encounterId, p_action: action, p_target: target, p_value: value,
            p_previous: action === "score" ? null : action === "exclude" ? removalState(target) : before,
          });
        if (result.error) throw result.error;
        if (!disposed && data === before) {
          data = result.data;
          participants.syncControl(data);
        }
        return true;
      } catch (err) {
        if (!disposed) notify(err.message === "take_pending" ? "Antes de pasar el turno, respondé el pedido de llevar." :
          err.code === "40001" ? "Cambió la iniciativa. Revisá el orden y volvé a intentar." :
          "No se pudo guardar la iniciativa.", true);
      } finally {
        busy = false;
        if (!disposed) {
          controls.inert = list.inert = false;
          render();
        }
      }
    }

    function initiativeMenu(tokenId) {
      if (!gm()) return [];
      const token = opening.view.store.getState().tokens[tokenId];
      const member = data?.instances?.find(r => !r.isExtraAction && (r.mapTokenId === tokenId ||
        (token?.characterSheetId && r.characterSheetId === token.characterSheetId)));
      if (!member || member.isSummon || !member.mapTokenId) return [];
      const items = [];
      if (!member.isPC && !token?.characterSheetId) {
        if (!rows.some(r => r.id === member.id)) {
          const add = { label: "Agregar", icon: "swords" };
          if (!data.activeInstanceId) return [{ ...add, type: "item", onClick: () => save("include", member.id) }];
          const item = { ...member, ...participants.get(member, false) };
          return [{ ...add, type: "submenu", children: [
            { type: "item", label: "Tirar iniciativa", icon: "list-ordered", disabled: !item.profile,
              onClick: () => rollNpc(item, "include") },
            { type: "item", label: "Al final", icon: "arrow-down-to-line", onClick: () => save("include", member.id, 0) },
          ] }];
        }
        items.push({ type: "item", label: "Remover", icon: "swords", onClick: () => save("exclude", member.id) });
      }
      const follow = followerMenu(member);
      if (follow) items.push(follow);
      return items;
    }

    function followerMenu(member) {
      const byId = new Map(rows.map(r => [r.id, r]));
      const candidates = rows.filter(r => {
        if (!r.mapTokenId || r.isExtraAction || r.isSummon) return false;
        // No ofrecerse a uno mismo ni a los propios seguidores.
        for (let ancestor = r; ancestor; ancestor = byId.get(ancestor.followsId)) {
          if (ancestor.id === member.id) return false;
        }
        return true;
      });
      if (!candidates.length && !member.followsId) return null;
      const option = leader => ({
        type: "item", label: leader?.name || "Iniciativa propia",
        icon: leader ? leader.concealed ? "eye-off" : "user" : "list-ordered",
        checked: (member.followsId ?? null) === (leader?.id ?? null),
        onClick: () => save("follow", member.id, leader?.id ?? null),
      });
      return { type: "submenu", label: "Seguir en iniciativa", icon: "corner-down-right",
        children: [option(null), ...candidates.map(option)] };
    }

    function score(item) {
      if (item.followsId && !item.isExtraAction) {
        const link = element("span", "turn-branch");
        const leader = rows.find(r => r.id === item.followsId);
        const hint = leader ? "Sigue a " + leader.name : "Seguidor";
        link.title = hint;
        link.setAttribute("role", "img");
        link.setAttribute("aria-label", hint);
        if (!leader) {
          // No conectar visualmente al seguidor con otro PJ cuando el líder está oculto.
          link.classList.add("turn-branch-loose");
          link.append(ns.atlasControls.icon("corner-down-right"));
        }
        return link;
      }
      if (data.exploreId) return exploration.check(item) || element("span", "turn-score explore-npc", "·");
      const editable = gm() && !item.isExtraAction;
      const field = element(editable ? "input" : "span", "turn-score");
      const value = item.isExtraAction ? "⚡" : item.initiative;
      if (!editable) {
        field.textContent = value ?? "—";
        return field;
      }
      field.type = "text";
      field.inputMode = "numeric";
      field.maxLength = 3;
      field.placeholder = "—";
      field.value = value ?? "";
      field.title = "Editar iniciativa";
      field.setAttribute("aria-label", "Iniciativa de " + item.name);
      field.onfocus = () => field.select();
      field.oninput = () => { field.dataset.dirty = "true"; };
      field.onkeydown = (e) => {
        if (e.key === "Escape") {
          field.value = value ?? "";
          delete field.dataset.dirty;
        }
        if (e.key === "Enter" || e.key === "Escape") field.blur();
      };
      field.onblur = () => {
        if (!field.dataset.dirty || !field.isConnected || disposed || !gm()) return;
        const raw = field.value.trim();
        if (!/^[0-9]{0,3}$/.test(raw)) {
          field.value = value ?? "";
          notify("Usá un valor de 0 a 999 o dejalo vacío.", true);
          return;
        }
        const change = raw ? Number(raw) : null;
        if (change !== (value ?? null)) void save("score", item.id, change);
      };
      return field;
    }

    function entry(item) {
      const li = element("li", "turn-entry");
      li.dataset.id = item.id;
      if (item.branchContinues) li.classList.add("turn-branch-continues");
      if (item.concealed) li.classList.add("turn-concealed");
      if (item.id === data.activeInstanceId) li.setAttribute("aria-current", "step");
      const line = element("div", "turn-line");
      const token = item.token;
      const body = element(token ? "button" : "div", "turn-person");
      const avatar = element("span", "turn-avatar");
      const label = item.serial ? token.name.slice(0, -item.serial.length).trimEnd() : token?.name || item.name;
      if (token?.resource?.summonType === "tentacle") avatar.classList.add("turn-tentacle");
      avatar.dataset.initial = label.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
      if (Number.isInteger(token?.color)) {
        avatar.style.setProperty("--token-color", "#" + token.color.toString(16).padStart(6, "0"));
      }
      if (token?.imageUrl) {
        const img = element("img", "");
        img.alt = "";
        img.onerror = () => img.remove();
        img.src = token.imageUrl;
        avatar.append(img);
      }
      if (item.serial) avatar.append(numberBadge(token, item.serial));
      if (item.concealed) {
        const badge = element("span", "turn-hidden");
        badge.setAttribute("role", "img");
        badge.setAttribute("aria-label", "Oculto para los jugadores");
        badge.title = "Oculto para los jugadores";
        badge.append(ns.atlasControls.icon("eye-off"));
        avatar.append(badge);
      }
      const info = element("span", "turn-info");
      info.append(element("span", "turn-name", item.name));
      const tags = [];
      if (item.isExtraAction) tags.push("Acción adicional");
      else if (!narrator && item.followsId && item.canRead && !opening.scene.ownsSheet?.(item.characterSheetId)) tags.push("Tu seguidor");
      else if (item.isPC) tags.push(!narrator && item.canRead ? "Tu personaje" : "PJ");
      else if (item.token) tags.push("PNJ");
      if (item.profile?.down) tags.push("Fuera de acción");
      if (item.explore?.done) tags.push("Listo");
      else if (item.explore && (gm() || item.canRead && (item.isPC || item.isSummon))) {
        if (item.explore.exhausted) tags.push("Sin movimiento");
        else if (item.explore.used) tags.push("Acción utilizada");
      }
      const meta = element("span", "turn-meta", tags.join(" · "));
      if (item.profile && !item.isExtraAction && !item.profile.down) {
        const { remaining, max } = item.profile;
        const bar = element("span", "turn-health");
        bar.title = ["Salud " + remaining + " / " + max, item.profile.condition].filter(Boolean).join(" · ");
        bar.setAttribute("aria-label", bar.title);
        for (let i = 0; i < Math.min(max, 12); i++) bar.append(element("i", i < remaining ? "filled" : ""));
        meta.append(bar);
      }
      if (tags.length) info.append(meta);
      body.append(avatar, info);
      if (gm() && token) {
        const check = element("span", "turn-selection");
        check.setAttribute("role", "img");
        check.setAttribute("aria-label", "Seleccionado en el mapa");
        check.append(ns.atlasControls.icon("check"));
        body.append(check);
      }
      if (token) {
        body.type = "button";
        body.title = "Centrar en " + item.name;
        body.onclick = () => {
          if (!opening.view.centerToken(token.id)) {
            notify("El personaje está fuera de tu campo de visión.");
            return;
          }
          if (showAll && panel.offsetWidth > panel.parentElement.clientWidth / 2) setListOpen(false);
        };
        li.onpointerenter = (event) => {
          if (event.pointerType !== "touch") spotlight.follow(token.id);
        };
        li.onpointerleave = clearHover;
      }
      line.append(score(item), body);
      li.append(line);
      if (gm() && token && !item.isExtraAction) {
        const toggle = element("button", "btn-icon turn-toggle");
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", String(expanded === item.id));
        toggle.setAttribute("aria-label", "Acciones de " + item.name);
        toggle.append(ns.atlasControls.icon("chevron-down"));
        toggle.onclick = () => {
          combat.reset();
          expanded = expanded === item.id ? null : item.id;
          render();
          const selected = [...list.children].find((r) => r.dataset.id === item.id);
          selected?.querySelector(".turn-toggle")?.focus({ preventScroll: true });
          selected?.scrollIntoView?.({ block: "nearest" });
        };
        line.append(toggle);
        if (expanded === item.id) li.append(actions(item));
      }
      return li;
    }

    const eligible = (r) => !!r.profile && !r.profile.down;
    const pendingNpc = (r) => !r.isPC && !r.followsId && !r.isExtraAction && !!r.profile && !r.profile.down && r.initiative == null;

    opening.centerCharacter = participants.centerCharacter;
    opening.pings = ns.bindPings(opening, participants, element);
    const magic = ns.tokenMagic.bind({ opening, panel, notify, gm, participants, numberBadge,
      preview: () => preview, activeId: () => data?.activeInstanceId, roster: () => data?.instances || [] });
    const movement = opening.movement = ns.turnMovement.bind({ opening, panel, gm, notify, preview: () => preview });
    function apply(latest) { data = latest; participants.syncControl(data); render(); }
    // Los avisos del Narrador (descubrimientos y pedidos de llevar) se apilan arriba del mapa.
    const alerts = element("div", "map-alert-stack");
    panel.before(alerts);
    const discovery = opening.discovery = ns.discovery.bind({
      opening, panel, alerts, gm, element, notify, apply, combat: () => save("prepare"),
    });
    const takes = opening.takes = ns.takes.bind({ opening, gm, alerts, element, notify, apply });
    const exploration = opening.exploration = ns.exploration.bind({
      opening, panel, gm, preview: () => preview, movement, notify,
      apply,
    });
    opening.tokenActions = (id) => {
      const entries = magic.entries(id);
      entries.push(...initiativeMenu(id));
      entries.push(...discovery.menu("npc", id));
      return entries;
    };
    function render() {
      const all = Array.isArray(data?.instances) ? data.instances : [];
      opening.playerPreview?.sync(all);
      const source = new Map(all.map((i) => [i.id, i]));
      rows = [];
      const exploring = !!data?.exploreId;
      const mapRows = [];
      const included = new Set();
      // Compatibilidad con grupos configurados antes de inInitiative.
      const leaders = new Set(all.filter(i => i.followsId && !i.isSummon).map(i => i.followsId));
      for (const item of turns.turnOrder(all)) {
        if (exploring && (item.isExtraAction || (!gm() && !item.explore))) continue;
        const owner = item.isExtraAction || item.extraActionSourceInstanceId ? source.get(item.extraActionSourceInstanceId) : item;
        if (!owner) continue;
        // turnOrder visita al líder antes que a su rama. Resolver antes de filtrar
        // ocultos para que la visibilidad nunca cambie la participación.
        const parent = item.extraActionSourceInstanceId || item.followsId;
        const participating = parent ? included.has(parent) : item.isPC || !item.mapTokenId ||
          (item.inInitiative ?? (item.initiative != null || leaders.has(item.id)));
        if (participating) included.add(item.id);
        const ref = participants.get(owner, preview);
        const concealed = item.visible === false || owner.visible === false || ref.token?.hidden;
        if (concealed && !gm()) continue;
        const row = { ...item, isExtraAction: owner !== item, name: item.name || "Sin nombre", ...ref, serial: serialOf(ref.token), concealed: !!concealed };
        mapRows.push(row);
        if (participating) rows.push(row);
      }
      // Dibujar el árbol después de filtrar ocultos. Los números, retratos y
      // botones conservan sus columnas aunque haya varios niveles de seguidores.
      const visible = new Set(rows.map(r => r.id));
      for (let i = 0; i < rows.length - 1; i++) {
        const current = rows[i], after = rows[i + 1];
        current.branchContinues = !current.isExtraAction && current.followsId && visible.has(current.followsId)
          && !after.isExtraAction && after.followsId && visible.has(after.followsId);
      }
      const activeRow = rows.find((r) => r.id === data?.activeInstanceId);
      magic.render(mapRows);
      const actor = source.get(activeRow?.extraActionSourceInstanceId || activeRow?.id);
      discovery.render(data);
      takes.render(data);
      exploration.render(data, rows);
      if (!exploring) movement.render(data, activeRow, actor);
      activeRing.follow(activeRow?.token?.id, Object.values(actor?.conditions || {}).some(Boolean));
      next.hidden = opening.scene.scene.status !== "in_game";
      next.disabled = !rows.some((r) => eligible(r) && !r.isExtraAction && r.turnInitiative != null);
      const focus = document.activeElement;
      const editing = list.contains(focus) && focus.matches("input") && focus.dataset.dirty && gm() &&
        rows.find((r) => r.id === focus.closest("li").dataset.id);
      const content = rows.map(entry);
      if (editing) {
        const replacement = content[rows.indexOf(editing)].querySelector("input");
        if (replacement) {
          replacement.value = focus.value;
          replacement.dataset.dirty = "true";
        }
      }
      if (list.contains(focus)) focus.onblur = null;
      clearHover();
      list.replaceChildren(...content);
      syncSelection();
      ns.atlasControls.dropStaleTooltip();
      global.ABNMapEngine?.drawAtlasIcons?.(list);
      if (editing) {
        const updated = content[rows.indexOf(editing)].querySelector("input");
        updated?.focus({ preventScroll: true });
        updated?.setSelectionRange(updated.value.length, updated.value.length);
      }
      empty.textContent = error ? "No se pudo leer la iniciativa." : "Todavía no hay participantes.";
      const active = !!data?.activeInstanceId;
      round.textContent = active ? "Ronda " + (data.round || 1) : !rows.length ? "" : rows.length + (rows.length === 1 ? " participante" : " participantes");
      // Al entrar a un combate en curso, abrir una vez. Después respetar la elección
      // local incluso si un turno oculto o una invocación retirada deja la lista vacía.
      if (firstSnapshot && data) {
        showAll = !!activeRow;
        firstSnapshot = false;
      }
      syncFold();
      if (activeRow?.id !== lastActiveId) revealRow(list.querySelector("[aria-current]"));
      lastActiveId = activeRow?.id;
      const playing = opening.scene.scene.status === "in_game";
      const combatMode = active || data?.combatReady;
      const paused = exploring && !!data.explorePaused;
      panel.dataset.mode = !playing ? "idle" : exploring ? "explore" : combatMode ? "combat" : "idle";
      panel.classList.toggle("explore-paused", paused);
      // La vista de jugador muestra el mismo modo de la mesa, sin poder cambiarlo.
      selectMode.hidden = !playing || !data;
      selectMode.setAttribute("aria-disabled", String(!gm()));
      exploreButton.setAttribute("aria-pressed", String(exploring));
      combatButton.setAttribute("aria-pressed", String(!exploring));
      exploreButton.disabled = combatButton.disabled = !gm() || busy;
      mode.hidden = !selectMode.hidden && !paused;
      mode.textContent = paused ? "En pausa" : "Iniciativa";
      controls.hidden = !gm() || !rows.length || exploring;
      if (exploring) {
        const groups = rows.filter(r => r.explore?.leader === r.id);
        const done = groups.filter(r => r.explore.done).length;
        round.textContent = "Ronda " + data.exploreRound + " · " + done + "/" + groups.length;
        round.title = "Grupos que terminaron";
      } else round.title = "";
      npcs.hidden = !rows.some(pendingNpc);
      npcs.title = "Tirar iniciativa de los PNJ sin resultado, incluidos los ocultos";
      next.title = next.disabled ? "Hace falta un participante con iniciativa." : active ? "Siguiente turno" : "Iniciar combate";
      next.setAttribute("aria-label", active ? "Siguiente turno" : "Iniciar combate");
      if (gm() && data?.dismissedTurn) round.textContent += " · Invocación retirada";
    }

    npcs.onclick = async () => {
      for (const r of rows.filter(pendingNpc)) {
        if (disposed || !gm()) break;
        const current = rows.find((t) => t.id === r.id);
        if (!current || !pendingNpc(current)) continue;
        if (!await rollNpc(current)) break;
      }
    };
    function removalState(id) {
      const leaving = new Set([id]);
      for (const r of rows) {
        if ((!r.isPC && leaving.has(r.followsId)) || leaving.has(r.extraActionSourceInstanceId)) leaving.add(r.id);
      }
      if (!leaving.has(data.activeInstanceId) && !leaving.has(data.dismissedTurn?.followsId)) return { snapshot: data };
      const state = nextState(leaving);
      return { snapshot: data, nextId: state.activeInstanceId, round: state.round };
    }

    function nextState(leaving = new Set()) {
      const state = {
        round: data.round || 1, activeInstanceId: data.activeInstanceId,
        instances: rows.filter((r) => r.turnInitiative != null).map((r) => ({
          ...r, canAct: !leaving.has(r.id) && eligible(r), health: r.profile?.remaining ?? 0,
        })),
      };
      // Usar su posición al calcular el siguiente turno sin devolverla al mapa ni a la lista.
      if (data.dismissedTurn && data.dismissedTurn.id === state.activeInstanceId) {
        state.instances.push({ ...data.dismissedTurn, canAct: false });
      }
      if (!turns.nextTurn(state)) state.activeInstanceId = null;
      return state;
    }
    function advanceTurn() {
      const state = nextState();
      if (state.activeInstanceId) void save("advance", state.activeInstanceId, state.round);
    }
    next.onclick = advanceTurn;
    function changeMode(event) {
      if (!gm() || busy || selectMode.hidden || event.currentTarget.getAttribute("aria-pressed") === "true") return;
      const toCombat = event.currentTarget === combatButton;
      if (!toCombat && !global.confirm("¿Finalizar el combate? Se limpian las iniciativas y las acciones extra y empieza una ronda de exploración.")) return;
      exploreButton.disabled = combatButton.disabled = true;
      void save(toCombat ? "prepare" : "reset");
    }
    exploreButton.onclick = combatButton.onclick = changeMode;
    opening.updateTurns = render;
    opening.turnsPreview = (enabled) => {
      combat.reset();
      preview = enabled;
      expanded = null;
      render();
    };
    const stop = global.ABNShared.mapEncounters.watchTurns(opening.encounterId, (latest, failure) => {
      data = latest;
      error = failure;
      participants.syncControl(error ? null : data);
      render();
    });
    return () => {
      disposed = true;
      stop();
      stopSelection?.();
      discovery.stop();
      delete opening.discovery;
      takes.stop();
      delete opening.takes;
      alerts.remove();
      exploration.stop();
      delete opening.exploration;
      movement.stop();
      delete opening.movement;
      magic.stop();
      opening.pings.stop();
      delete opening.pings;
      delete opening.centerCharacter;
      opening.tokenActions = null;
      participants.stop();
      global.removeEventListener("blur", clearHover);
      header.onclick = list.onpointerleave = null;
      activeRing.remove();
      spotlight.remove();
      panel.hidden = true;
      controls.inert = list.inert = false;
      opening.updateTurns = opening.turnsPreview = null;
      exploreButton.onclick = combatButton.onclick = null;
      npcs.onclick = next.onclick = selectMode.onclick = controls.onclick = null;
      list.replaceChildren();
      ns.atlasControls.dropStaleTooltip();
      round.textContent = "";
    };
  }

  ns.bindEncounter = (opening, notify) => {
    const narrator = opening.scene.role === "narrator";
    const stopTitle = bindTitle(opening.encounterId, narrator, opening.scene.scene.name, notify);
    const stopTurns = opening.encounterId ? bindTurns(opening, narrator, notify) : null;
    return () => {
      stopTitle();
      stopTurns?.();
    };
  };
})(window);
