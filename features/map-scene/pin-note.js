// Lectura y edición de un punto de interés (POI) del mapa.
//
// En Atlas la nota de un POI es un archivo de Obsidian. Acá la nota es del POI y del
// encuentro: un texto, que puede nombrar documentos de la crónica entre corchetes dobles
// (`[[Carta de Zarlanga]]`). Con Mundo instalado, al escribir `[[` se elige una ficha (PNJ, lugar,
// objeto, grupo o conocimiento) y el enlace guarda su ID: `[[doc:UUID|Título]]`. Los enlaces
// escritos a mano buscan por título. Sin Mundo instalado, buscan una Revelación.
//
// Qué se muestra y qué se guarda lo dice el motor (`PinNote`); acá se dibuja como una ventana de Atlas.
(function initMapScenePinNote(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});

  const SVG = "http://www.w3.org/2000/svg";
  const WIKILINK = /\[\[([^|\]]+?)(?:\|([^\]]+?))?\]\]/g;
  const DOC_LINK = /^doc:([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i;

  /** Si la crónica usa Mundo: se averigua al cargar la pantalla. */
  let worldOn = false;

  /** La pantalla que se muestra: su nota, la crónica donde se buscan los enlaces y lo que se escribió. */
  let drawn = null;
  let ids = 0;

  const root = () => document.getElementById("map-scene-pin-note");
  const controls = () => ns.atlasControls;
  const element = (...args) => controls().element(...args);
  const nextId = () => `map-scene-pin-${++ids}`;

  /** El dibujo de un ícono de POI (el de Atlas), o lo que muestra una secuencia. */
  function iconFace(choice, className) {
    const face = element("span", `map-scene__pin-face ${className || ""}`.trim());
    if (choice?.color) face.style.setProperty("--map-scene-pin-tone", choice.color);
    if (choice?.path) {
      const svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("viewBox", "0 0 512 512");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("d", choice.path);
      svg.append(path);
      face.append(svg);
    } else face.textContent = choice?.sample ?? "";
    return face;
  }

  const iconOf = (note, id) => note.iconGroups.flatMap((group) => group.icons).find((icon) => icon.id === id);

  function shell(note, title) {
    const modal = element("div", "atlas-modal atlas-edit-token-modal map-scene__pin-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", title);
    modal.tabIndex = -1;
    const header = element("div", "atlas-modal-header");
    const close = element("button", "btn btn--ghost btn--icon atlas-close-btn");
    close.type = "button";
    close.setAttribute("aria-label", "Cerrar");
    close.append(controls().icon("x"));
    controls().tooltip(close, () => ({ label: "Cerrar" }));
    close.addEventListener("click", () => drawn?.note.close());
    const heading = element("h3", "map-scene__pin-title");
    heading.append(iconFace(iconOf(note, note.icon)), element("span", "", title));
    header.append(heading, close);
    modal.append(header);
    return modal;
  }

  function button(className, label, onClick) {
    const node = element("button", className, label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  /** La nota como se lee: su texto, con cada `[[Título]]` hecho un enlace. */
  function noteHtml(body) {
    const targets = [];
    const marked = String(body || "").replace(WIKILINK, (_match, target, alias) => {
      const label = String(alias || target || "").trim();
      if (!label) return "";
      targets.push({ target: String(target).trim(), label });
      return `@@PINLINK${targets.length - 1}@@`;
    });
    const escape = (text) => (typeof global.escapeHtml === "function" ? global.escapeHtml(text) : String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`));
    const html = typeof global.renderMarkdown === "function" ? global.renderMarkdown(marked) : escape(marked).replace(/\n/g, "<br>");
    return html.replace(/@@PINLINK(\d+)@@/g, (_match, index) => {
      const link = targets[Number(index)];
      return link ? `<button type="button" class="doc-wikilink map-scene__pin-link" data-pin-link="${escape(link.target)}">${escape(link.label)}</button>` : "";
    });
  }

  /** La revelación con ese título en la crónica, buscada con los permisos de siempre: la que quien mira ya puede ver. */
  async function findRevelation(title, chronicleId) {
    // Sin comodines: el título se busca tal cual, sin distinguir mayúsculas.
    const exact = title.replace(/[\\%_]/g, (char) => `\\${char}`);
    const { data, error } = await global.supabase.from("revelations").select("id").eq("chronicle_id", chronicleId).ilike("title", exact).limit(1);
    return { id: data?.[0]?.id ?? null, error };
  }

  /** Lo mismo con Mundo instalado: una ficha con ese título, que no sea una nota del Diario. */
  async function findVisible(title, chronicleId) {
    if (!(await global.ABNShared?.worldService?.available?.())) return findRevelation(title, chronicleId);
    const exact = title.replace(/[\\%_]/g, (char) => `\\${char}`);
    const { data, error } = await global.supabase.from("world_documents").select("id")
      .eq("chronicle_id", chronicleId).neq("kind", "note").eq("is_archived", false).ilike("title", exact).order("created_at").limit(1);
    return { id: data?.[0]?.id ?? null, error };
  }

  /** Las fichas de Mundo que se pueden enlazar desde un POI: las que quien escribe puede leer, sin las notas del Diario. */
  async function linkOptions(chronicleId) {
    const { data, error } = await global.supabase.from("world_documents").select("id,kind,title")
      .eq("chronicle_id", chronicleId).neq("kind", "note").eq("is_archived", false).order("title").order("id");
    if (error) throw error;
    return data;
  }

  /** Pone en cada enlace por ID el título que la ficha tiene hoy, si quien mira ya la puede leer. */
  async function refreshTitles(host) {
    const links = [...host.querySelectorAll("[data-pin-link]")].filter((link) => DOC_LINK.test(link.dataset.pinLink));
    if (!links.length || !global.supabase) return;
    const ids = [...new Set(links.map((link) => DOC_LINK.exec(link.dataset.pinLink)[1].toLowerCase()))];
    const { data } = await global.supabase.from("world_documents").select("id,title").in("id", ids);
    const titles = new Map((data || []).map((row) => [row.id, row.title]));
    for (const link of links) {
      const title = titles.get(DOC_LINK.exec(link.dataset.pinLink)[1].toLowerCase());
      if (title && host.isConnected) link.textContent = title;
    }
  }

  /**
   * Abre la ficha de la crónica que nombra un enlace: por su ID (`open_map_pin_doc`) si se eligió
   * de la lista, o por título (`open_map_pin_link`) si se escribió a mano.
   * A un jugador, abrirla desde un POI revelado lo suma como lector.
   */
  async function openLink(target) {
    const alert = (message) => global.ABNShared?.modal?.alert?.(message, { title: "Enlace" });
    const open = drawn;
    if (!target || !open?.chronicleId || !global.supabase) return;
    const docId = DOC_LINK.exec(target)?.[1] ?? null;
    let found = null;
    let failed = null;
    if (open.note.id) {
      const { data, error } = docId
        ? await global.supabase.rpc("open_map_pin_doc", { p_pin_id: open.note.id, p_doc_id: docId })
        : await global.supabase.rpc("open_map_pin_link", { p_pin_id: open.note.id, p_title: target });
      found = data ?? null;
      failed = error;
    }
    // Sin esa función (o si falló), se busca entre lo que quien mira ya puede ver.
    if (!found && (failed || !open.note.id)) {
      if (docId) {
        const { data, error } = await global.supabase.from("world_documents").select("id").eq("id", docId).neq("kind", "note").limit(1);
        found = data?.[0]?.id ?? null;
        failed = error;
      } else ({ id: found, error: failed } = await findVisible(target, open.chronicleId));
    }
    if (!found) {
      if (failed) void alert("No se pudo buscar ese documento.");
      else if (!open.note.canEdit) void alert("Todavía no tenés acceso a ese documento.");
      else void alert(docId ? "Ese documento ya no existe o no lo podés abrir." : `No encontré un documento llamado "${target}" que puedas abrir en esta crónica.`);
      return;
    }
    // La ficha abre en una capa por debajo de la nota del POI: la nota se cierra para dejarla ver.
    if (drawn === open) open.note.close();
    global.ABNShared?.revelationScreen?.showForPlayer?.({ revelationId: found });
  }

  /** El pie de un POI que se puede llevar: pedirlo, o retirar el pedido que ya espera respuesta. */
  function takeControls(offer) {
    const close = () => drawn?.note.close();
    if (offer.preview) {
      return [button("btn btn--default btn--sm", "Llevar", () => void global.ABNShared?.modal?.alert?.(
        "En «Ver como» no se envían pedidos: el botón es para el jugador.", { title: "Llevar" }))];
    }
    if (offer.asked) {
      return [
        element("span", "map-scene__pin-take-state", "Ya le pediste al Narrador llevártelo."),
        button("btn btn--outline btn--sm", "Retirar el pedido", async () => { if (await offer.cancel()) close(); }),
      ];
    }
    return [button("btn btn--default btn--sm", "Llevar", async (event) => {
      const node = event.currentTarget;
      node.disabled = true;
      if (await offer.ask()) close();
      else node.disabled = false;
    })];
  }

  function buildRead(note, offer) {
    const modal = shell(note, note.name || "Punto de interés");
    modal.classList.add("map-scene__pin-modal--read");
    const body = element("div", "atlas-modal-body map-scene__pin-body");
    if (note.docId) {
      // El título llega solo si quien mira ya conoce la ficha; si no, se entera al abrirla.
      const doc = element("div", "map-scene__pin-doc-open");
      const open = button("btn btn--outline btn--sm doc-wikilink", "Ver la ficha", () => void openLink(`doc:${note.docId}`));
      open.dataset.pinLink = `doc:${note.docId}`;
      doc.append(open);
      body.append(doc);
      void refreshTitles(doc);
    }
    if (note.body.trim()) {
      const text = element("div", "doc-markdown map-scene__pin-text");
      text.innerHTML = noteHtml(note.body);
      text.addEventListener("click", (event) => {
        const link = event.target.closest?.("[data-pin-link]");
        if (link) void openLink(link.dataset.pinLink);
      });
      body.append(text);
      void refreshTitles(text);
    } else if (!note.docId) body.append(element("p", "map-scene__pin-empty", "Este POI no tiene nota."));
    modal.append(body);
    const footer = element("div", "atlas-modal-footer");
    if (note.canEdit) footer.append(button("btn btn--outline btn--sm", "Editar", () => drawn?.note.edit()));
    footer.append(button(`btn btn--${offer ? "outline" : "default"} btn--sm`, "Cerrar", () => drawn?.note.close()));
    if (offer) footer.append(...takeControls(offer));
    modal.append(footer);
    return modal;
  }

  function field(labelText, control, hintText) {
    const node = element("div", "atlas-edit-token__field");
    const label = element("label", "atlas-edit-token__label", labelText);
    control.id = nextId();
    label.htmlFor = control.id;
    node.append(label, control);
    if (hintText) node.append(element("span", "atlas-edit-token__hint", hintText));
    return node;
  }

  function switchRow(labelText, hintText, value, onChange) {
    const node = element("div", "atlas-edit-token__switch-row");
    const text = element("div", "atlas-edit-token__field");
    const label = element("span", "atlas-edit-token__label", labelText);
    label.id = nextId();
    text.append(label);
    if (hintText) text.append(element("span", "atlas-edit-token__hint", hintText));
    const toggle = controls().toggle({
      labelledBy: label.id,
      onChange(next) {
        toggle.update(next);
        onChange(next);
      },
    });
    toggle.update(value);
    node.append(text, toggle.node);
    return node;
  }

  function iconPicker(note, values) {
    const node = element("div", "map-scene__pin-icons");
    const buttons = [];
    const mark = () => {
      for (const { icon, choice } of buttons) {
        const on = icon.id === values.icon;
        choice.classList.toggle("map-scene__pin-icon--on", on);
        choice.setAttribute("aria-pressed", String(on));
      }
    };
    for (const group of note.iconGroups) {
      const row = element("div", "map-scene__pin-icon-group");
      row.append(element("span", "atlas-edit-token__hint", group.name));
      const list = element("div", "map-scene__pin-icon-list");
      for (const icon of group.icons) {
        const choice = button("map-scene__pin-icon", "", () => {
          values.icon = icon.id;
          mark();
        });
        choice.setAttribute("aria-label", icon.name);
        controls().tooltip(choice, () => ({ label: icon.name }));
        choice.append(iconFace(icon));
        buttons.push({ icon, choice });
        list.append(choice);
      }
      row.append(list);
      node.append(row);
    }
    mark();
    return node;
  }

  function rangeField(values) {
    const row = element("div", "atlas-edit-token__switch-row map-scene__pin-range");
    const text = element("div", "atlas-edit-token__field");
    const label = element("label", "atlas-edit-token__label", "Distancia máxima");
    const hint = element("span", "atlas-edit-token__hint", "En metros. Dejá el campo vacío para quitar el límite.");
    const input = element("input", "atlas-input");
    input.id = nextId();
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.placeholder = "Sin límite";
    input.value = String(values.revealMeters ?? "").replace(".", ",");
    label.htmlFor = input.id;
    hint.id = nextId();
    input.setAttribute("aria-describedby", hint.id);
    input.addEventListener("input", () => {
      const raw = input.value.trim().replace(",", ".");
      const meters = Number(raw);
      const valid = !raw || (/^(?:[0-9]+[.]?[0-9]*|[.][0-9]+)$/.test(raw) && Number.isFinite(meters) && meters > 0);
      input.setCustomValidity(valid ? "" : "Ingresá una distancia mayor que cero o dejá el campo vacío.");
      if (valid) values.revealMeters = raw ? meters : null;
    });
    text.append(label, hint);
    row.append(text, input);
    row.hidden = !values.shown;
    return row;
  }

  const KINDS = { npc: "PNJ", place: "Lugar", object: "Objeto", group: "Grupo", knowledge: "Conocimiento" };

  /**
   * La ficha de Mundo que el POI ubica en el mapa. Se busca entre las que el narrador puede
   * leer, o se crea ahí mismo un Objeto con el nombre escrito. El POI toma su nombre si no tenía.
   */
  function docField(values, name, chronicleId) {
    const node = element("div", "atlas-edit-token__field map-scene__pin-doc");
    const label = element("label", "atlas-edit-token__label", "Ficha de Mundo");
    const chosen = element("div", "map-scene__pin-doc-chosen");
    const search = element("input", "atlas-input");
    search.id = nextId();
    search.type = "search";
    search.autocomplete = "off";
    search.placeholder = "Buscar una ficha…";
    label.htmlFor = search.id;
    const list = element("div", "map-scene__pin-doc-list");
    const hint = element("span", "atlas-edit-token__hint", "Opcional. Quien interactúe con el POI pasa a conocer esta ficha.");
    // Solo un Objeto se puede levantar. El jugador lo pide y el Narrador aprueba cada pedido.
    const take = element("div", "map-scene__pin-take");
    let options = null;
    const load = () => (options ??= linkOptions(chronicleId).catch(() => []));
    const pick = (doc) => {
      values.docId = doc.id;
      if (!name.value.trim()) {
        name.value = doc.title.slice(0, name.maxLength);
        values.name = name.value;
      }
      search.value = "";
      void draw();
    };
    async function create(title) {
      const { data, error } = await global.supabase.rpc("world_create", { p_chronicle_id: chronicleId, p_kind: "object", p_title: title });
      if (error || !data) {
        void global.ABNShared?.modal?.alert?.("No se pudo crear la ficha.", { title: "Ficha de Mundo" });
        return;
      }
      const doc = { id: data, kind: "object", title };
      (await load()).push(doc);
      if (node.isConnected) pick(doc);
    }
    async function draw() {
      const all = await load();
      if (!node.isConnected) return;
      const current = values.docId && all.find((doc) => doc.id === values.docId);
      chosen.replaceChildren();
      chosen.hidden = !values.docId;
      search.hidden = !!values.docId;
      if (!values.docId || (current && current.kind !== "object")) values.takeable = false;
      take.hidden = current?.kind !== "object";
      take.replaceChildren();
      if (!take.hidden) {
        take.append(switchRow("Se puede llevar", "Quien esté al lado ve el botón «Llevar». Vos aprobás o rechazás cada pedido.",
          values.takeable, (value) => { values.takeable = value; }));
        controls().drawIcons();
      }
      if (values.docId) {
        chosen.append(
          element("span", "map-scene__pin-doc-name", current ? `${current.title} · ${KINDS[current.kind] || ""}` : "Una ficha que ya no podés abrir"),
          button("btn btn--ghost btn--sm", "Quitar", () => { values.docId = null; void draw(); }),
        );
      }
      const query = search.value.trim().toLowerCase();
      list.replaceChildren();
      if (values.docId || !query) return;
      const found = all.filter((doc) => doc.title.toLowerCase().includes(query)).slice(0, 8);
      for (const doc of found) {
        const row = button("map-scene__pin-doc-option", "", () => pick(doc));
        row.append(element("span", "", doc.title), element("span", "atlas-edit-token__hint", KINDS[doc.kind] || ""));
        list.append(row);
      }
      if (!all.some((doc) => doc.title.toLowerCase() === query)) {
        const title = search.value.trim();
        list.append(button("map-scene__pin-doc-option map-scene__pin-doc-option--new", `Crear el objeto «${title}»`, () => void create(title)));
      }
    }
    search.addEventListener("input", () => void draw());
    node.append(label, chosen, search, list, hint, take);
    void draw();
    return node;
  }

  function saveEdit() {
    if (!drawn || drawn.note.mode !== "edit") return;
    const distance = root().querySelector(".map-scene__pin-range input");
    if (drawn.values.shown && !distance.reportValidity()) return;
    // El campo muestra [[Título]]; lo que se guarda lleva el ID de cada ficha elegida.
    drawn.note.save({ ...drawn.values, body: drawn.mentions ? drawn.mentions.markdown() : drawn.values.body });
  }

  function buildEdit(note, values) {
    const modal = shell(note, note.isNew ? "Nuevo punto de interés" : "Editar punto de interés");
    const body = element("div", "atlas-modal-body atlas-edit-token__body");

    const left = element("div", "atlas-edit-token__column map-scene__settings-column");
    const name = element("input", "atlas-input");
    name.type = "text";
    name.autocomplete = "off";
    name.maxLength = note.maxName;
    name.value = values.name;
    name.placeholder = "Debajo de la cama";
    name.dataset.autofocus = "true";
    name.addEventListener("input", () => { values.name = name.value; });
    const text = element("textarea", "atlas-input map-scene__pin-textarea");
    text.rows = 9;
    text.value = values.body;
    text.placeholder = "Lo que hay acá, lo que se encuentra, lo que pasa…";
    text.addEventListener("input", () => { values.body = text.value; });
    const chronicleId = drawn?.chronicleId;
    if (worldOn && chronicleId) left.append(docField(values, name, chronicleId));
    left.append(
      field("Nombre", name),
      field("Nota", text, worldOn
        ? "Para enlazar una ficha de Mundo, escribí [[ y elegila de la lista."
        : "Para enlazar una revelación, escribí su título entre corchetes dobles: [[Carta de Zarlanga]]."),
    );
    // El mismo autocompletado de Mundo. Se engancha con el campo ya dentro de su fila.
    if (worldOn && chronicleId && global.ABNShared?.worldMentions) {
      drawn.mentions = global.ABNShared.worldMentions.attach(text, null, chronicleId, () => linkOptions(chronicleId));
    }

    const right = element("div", "atlas-edit-token__column map-scene__settings-column");
    const icons = element("div", "atlas-edit-token__field");
    icons.append(element("span", "atlas-edit-token__label", "Ícono"), iconPicker(note, values));
    const range = rangeField(values);
    right.append(
      icons,
      switchRow("Mostrar nombre", "El nombre aparece debajo del POI en el mapa.", values.showName, (value) => { values.showName = value; }),
      switchRow("Revelar a los jugadores", "Pueden ver el POI y leer la nota si está a la vista y a su alcance.", values.shown, (value) => {
        values.shown = value;
        range.hidden = !value;
      }),
      range,
    );
    body.append(left, right);

    const footer = element("div", "atlas-modal-footer");
    if (!note.isNew) footer.append(button("btn btn--destructive btn--sm map-scene__pin-remove", "Eliminar", () => drawn?.note.remove()));
    footer.append(
      button("btn btn--outline btn--sm", "Cancelar", () => drawn?.note.close()),
      button("btn btn--default btn--sm", "Guardar", saveEdit),
    );
    modal.append(body, footer);
    return modal;
  }

  /** Muestra la pantalla de un POI, o la saca con `null`. Los enlaces se buscan en la crónica `chronicleId`. */
  function show(note, chronicleId, takes) {
    const host = root();
    if (!host) return;
    if (!note) {
      drawn = null;
      host.classList.add("hidden");
      host.replaceChildren();
      return;
    }
    const values = { name: note.name, icon: note.icon, body: note.body, showName: note.showName, shown: note.shown, revealMeters: note.revealMeters ?? null, docId: note.docId ?? null, takeable: !!note.takeable };
    drawn = { note, chronicleId, values };
    const offer = note.mode === "read" ? takes?.offer(note) ?? null : null;
    // Un jugador que interactúa con un POI sin nota va directo a su ficha, salvo que se la pueda llevar.
    if (note.mode === "read" && !note.canEdit && note.docId && !note.body.trim() && !offer) {
      const open = drawn;
      void openLink(`doc:${note.docId}`).finally(() => { if (drawn === open) open.note.close(); });
      return;
    }
    const modal = note.mode === "edit" ? buildEdit(note, values) : buildRead(note, offer);
    host.replaceChildren(modal);
    host.classList.remove("hidden");
    controls().drawIcons();
    (modal.querySelector("[data-autofocus]") ?? modal).focus({ preventScroll: true });
  }

  /** Escape la cierra; Ctrl o Cmd + Enter guarda. Ninguna tecla llega al mapa. */
  function onKeyDown(event) {
    if (!drawn) return;
    event.stopPropagation();
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && drawn.note.mode === "edit") {
      event.preventDefault();
      saveEdit();
    } else if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      drawn.note.close();
    }
  }

  /** Un clic en el fondo cierra la nota que se lee. La que se edita no: se perdería lo escrito. */
  function onClick(event) {
    if (drawn && drawn.note.mode === "read" && event.target === root()) drawn.note.close();
  }

  /** Engancha la pantalla que se acaba de cargar. */
  function init() {
    drawn = null;
    global.ABNShared?.worldService?.available?.().then((on) => { worldOn = !!on; }).catch(() => {});
    const host = root();
    if (!host) return;
    host.addEventListener("keydown", onKeyDown);
    host.addEventListener("click", onClick);
  }

  ns.pinNote = { init, show, isOpen: () => !!drawn };
})(window);
