// La ubicación es compartida. Las categorías pertenecen a cada PJ.
(function initWorldOrganization(global) {
  const shared = global.ABNShared;
  const { kind, showPicker } = shared.worldScreen;
  const { searchKey } = shared.worldLinks;
  const esc = global.escapeHtml;
  const icons = node => global.lucide?.createIcons({ nodes: [node] });
  const physical = item => ["object", "place", "npc"].includes(item.kind);
  const type = item => item.kind === "pc" ? { label: "PJ", icon: "user-circle" } : kind(item.kind);
  const star = body => body.closest(".ds-shell").querySelector('[data-action-id="favorite"]');
  const mine = doc => doc.organization.characters.filter(c => c.player_id === doc.me);

  function selectedCharacter(doc, sheetId) {
    const characters = mine(doc);
    return characters.find(c => c.id === sheetId) ||
      characters.find(c => doc.organization.favorites.some(r => r.selected && r.sheet === c.id)) || characters[0];
  }

  function renderStar(body, doc, sheetId) {
    const button = star(body);
    const current = selectedCharacter(doc, sheetId);
    const saved = doc.organization.favorites.filter(row => row.selected && row.sheet === current?.id)
      .map(row => row.category).sort((a, b) => a.localeCompare(b, "es"));
    button.classList.toggle("wd-starred", saved.length > 0);
    button.title = saved.length ? "Cambiar categorías" : "Guardar como…";
    button.innerHTML = `<i data-lucide="star"></i><span>${saved.length ? esc(saved.join(" · ")) : "Guardar como…"}</span>
      <i data-lucide="chevron-down"></i>`;
    if (current && mine(doc).length > 1) {
      body.querySelector(".wd-saved h3").textContent = "En la hoja de " + current.title;
    }
    icons(button);
  }

  function bindFavorites(body, doc, sheetId, change) {
    const button = star(body);
    const popup = body.querySelector(".wd-organize-picker");
    const characters = mine(doc);
    const { createTagKey, normalizeTag, dedupe } = shared.tags;
    const pending = new Set();
    const key = (sheet, label) => sheet + ":" + createTagKey(label);
    let refreshMenu;
    renderStar(body, doc, sheetId);

    async function apply(sheet, category, add) {
      const token = key(sheet, category);
      if (pending.has(token)) return;
      pending.add(token);
      refreshMenu();
      let error = "";
      try {
        await change(sheet, category, add);
        // Una categoría puede seguir sugerida por otro documento del mismo PJ.
        const rows = doc.organization.favorites;
        if (add) rows.push({ sheet, category, selected: true });
        else doc.organization.favorites = rows.filter(row =>
          !row.selected || key(row.sheet, row.category) !== token);
        if (!button.isConnected) return;
        sheetId = sheet;
        renderStar(body, doc, sheetId);
      } catch (err) {
        error = err.message || "No se pudo actualizar la categoría.";
      } finally {
        pending.delete(token);
        if (button.isConnected) {
          if (popup.open && popup.querySelector(".wd-categories")) refreshMenu(error);
          else if (error) shared.modal.alert(error, { title: "Guardar como" });
        }
      }
    }

    button.onclick = () => {
      const current = selectedCharacter(doc, sheetId);
      if (!current) {
        showPicker(popup, button, "Guardar como", '<p class="wd-muted">Necesitás un PJ en esta crónica para guardar documentos en su hoja.</p>');
        return;
      }
      const picker = characters.length > 1
        ? `<select class="app-input" aria-label="Personaje">${characters.map(c =>
            `<option value="${c.id}" ${c.id === current.id ? "selected" : ""}>${esc(c.title)}</option>`).join("")}</select>`
        : `<strong>${esc(current.title)}</strong>`;
      const position = showPicker(popup, button, "Guardar como", `${picker}
        <form class="wd-category">
          <input type="search" class="app-input" placeholder="Escribí una categoría…" aria-label="Categoría" autocomplete="off" required>
          <button class="btn btn--primary" type="submit" disabled>Guardar</button>
        </form>
        <div class="wd-categories"></div>
        <small role="alert" hidden></small>
        <small class="wd-muted">Solo vos lo ves en la hoja de este personaje.</small>`);
      const select = popup.querySelector("select");
      const input = popup.querySelector("input");
      const save = popup.querySelector("form button");
      const list = popup.querySelector(".wd-categories");
      const alert = popup.querySelector('[role="alert"]');
      const sheet = () => select?.value || current.id;
      // Mantener el orden mientras está abierto permite deshacer un clic en la misma fila.
      const labels = new Map();
      refreshMenu = (error = "") => {
        const id = sheet();
        const entries = doc.organization.favorites.filter(r => r.sheet === id);
        const active = new Set(entries.filter(r => r.selected).map(r => createTagKey(r.category)));
        const chosen = label => active.has(createTagKey(label));
        const options = dedupe([...(labels.get(id) || []), ...entries.map(r => r.category)]);
        if (!labels.has(id)) options.sort((a, b) => Number(chosen(b)) - Number(chosen(a)) || a.localeCompare(b, "es"));
        labels.set(id, options);
        const query = searchKey(input.value);
        save.disabled = !normalizeTag(input.value) || chosen(input.value) || pending.has(key(id, input.value));
        alert.hidden = !error;
        alert.textContent = error;
        const focus = document.activeElement?.closest("[data-category]")?.dataset.category;
        list.innerHTML = options.map((label, index) => {
          if (!searchKey(label).includes(query)) return "";
          const selected = chosen(label);
          return `<button type="button" class="btn btn--ghost" data-category="${index}"
            aria-pressed="${selected}" aria-disabled="${pending.has(key(id, label))}"
            aria-label="${selected ? "Quitar de" : "Guardar en"} ${esc(label)}">
            <i data-lucide="${selected ? "star" : "plus"}"></i><span>${esc(label)}</span>
            ${selected ? '<small>Quitar</small>' : ""}</button>`;
        }).join("");
        list.hidden = !list.childElementCount;
        icons(list);
        if (focus != null) list.querySelector(`[data-category="${focus}"]`)?.focus({ preventScroll: true });
        list.onclick = event => {
          const row = event.target.closest("[data-category]");
          if (!row) return;
          const label = options[row.dataset.category];
          apply(id, label, !chosen(label));
        };
        position();
      };
      input.oninput = () => refreshMenu();
      // Un input de búsqueda consume el primer Escape para vaciar el filtro.
      input.onkeydown = event => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        popup.close();
      };
      if (select) select.onchange = () => { input.value = ""; refreshMenu(); input.focus(); };
      input.form.onsubmit = event => {
        event.preventDefault();
        if (save.disabled) return;
        const category = normalizeTag(input.value);
        input.value = "";
        input.focus();
        apply(sheet(), category, true);
      };
      refreshMenu();
    };
  }

  function chooseLocation(popup, anchor, doc, move) {
    const { characters, location } = doc.organization;
    const choices = [
      ...characters.map(c => ({
        ...c, kind: "pc", avatar: doc.comment_characters.find(person => person.id === c.id)?.avatar,
      })),
      ...doc.link_options.filter(physical),
    ].filter(item => item.id !== location?.id);
    const position = showPicker(popup, anchor, "Mover a", `
      <input type="search" class="app-input" placeholder="Buscá o escribí una ubicación…" aria-label="Buscar destino">
      <div class="wd-results wd-destinations"></div>
      <button type="button" class="btn btn--ghost" data-text-location hidden>
        <i data-lucide="pencil"></i><span></span>
      </button>
      ${location ? '<button type="button" class="btn btn--ghost" data-clear-location>Dejar sin asignar</button>' : ""}`);
    const input = popup.querySelector("input");
    const results = popup.querySelector(".wd-results");
    const useText = popup.querySelector("[data-text-location]");
    if (location?.kind === "text") {
      input.value = location.title;
      input.select();
    }
    function update() {
      const title = input.value.trim().replace(/\s+/g, " ");
      const query = searchKey(title);
      const matches = choices.filter(item => searchKey(item.title).includes(query));
      useText.hidden = !title;
      useText.querySelector("span").textContent = `Usar «${title}» como texto`;
      results.hidden = !matches.length && !!title;
      results.innerHTML = matches.map((item, i) => `<button type="button" class="btn btn--ghost" data-destination="${i}">
        ${item.avatar ? `<img class="wd-pc-face" src="${esc(item.avatar)}" alt="">` : `<i data-lucide="${type(item).icon}"></i>`}
        <span>${esc(item.title)}<small>${type(item).label}</small></span>
        <i data-lucide="arrow-right"></i></button>`).join("") || '<p class="wd-muted">No hay destinos disponibles.</p>';
      results.scrollTop = 0;
      icons(results);
      position();
      results.onclick = async event => {
        const button = event.target.closest("[data-destination]");
        if (!button) return;
        const item = matches[button.dataset.destination];
        popup.close();
        const recipient = item.player_id && doc.people.find(p => p.id === item.player_id);
        if (recipient && !recipient.permission) {
          const confirmed = await shared.modal.confirm(
            `${item.title} todavía no tiene acceso. ¿Compartir «${doc.title}» con ${recipient.player_name} como lector, incluidos los comentarios, y moverlo a ${item.title}?`,
            { confirmLabel: "Compartir y mover", danger: false });
          if (!confirmed || !popup.isConnected) return;
          move(item, recipient.id);
        } else move(item);
      };
    }
    useText.onclick = () => {
      popup.close();
      move({ kind: "text", title: input.value.trim() });
    };
    popup.querySelector("[data-clear-location]")?.addEventListener("click", () => { popup.close(); move(null); });
    input.oninput = update;
    update();
  }

  // Un mismo menú flotante sirve a «Guardar como» y a «Cambiar ubicación».
  function picker(body) {
    let popup = body.querySelector(".wd-organize-picker");
    if (popup) return popup;
    popup = document.createElement("dialog");
    popup.className = "app-popover wd-picker wd-link-picker wd-organize-picker";
    body.querySelector(".wd-content").append(popup);
    return popup;
  }

  function render(body, doc, sheetId, changeFavorite) {
    picker(body);
    bindFavorites(body, doc, sheetId, changeFavorite);
  }

  // «Ubicación» responde dónde está la ficha: dentro de qué otra, y en qué punto del Mapa
  // de la crónica (propio, o el de la ficha que la contiene). Un solo menú, «Cambiar»,
  // reúne mover, marcar y quitar. «Aquí» lista aparte lo que la ficha tiene adentro.
  // Acepta lo que copia un mapa: «-34.6037, -58.4381», con coma, punto y coma o espacio
  // entre los dos números, y también decimales con coma si van separados por espacio.
  function parseCoords(text) {
    const clean = String(text || "").trim().replace(/[()\[\]]/g, "");
    let parts = clean.split(/\s*[;,]\s*|\s+/).filter(Boolean);
    if (parts.length === 4) parts = [parts[0] + "." + parts[1], parts[2] + "." + parts[3]];
    if (parts.length !== 2 || !parts.every(part => /^[-+]?\d+(\.\d+)?$/.test(part))) return null;
    const [lat, lng] = parts.map(Number);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
  }
  const showCoords = mark => Number(mark.lat).toFixed(6) + ", " + Number(mark.lng).toFixed(6);

  function renderWhere(body, doc, navigate, { move, load, clear, place, goToMap }) {
    const host = body.querySelector(".wd-location");
    const organized = Boolean(doc.organization) && physical(doc);
    const { location, contents = [] } = doc.organization || {};
    const popup = picker(body);
    const link = item => {
      if (item.kind === "text") return `<span>${esc(item.title)}</span>`;
      const label = `<i data-lucide="${type(item).icon}"></i>${esc(item.title)}`;
      return item.kind === "pc" ? `<span>${label}</span>` :
        `<a href="#entity?id=${item.id}" data-place="${item.id}">${label}</a>`;
    };
    const mapButton = '<button type="button" class="btn-icon btn-icon--plain" data-map-show title="Ver en el mapa" aria-label="Ver en el mapa"><i data-lucide="map"></i></button>';

    function draw(mark) {
      if (!host.isConnected) return;
      const placed = mark?.lat != null;
      const own = placed && !mark.inside;
      const canPlace = Boolean(mark?.can_place) && !doc.is_archived;
      const options = [
        organized && { id: "move", icon: "move-right", label: location ? "Mover a otra ficha" : "Poner dentro de otra ficha" },
        canPlace && { id: "place", icon: "map-pin", label: "Elegir en el mapa" },
        own && canPlace && { id: "clear", icon: "map-pin-off", label: "Quitar del mapa" },
      ].filter(Boolean);
      const rows = [];
      // El lugar real («Almagro, Buenos Aires, Argentina») y la Zona de la crónica donde cae.
      const named = placed ? global.ABNSharedMap?.placeLabel?.(mark.place) || "" : "";
      const zone = placed && mark.zone ? `<p class="wd-where-note">Zona ${esc(mark.zone)}</p>` : "";
      const coords = small => `<button type="button" class="wd-coords${small ? " wd-coords--small" : ""}" data-copy
        title="Copiar coordenadas" aria-label="Copiar coordenadas ${showCoords(mark)}">
        ${small ? "" : '<i data-lucide="map-pin"></i>'}<span>${showCoords(mark)}</span></button>`;
      const inherits = organized && location && !own;
      if (organized && location) {
        rows.push(`<div class="wd-where-row">
          ${location.hidden ? '<span class="wd-muted">Ubicación desconocida</span>' : link(location)}
          ${placed && !own ? mapButton : ""}</div>`);
        if (inherits && placed) rows.push(`${named ? `<p class="wd-where-note wd-fit" data-fit title="${esc(named)}">${esc(named)}</p>` : ""}${zone}`);
      }
      if (own || (placed && !rows.length)) {
        rows.push(`<div class="wd-where-row">
          ${named ? `<span><i data-lucide="map-pin"></i><span class="wd-fit" data-fit title="${esc(named)}">${esc(named)}</span></span>` : coords(false)}${mapButton}</div>
          ${zone}${named ? coords(true) : ""}`);
      }
      if (!rows.length) rows.push(`<span class="wd-muted">${organized ? "Sin ubicar" : "Sin marcar en el mapa"}</span>`);
      const where = organized || placed || canPlace;
      host.hidden = !where && !contents.length;
      host.innerHTML = `${where ? `<div class="wd-place-row">
        <div class="wd-label"><h3>Ubicación</h3>
          ${options.length ? `<button type="button" class="btn btn--ghost" data-change aria-haspopup="dialog"
            aria-label="Cambiar ubicación" title="Cambiar ubicación"><i data-lucide="pencil"></i><span>Cambiar</span></button>` : ""}
        </div>
        <div class="wd-where">${rows.join("")}</div>
      </div>` : ""}
      ${organized && contents.length ? `<div class="wd-place-row">
        <div class="wd-label"><h3 title="Documentos cuya ubicación es este documento">Aquí</h3></div>
        <div class="wd-inside">${contents.map(link).join("")}</div>
      </div>` : ""}`;
      icons(host);
      // El lugar va en una sola línea: si no entra, pierde primero el país y después la ciudad.
      host.querySelectorAll("[data-fit]").forEach(el => {
        const parts = named.split(", ");
        while (parts.length > 1 && el.scrollWidth > el.clientWidth) {
          parts.pop();
          el.textContent = parts.join(", ");
        }
      });
      host.querySelectorAll("[data-place]").forEach(a => { a.onclick = event => navigate(event, a.dataset.place); });
      host.querySelectorAll("[data-map-show]").forEach(button => { button.onclick = () => goToMap("show"); });
      const copy = host.querySelector("[data-copy]");
      if (copy) copy.onclick = async () => {
        const label = copy.querySelector("span");
        try {
          await global.navigator.clipboard.writeText(showCoords(mark));
        } catch (_error) {
          return;
        }
        label.textContent = "Copiadas";
        setTimeout(() => { if (label.isConnected) label.textContent = showCoords(mark); }, 1400);
      };
      const anchor = host.querySelector("[data-change]");
      if (!anchor) return;
      anchor.onclick = () => {
        showPicker(popup, anchor, "Cambiar ubicación", `${canPlace ? `<form class="wd-coords-form" novalidate>
            <label for="wd-coords-input">Coordenadas</label>
            <div class="wd-coords-field">
              <input id="wd-coords-input" class="app-input" name="coords" inputmode="text" autocomplete="off" spellcheck="false"
                placeholder="-34.603700, -58.438100" value="${own ? showCoords(mark) : ""}">
              <button type="submit" class="btn btn--primary">${own ? "Mover" : "Marcar"}</button>
            </div>
            <small class="wd-coords-error" role="alert" hidden>Pegá latitud y longitud, por ejemplo -34.603700, -58.438100.</small>
          </form>` : ""}
          <div class="wd-menu">${options.map(option => `
          <button type="button" class="btn btn--ghost" data-option="${option.id}">
            <i data-lucide="${option.icon}"></i><span>${option.label}</span></button>`).join("")}</div>`);
        const form = popup.querySelector(".wd-coords-form");
        if (form) {
          const input = form.elements.coords;
          const error = form.querySelector(".wd-coords-error");
          input.select();
          input.oninput = () => { error.hidden = true; };
          form.onsubmit = event => {
            event.preventDefault();
            const coords = parseCoords(input.value);
            if (!coords) {
              error.hidden = false;
              return;
            }
            popup.close();
            place(coords.lat, coords.lng);
          };
        }
        popup.querySelectorAll("[data-option]").forEach(button => {
          button.onclick = () => {
            const chosen = button.dataset.option;
            if (chosen === "move") return chooseLocation(popup, anchor, doc, move);
            popup.close();
            if (chosen === "place") goToMap("place");
            else clear();
          };
        });
      };
    }

    // Primero lo que ya se sabe; el punto del mapa llega aparte.
    draw(null);
    load().then(draw).catch(() => {});
  }
  shared.worldOrganization = { render, renderWhere };
})(window);
