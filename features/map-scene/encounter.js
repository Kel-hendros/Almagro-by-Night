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

  function bindTurns(opening, narrator, notify) {
    const panel = el("map-turns");
    const list = el("map-turns-list");
    const round = el("map-turns-round");
    const empty = el("map-turns-empty");
    const controls = el("map-turns-controls");
    const npcs = el("map-turns-npcs");
    const next = el("map-turns-next");
    const reset = el("map-turns-reset");
    const turns = global.AEEncounterTurns;
    let disposed = false, preview = false, busy = false;
    let data, error, expanded, rows = [], startedOnce = false;
    panel.hidden = false;
    panel.open = false;
    const gm = () => narrator && !preview;
    const participants = ns.participants.watch(opening, () => { if (data) render(); });

    function element(tag, className, text) {
      const node = document.createElement(tag);
      node.className = className;
      if (text != null) node.textContent = text;
      return node;
    }
    function profileDetails(item) {
      const box = element("div", "turn-profile");
      const p = item.profile;
      if (!p) {
        box.textContent = "Ficha no disponible.";
        return box;
      }
      const line = (key, value) => {
        const row = element("div", "turn-attribute");
        row.append(element("span", "", key), element("span", "", value));
        box.append(row);
      };
      line("Salud", [p.condition, p.remaining + " / " + p.max].filter(Boolean).join(" · "));
      line("Destreza", p.dex);
      line("Astucia", p.wits);
      if (item.token?.speed != null) line("Velocidad manual", item.token.speed + " m");
      if (!p.speeds.length) line("Movimiento", "Inmóvil");
      for (const speed of p.speeds) {
        const current = item.token?.speed == null && (item.token?.speedKind || p.speeds[0]?.name) === speed.name;
        line(speed.name, speed.speed + " m" + (current ? " ✓" : ""));
      }
      if (p.disciplines.length) line("Disciplinas", p.disciplines.join(" · "));
      if (p.powers.length) line("Poderes de mapa", p.powers.join(" · "));
      return box;
    }

    async function save(action, target = null, value = null) {
      if (!gm() || busy || disposed) return false;
      busy = true;
      const before = data;
      controls.inert = true;
      list.inert = true;
      try {
        const result = await global.supabase.rpc("change_map_initiative", {
          p_encounter_id: opening.encounterId, p_action: action, p_target: target, p_value: value,
          p_previous: action === "score" ? null : before,
        });
        if (result.error) throw result.error;
        if (!disposed && data === before) data = result.data;
        return true;
      } catch (err) {
        if (!disposed) notify(err.code === "40001" ? "Cambió la iniciativa. Revisá el orden y volvé a intentar." :
          "No se pudo guardar la iniciativa.", true);
      } finally {
        busy = false;
        if (!disposed) {
          controls.inert = list.inert = false;
          render();
        }
      }
    }

    function score(item) {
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
      if (item.concealed) li.classList.add("turn-concealed");
      if (item.id === data.activeInstanceId) li.setAttribute("aria-current", "step");
      const line = element("div", "turn-line");
      const show = item.canRead && !item.isExtraAction;
      const body = element(show ? "button" : "div", "turn-person");
      const avatar = element("span", "turn-avatar");
      const token = item.token;
      const label = token?.name || item.name;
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
      else if (item.isPC) tags.push(!narrator && item.canRead ? "Tu personaje" : "PJ");
      else if (item.token) tags.push("PNJ");
      if (item.profile?.down) tags.push("Fuera de acción");
      const meta = element("span", "turn-meta", tags.join(" · "));
      if (item.profile && !item.isExtraAction && !item.profile.down) {
        const { remaining, max } = item.profile;
        const bar = element("span", "turn-health");
        bar.title = "Salud " + remaining + " / " + max;
        bar.setAttribute("aria-label", bar.title);
        for (let i = 0; i < Math.min(max, 12); i++) bar.append(element("i", i < remaining ? "filled" : ""));
        meta.append(bar);
      }
      if (tags.length) info.append(meta);
      body.append(avatar, info);
      if (show) {
        body.type = "button";
        body.setAttribute("aria-expanded", String(expanded === item.id));
        body.title = "Ver datos de " + item.name;
        body.onclick = () => {
          expanded = expanded === item.id ? null : item.id;
          render();
          const selected = [...list.children].find((r) => r.dataset.id === item.id);
          selected?.querySelector("button")?.focus({ preventScroll: true });
          selected?.scrollIntoView?.({ block: "nearest" });
        };
        body.append(element("span", "turn-chevron"));
      }
      line.append(score(item), body);
      li.append(line);
      if (show && expanded === item.id) li.append(profileDetails(item));
      return li;
    }

    const eligible = (r) => !r.concealed && !!r.profile && !r.profile.down;
    const pendingNpc = (r) => !r.isPC && !!r.profile && !r.profile.down && r.initiative == null;

    function render() {
      const all = Array.isArray(data?.instances) ? data.instances : [];
      const source = new Map(all.map((i) => [i.id, i]));
      rows = [];
      for (const item of all) {
        const owner = item.isExtraAction || item.extraActionSourceInstanceId ? source.get(item.extraActionSourceInstanceId) : item;
        if (!owner) continue;
        const ref = participants.get(owner, preview);
        const concealed = item.visible === false || owner.visible === false || ref.token?.hidden;
        if (concealed && !gm()) continue;
        rows.push({ ...item, isExtraAction: owner !== item, name: item.name || "Sin nombre", ...ref, concealed: !!concealed });
      }
      rows.sort((a, b) => Number(a.concealed) - Number(b.concealed) ||
        Number(!!a.isExtraAction) - Number(!!b.isExtraAction) || (b.initiative ?? -Infinity) - (a.initiative ?? -Infinity));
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
      list.replaceChildren(...content);
      global.ABNMapEngine?.drawAtlasIcons?.(list);
      if (editing) {
        const updated = content[rows.indexOf(editing)].querySelector("input");
        updated?.focus({ preventScroll: true });
        updated?.setSelectionRange(updated.value.length, updated.value.length);
      }
      empty.hidden = rows.length > 0;
      empty.textContent = error ? "No se pudo leer la iniciativa." : "Todavía no hay participantes.";
      const active = !!list.querySelector("[aria-current]");
      round.textContent = !rows.length ? "" : active ? "Ronda " + (data.round || 1) : rows.length + (rows.length === 1 ? " participante" : " participantes");
      if (active && !startedOnce) panel.open = true;
      if (active) startedOnce = true;
      if (!data?.activeInstanceId) startedOnce = false;
      controls.hidden = !gm() || !rows.length;
      npcs.hidden = !rows.some(pendingNpc);
      npcs.title = "Tirar iniciativa de los PNJ sin resultado, incluidos los ocultos";
      next.hidden = opening.scene.scene.status !== "in_game";
      next.disabled = !rows.some((r) => eligible(r) && !r.isExtraAction && r.initiative != null);
      next.title = next.disabled ? "Hace falta un participante visible con iniciativa que pueda actuar." : "";
      next.textContent = active ? "Siguiente turno" : "Iniciar combate";
      reset.disabled = !active && !rows.some((r) => r.initiative != null);
      reset.title = active ? "Finalizar combate" : "Reiniciar iniciativa";
      reset.setAttribute("aria-label", reset.title);
    }

    npcs.onclick = async () => {
      for (const r of rows.filter(pendingNpc)) {
        if (disposed || !gm()) break;
        const current = rows.find((t) => t.id === r.id);
        if (!current || !pendingNpc(current)) continue;
        const value = turns.calculateInitiative({
          stats: { Destreza: current.profile.dex, Astucia: current.profile.wits },
        });
        if (!await save("score", current.id, value)) break;
      }
    };
    next.onclick = () => {
      const state = {
        round: data.round || 1, activeInstanceId: data.activeInstanceId,
        instances: rows.filter((r) => r.initiative != null).map((r) => ({
          ...r, visible: eligible(r), health: r.profile?.remaining ?? 1,
        })),
      };
      if (turns.nextTurn(state) && state.activeInstanceId) void save("advance", state.activeInstanceId, state.round);
    };
    reset.onclick = () => {
      if (global.confirm("¿Reiniciar la iniciativa y volver a la primera ronda? Se quitarán las acciones adicionales.")) {
        void save("reset");
      }
    };
    opening.updateTurns = render;
    opening.turnsPreview = (enabled) => {
      preview = enabled;
      expanded = null;
      render();
    };
    const stop = global.ABNShared.mapEncounters.watchTurns(opening.encounterId, (latest, failure) => {
      data = latest;
      error = failure;
      render();
    });
    return () => {
      disposed = true;
      stop();
      participants.stop();
      panel.hidden = true;
      controls.inert = list.inert = false;
      opening.updateTurns = opening.turnsPreview = null;
      npcs.onclick = next.onclick = reset.onclick = null;
      list.replaceChildren();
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
