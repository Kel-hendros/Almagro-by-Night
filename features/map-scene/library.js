// Biblioteca del narrador. La crónica administra los originales y la mesa coloca sus tokens.
(function initMapLibrary(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});
  const TOKEN_COLORS = [0x8e2b3a, 0x2f5d8a, 0x6b4a8c, 0x4d6b3c, 0x9a6a1f, 0x3c7a78, 0x7a3c5f];
  const categories = { all: "Todos", pc: "PJ", npc: "PNJ", archetype: "Arquetipos", object: "Objetos", decor: "Decorados" };
  const labels = { pc: "PJ", npc: "PNJ", archetype: "Arquetipo", object: "Objeto", decor: "Decorado" };
  const repeatable = (item) => item.kind === "archetype" || item.kind === "decor";
  const normalize = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  async function resources(chronicleId, signal) {
    const db = global.supabase;
    const { data } = await global.abnGetSession();
    const user = data?.session?.user;
    if (!user || signal.aborted) throw new Error("Sesión no disponible");
    const results = await Promise.allSettled([
      db.from("chronicle_characters").select("character:character_sheets(id, name, avatar_url)")
        .eq("chronicle_id", chronicleId).abortSignal(signal),
      db.from("chronicle_entities").select("id, name, kind, image_url, summary, tags")
        .eq("chronicle_id", chronicleId).in("kind", ["npc", "object"]).is("archived_at", null).abortSignal(signal),
      db.from("templates").select("id, name, data").eq("type", "npc")
        .or("user_id.eq." + user.id + ",is_system.eq.true").abortSignal(signal),
      db.from("encounter_design_assets").select("id, name, image_path, tags, silhouette, length_meters")
        .in("category", ["decor", "prop"])
        .or("chronicle_id.eq." + chronicleId + ",and(chronicle_id.is.null,or(owner_user_id.eq." + user.id + ",is_shared.eq.true))")
        .abortSignal(signal),
    ]);
    const unavailable = [];
    function rows(index, source) {
      const response = results[index];
      if (response.status === "fulfilled" && !response.value.error) return response.value.data || [];
      unavailable.push(source);
      return [];
    }
    const items = [];
    function add(kind, row, image, tags) {
      const name = row.name?.trim() || "Sin nombre";
      const cleanTags = global.ABNShared.tags.dedupe(Array.isArray(tags) ? tags : []);
      items.push({
        kind, name, id: row.id, image, tags: cleanTags, data: row.data,
        silhouette: row.silhouette, lengthMeters: row.length_meters,
        summary: row.length_meters > 0 ? "Lado mayor · " + row.length_meters.toLocaleString("es-AR", { maximumFractionDigits: row.length_meters < 0.01 ? 4 : 2 }) + " m" : row.summary,
        search: normalize([name, ...cleanTags].join(" ")),
        color: TOKEN_COLORS[items.length % TOKEN_COLORS.length],
      });
    }
    for (const { character } of rows(0, "PJ")) {
      if (character) add("pc", character, character.avatar_url);
    }
    for (const row of rows(1, "Mundo")) add(row.kind, row, row.image_url, row.tags);
    for (const row of rows(2, "arquetipos")) add("archetype", row, null, row.data?.tags);
    for (const row of rows(3, "decorados")) {
      if (!row.image_path) continue;
      const url = db.storage.from("encounter-assets").getPublicUrl(row.image_path).data.publicUrl;
      add("decor", row, url, row.tags);
    }
    const order = Object.keys(categories);
    items.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name, "es"));
    return { items, unavailable };
  }

  function present(item, tokens) {
    if (item.kind === "pc") return tokens.some((t) => t.characterSheetId === item.id);
    if (item.kind === "npc" || item.kind === "object") return tokens.some((t) => t.resource?.entityId === item.id);
    return false;
  }

  // Las imágenes anteriores a la migración también llevan su silueta al mapa.
  async function prepareDecor(item) {
    if (item.silhouette?.version === 1 && item.silhouette.aspect > 0 && item.silhouette.rings?.length) return;
    const { silhouetteOf } = await import("../../map-engine/dist/abn-decor.js");
    item.silhouette = await silhouetteOf(item.image);
  }

  // El motor guarda el ancho de la imagen completa en casillas. La medida de la
  // biblioteca corresponde al lado mayor visible, sin los márgenes transparentes.
  function decorWidth(item, metersPerCell) {
    if (!(item.lengthMeters > 0)) return 1;
    const { aspect, rings } = item.silhouette;
    const points = rings.flat();
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const visibleWidth = Math.max(...xs) - Math.min(...xs);
    const visibleHeight = (Math.max(...ys) - Math.min(...ys)) / aspect;
    const longest = Math.max(visibleWidth, visibleHeight);
    const width = item.lengthMeters / metersPerCell / longest;
    return Number.isFinite(width) && width > 0 ? width : 1;
  }

  function makeTokens(view, selected, hidden) {
    const state = view.store.getState();
    const existing = Object.values(state.tokens);
    const names = new Set(existing.map((token) => token.name));
    const tokens = [];
    for (const [item, count] of selected) {
      if (present(item, existing)) continue;
      const width = item.kind === "decor" ? decorWidth(item, state.grid.metersPerCell ?? 1) : null;
      let number = 1;
      for (let i = 0; i < count; i++) {
        const token = { name: item.name, imageUrl: item.image || null, color: item.color, hidden };
        if (item.kind === "pc") token.characterSheetId = item.id;
        else if (item.kind === "decor") {
          const { aspect, rings } = item.silhouette;
          token.resource = { kind: "decor", assetId: item.id, width, aspect, contours: rings };
        } else if (item.kind === "archetype") {
          while (names.has(item.name + " " + number)) number++;
          token.name += " " + number++;
          names.add(token.name);
          const maxHealth = Number(item.data?.maxHealth) || 7;
          token.resource = {
            kind: item.kind, maxHealth, health: maxHealth,
            groups: Array.isArray(item.data?.groups) ? structuredClone(item.data.groups) : [],
          };
        } else token.resource = { kind: item.kind, entityId: item.id };
        tokens.push(token);
      }
    }
    const spots = view.freeTokenSpots(tokens.length);
    if (spots.length < tokens.length) return null;
    return tokens.map((token, i) => ({ ...token, ...spots[i] }));
  }

  // Al duplicar o pegar, reservar también los nombres de los ocultos y del resto del lote.
  ns.numberCopies = (copies, current) => {
    const names = new Set(Object.values(current).map((t) => t.name));
    return copies.map((copy) => {
      if (!["archetype", "npc"].includes(copy.resource?.kind)) return copy;
      let name = copy.name;
      if (names.has(name)) {
        const base = name.replace(/\s+[1-9]\d{0,2}$/, "");
        let n = names.has(base) ? 2 : 1;
        while (names.has(base + " " + n)) n++;
        name = base + " " + n;
      }
      names.add(name);
      return { ...copy, name };
    });
  };

  ns.openLibrary = function openLibrary(open, notify) {
    const dialog = document.getElementById("map-library");
    if (open.scene.role !== "narrator" || dialog.open) return;
    const { element, icon, drawIcons } = ns.atlasControls;
    const find = (selector) => dialog.querySelector(selector);
    const input = find("input[type=search]");
    const tabs = find(".app-tabs");
    const grid = find(".library-grid");
    const feedback = find(".library-feedback");
    const picks = find(".library-picks");
    const hidden = find("input[type=checkbox]");
    const error = find(".library-error");
    const submit = find(".library-add");
    const controller = new AbortController();
    const { signal } = controller;
    const selected = new Map();
    const cards = new Map();
    let items = [];
    let category = "all";
    let saving = false;
    let stop;

    function close() {
      controller.abort();
      stop?.();
      open.closeLibrary = null;
      if (dialog.open) dialog.close();
      grid.replaceChildren();
      picks.replaceChildren();
      tabs.replaceChildren();
    }
    open.closeLibrary = close;
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      if (!saving) close();
    }, { signal });
    dialog.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Escape" && !saving) {
        event.preventDefault();
        close();
      }
    }, { signal });
    dialog.addEventListener("keyup", (event) => event.stopPropagation(), { signal });
    find(".btn-modal-close").addEventListener("click", close, { signal });
    input.addEventListener("input", renderGrid, { signal });
    input.value = "";
    hidden.checked = false;
    error.textContent = "";
    feedback.textContent = "Cargando recursos…";
    dialog.showModal();
    input.focus();

    function portrait(item) {
      const face = element("span", "library-face");
      face.style.setProperty("--token-color", "#" + item.color.toString(16).padStart(6, "0"));
      const initials = (item.name.match(/[\p{L}\p{N}]+/gu) || ["?"]).slice(0, 2).map((word) => word[0]).join("");
      if (item.kind === "decor") face.classList.add("library-art");
      else face.append(element("span", "", initials.toUpperCase()));
      if (item.image) {
        const img = element("img");
        img.alt = "";
        img.loading = "lazy";
        img.onerror = () => img.remove();
        img.src = item.image;
        face.append(img);
      }
      face.setAttribute("aria-hidden", "true");
      return face;
    }

    function setCount(item, count) {
      if (saving) return;
      if (count > 0) selected.set(item, count);
      else selected.delete(item);
      error.textContent = "";
      updateSelection();
    }

    function quantityButton(item, action, label, symbol) {
      const button = element("button", "btn-icon btn-icon--plain");
      button.type = "button";
      button.setAttribute("aria-label", label + " " + item.name);
      button.append(icon(symbol));
      button.onclick = () => {
        const count = selected.get(item);
        const remains = action && count + action > 0;
        setCount(item, action ? count + action : 0);
        if (!remains) (cards.get(item) || input).focus({ preventScroll: true });
      };
      return button;
    }

    function preview(item, row) {
      const details = element("div", "library-details");
      if (item.image) {
        const image = element("img");
        image.alt = item.name;
        image.loading = "lazy";
        image.onerror = () => image.remove();
        image.src = item.image;
        details.append(image);
      }
      if (item.summary) details.append(element("p", "", item.summary));
      const groups = item.data?.groups;
      for (const group of Array.isArray(groups) ? groups : []) {
        if (!Array.isArray(group?.fields)) continue;
        const stats = group.fields.filter((f) => f?.name && f.value);
        if (!stats.length) continue;
        details.append(element("strong", "", group.name));
        const list = element("dl");
        for (const field of stats) list.append(element("dt", "", field.name), element("dd", "", field.value));
        details.append(list);
      }
      if (item.data?.notes) details.append(element("p", "", item.data.notes));
      if (!details.childElementCount) return;
      details.hidden = true;
      const toggle = element("button", "btn-icon btn-icon--plain library-toggle");
      toggle.type = "button";
      toggle.title = "Ver detalles de " + item.name;
      toggle.setAttribute("aria-label", toggle.title);
      toggle.setAttribute("aria-expanded", "false");
      toggle.append(icon("chevron-down"));
      toggle.onclick = () => {
        details.hidden = !details.hidden;
        toggle.setAttribute("aria-expanded", String(!details.hidden));
        if (!details.hidden) row.scrollIntoView({ block: "nearest" });
      };
      row.append(toggle, details);
    }

    function updateSelection() {
      let total = 0;
      for (const [item, card] of cards) card.setAttribute("aria-pressed", String(selected.has(item)));
      for (const row of [...picks.children]) {
        if (!selected.has(row.item)) row.remove();
      }
      for (const [item, count] of selected) {
        total += count;
        let row = [...picks.children].find((node) => node.item === item);
        if (!row) {
          row = element("div", "library-pick");
          row.item = item;
          const name = element("span", "library-name", item.name);
          if (item.kind === "archetype") name.append(element("small", "library-health", "Salud " + (item.data?.maxHealth || 7)));
          row.append(portrait(item), name);
          if (repeatable(item)) {
            row.append(quantityButton(item, -1, "Restar", "minus"), element("span", "library-quantity"),
              quantityButton(item, 1, "Sumar", "plus"));
          }
          row.append(quantityButton(item, 0, "Quitar", "x"));
          preview(item, row);
          picks.append(row);
        }
        if (repeatable(item)) row.querySelector(".library-quantity").textContent = count;
      }
      if (!total) {
        const empty = element("div", "library-empty", "Elegí los recursos que quieras colocar en el mapa.");
        empty.prepend(icon("layers"));
        picks.replaceChildren(empty);
      }
      find(".library-count").textContent = total;
      submit.disabled = !total || saving;
      drawIcons();
    }

    function renderGrid() {
      const query = normalize(input.value.trim());
      const tokens = Object.values(open.view.store.getState().tokens);
      const filtered = items.filter((item) => item.search.includes(query));
      for (const tab of tabs.children) {
        const kind = tab.dataset.kind;
        const count = kind === "all" ? filtered.length : filtered.filter((item) => item.kind === kind).length;
        tab.querySelector("span").textContent = count;
        tab.classList.toggle("active", category === kind);
        tab.setAttribute("aria-pressed", String(category === kind));
      }
      cards.clear();
      grid.replaceChildren();
      for (const item of filtered) {
        if (category !== "all" && category !== item.kind) continue;
        const card = element("button", "library-card");
        card.type = "button";
        card.disabled = present(item, tokens);
        const info = element("span", "library-info");
        info.append(element("span", "library-kind", card.disabled ? "En el mapa" : labels[item.kind]),
          element("strong", "library-name", item.name));
        if (item.summary) info.append(element("span", "library-summary", item.summary));
        card.append(portrait(item), info);
        if (item.tags.length) {
          const tags = element("span", "abn-tag-list");
          for (const tag of item.tags.slice(0, 2)) tags.append(element("span", "abn-tag", global.ABNShared.tags.formatLabel(tag)));
          card.append(tags);
        }
        const mark = element("span", "library-mark");
        mark.append(icon(card.disabled ? "map-pin" : "plus"), icon("check"));
        card.append(mark);
        card.onclick = () => setCount(item, selected.has(item) ? 0 : 1);
        grid.append(card);
        cards.set(item, card);
      }
      if (!cards.size) {
        const empty = category === "decor" ? "Subí las imágenes desde Crónica → Encuentros → Decorados."
          : "Todavía no hay recursos de este tipo.";
        grid.append(element("p", "library-empty", query ? "No hay coincidencias." : empty));
      }
      grid.scrollTop = 0;
      updateSelection();
    }

    function refresh() {
      if (saving) return;
      const tokens = Object.values(open.view.store.getState().tokens);
      for (const item of selected.keys()) if (present(item, tokens)) selected.delete(item);
      renderGrid();
    }

    async function load() {
      feedback.textContent = "Cargando recursos…";
      let result;
      try {
        result = await resources(open.scene.scene.chronicleId, signal);
      } catch {
        result = { items: [], unavailable: ["la biblioteca"] };
      }
      if (signal.aborted) return;
      // Conservar la selección de las fuentes que ya funcionaban al reintentar otra.
      for (const [old, count] of [...selected]) {
        const next = result.items.find((item) => old.id === item.id && old.kind === item.kind);
        if (next) {
          selected.delete(old);
          selected.set(next, count);
        }
      }
      items = result.items;
      feedback.replaceChildren();
      if (result.unavailable.length) {
        const retry = element("button", "btn btn--ghost btn--sm", "Reintentar");
        retry.type = "button";
        retry.onclick = load;
        feedback.append("No se pudo cargar " + result.unavailable.join(", ") + ". ", retry);
      }
      tabs.replaceChildren();
      for (const [kind, name] of Object.entries(categories)) {
        const tab = element("button", "app-tab", name);
        tab.type = "button";
        tab.dataset.kind = kind;
        tab.append(element("span"));
        tab.onclick = () => { category = kind; renderGrid(); };
        tabs.append(tab);
      }
      refresh();
    }

    submit.addEventListener("click", async () => {
      if (saving || !selected.size || open.scene.role !== "narrator") return;
      saving = true;
      find(".library-layout").inert = true;
      submit.setAttribute("aria-busy", "true");
      find(".btn-modal-close").disabled = true;
      try {
        const decor = [...selected.keys()].filter((item) => item.kind === "decor");
        try {
          await Promise.all(decor.map(prepareDecor));
        } catch {
          error.textContent = "No se pudo leer la imagen de un decorado. Revisala y volvé a intentar.";
          return;
        }
        if (signal.aborted) return;
        const tokens = makeTokens(open.view, selected, hidden.checked);
        if (!tokens) {
          error.textContent = "No hay suficiente espacio libre en el mapa.";
          return;
        }
        if (!tokens.length) return;
        await open.scene.addTokens(tokens);
        if (signal.aborted) return;
        close();
        notify(tokens.length === 1 ? tokens[0].name + " está en el mapa." : "Se agregaron " + tokens.length + " elementos al mapa.");
      } catch {
        if (!signal.aborted) error.textContent = "No se pudo completar la colocación. Volvé a intentar.";
      } finally {
        saving = false;
        submit.removeAttribute("aria-busy");
        find(".library-layout").inert = false;
        find(".btn-modal-close").disabled = false;
        if (!signal.aborted) refresh();
      }
    }, { signal });
    stop = open.view.store.subscribe((state, prev) => {
      if (state.tokens === prev.tokens || saving) return;
      const added = Object.keys(state.tokens).some((id) => !prev.tokens[id]);
      if (added || Object.keys(prev.tokens).length !== Object.keys(state.tokens).length) refresh();
    });
    updateSelection();
    void load();
  };
})(window);
