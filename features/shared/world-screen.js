// Ficha común para Mundo y notas. Una sesión por apertura del visor compartido.
(function initWorldScreen(global) {
  const shared = global.ABNShared;
  const service = shared.worldService;
  const esc = global.escapeHtml;
  const labels = { reader: "Lector", editor: "Editor" };
  const kinds = [
    { key: "npc", label: "PNJ", plural: "PNJs", icon: "user" },
    { key: "place", label: "Lugar", plural: "Lugares", icon: "map-pin" },
    { key: "object", label: "Objeto", plural: "Objetos", icon: "package" },
    { key: "group", label: "Grupo", plural: "Grupos", icon: "users" },
    { key: "knowledge", label: "Conocimiento", plural: "Conocimientos", icon: "scroll-text" },
    { key: "note", label: "Nota", plural: "Notas", icon: "file-text" },
  ];
  const kind = key => kinds.find(item => item.key === key);
  // Mismas claves que world_documents_subtype_check. Las etiquetas pueden cambiar.
  const other = { label: "Otro", icon: "shapes" };
  const subtypes = {
    npc: {
      vampire: { label: "Vampiro", icon: "droplet" },
      ghoul: { label: "Ghoul", icon: "link" },
      mortal: { label: "Mortal", icon: "heart-pulse" },
      werewolf: { label: "Hombre lobo", icon: "moon" },
      other,
    },
    place: {
      haven: { label: "Refugio", icon: "home" },
      hq: { label: "Sede", icon: "building-2" },
      elysium: { label: "Elysium", icon: "landmark" },
      business: { label: "Comercio", icon: "store" },
      residence: { label: "Residencia", icon: "bed-double" },
      interest: { label: "Punto de interés", icon: "compass" },
      other,
    },
    object: {
      weapon: { label: "Arma", icon: "swords" },
      vehicle: { label: "Vehículo", icon: "car" },
      artifact: { label: "Artefacto", icon: "sparkles" },
      document: { label: "Documento", icon: "file" },
      relic: { label: "Reliquia", icon: "gem" },
      container: { label: "Contenedor", icon: "archive" },
      other,
    },
    group: {
      clan: { label: "Clan", icon: "shield" },
      sect: { label: "Secta", icon: "flag" },
      coterie: { label: "Cuadrilla", icon: "users-2" },
      organization: { label: "Organización", icon: "network" },
      other,
    },
    knowledge: {
      rumor: { label: "Rumor", icon: "ear" },
      secret: { label: "Secreto", icon: "lock" },
      legend: { label: "Leyenda", icon: "book-open" },
      event: { label: "Acontecimiento", icon: "calendar-days" },
      other,
    },
    note: {
      hypothesis: { label: "Hipótesis", icon: "lightbulb" },
      reminder: { label: "Recordatorio", icon: "bell" },
      research: { label: "Investigación", icon: "search" },
      other,
    },
  };
  const subtypeOf = doc => subtypes[doc.kind]?.[doc.subtype_id];
  const documentIcon = doc => subtypeOf(doc)?.icon || kind(doc.kind)?.icon || "file";
  function kindLabel(doc) {
    return [kind(doc.kind)?.label, subtypeOf(doc)?.label].filter(Boolean).join(" · ");
  }

  const titleHints = {
    npc: "Nombre del personaje", place: "Nombre del lugar", object: "Nombre del objeto",
    group: "Nombre del grupo", knowledge: "Título del conocimiento", note: "Título de la nota",
  };

  function bindClassification(form, type, current) {
    const { title, subtype } = form.elements;
    const options = form.querySelector(".wd-subtypes");
    function show(key, selected = "") {
      title.placeholder = titleHints[key];
      subtype.value = selected || "";
      options.innerHTML = Object.entries(subtypes[key]).map(([id, item]) =>
        `<button class="btn btn--ghost" type="button" data-value="${id}" aria-pressed="${id === selected}">
          <i data-lucide="${item.icon}" aria-hidden="true"></i>${item.label}</button>`).join("");
      icons(options);
    }
    form.querySelector(".wd-kinds")?.addEventListener("change", () => show(form.elements.kind.value));
    options.onclick = event => {
      const choice = event.target.closest("button");
      if (!choice) return;
      subtype.value = subtype.value === choice.dataset.value ? "" : choice.dataset.value;
      for (const button of options.children) button.setAttribute("aria-pressed", button.dataset.value === subtype.value);
    };
    show(type.key, current);
  }

  const formats = [
    { icon: "heading-2", label: "Subtítulo", prefix: "## " },
    { icon: "bold", label: "Negrita", wrap: "**" },
    { icon: "italic", label: "Cursiva", wrap: "*" },
    { icon: "list", label: "Lista", prefix: "- " },
    { icon: "quote", label: "Cita", prefix: "> " },
    { icon: "link", label: "Mencionar documento", wrap: "[[", end: "]]" },
  ];

  function applyFormat(input, { prefix, wrap, end = wrap }) {
    const { selectionStart: start, selectionEnd: finish, value } = input;
    input.focus();
    // Una inserción por vez para que el autocompletado mantenga los ID de las
    // menciones dentro del texto seleccionado.
    function insert(at, text) {
      input.setRangeText(text, at, at, "end");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (prefix) {
      const first = value.slice(0, start).lastIndexOf("\n") + 1;
      const lines = value.slice(first, finish).replace(/\n$/, "").split("\n");
      let at = first;
      for (const line of lines) {
        insert(at, prefix);
        at += prefix.length + line.length + 1;
      }
      input.setSelectionRange(start + prefix.length, finish + prefix.length * lines.length);
    } else {
      insert(finish, end);
      insert(start, wrap);
      input.setSelectionRange(start + wrap.length, finish + wrap.length);
    }
  }

  // Pone una imagen adjunta en su propio renglón, donde está el cursor.
  function insertPicture(input, name) {
    const at = input.selectionStart;
    const before = at > 0 && input.value[at - 1] !== "\n" ? "\n\n" : "";
    const after = at < input.value.length && input.value[at] !== "\n" ? "\n\n" : "\n";
    input.focus({ preventScroll: true });
    input.setRangeText(before + "![](adjunto:" + name + ")" + after, at, at, "end");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function bindEditor(form, mentions, pictures = text => text) {
    const { content } = form.elements;
    const tools = form.querySelector(".wd-tools");
    const preview = form.querySelector("article");
    const toggle = form.querySelector("[data-preview]");
    tools.innerHTML = formats.map(({ icon, label }, i) =>
      `<button type="button" class="btn-icon btn-icon--plain btn-icon--md" data-format="${i}"
        title="${label}" aria-label="${label}"><i data-lucide="${icon}"></i></button>`).join("");
    tools.onclick = event => {
      const button = event.target.closest("button");
      if (button?.dataset.format) applyFormat(content, formats[button.dataset.format]);
    };
    toggle.onclick = () => {
      const viewing = preview.hidden;
      preview.hidden = !viewing;
      content.hidden = tools.hidden = viewing;
      toggle.innerHTML = viewing ? '<i data-lucide="pencil"></i>Editar' : '<i data-lucide="eye"></i>Vista previa';
      icons(toggle);
      if (viewing) shared.worldLinks.renderText(preview, pictures(mentions.markdown()), mentions.options());
      else content.focus();
    };
  }

  const icons = node => global.lucide?.createIcons({ nodes: [node] });
  const isAuthor = doc => doc.permission === "author";
  const chip = (person, options) => global.ABNCharacterChip.buildChipMarkup({
    name: person?.name || "Participante anterior", avatar_url: person?.avatar,
  }, options);

  function showPicker(popup, anchor, title, content, back) {
    // El diálogo nativo mantiene el foco y recibe Escape antes que la ficha.
    popup.onkeydown = event => {
      if (event.key === "Escape") event.stopPropagation();
    };
    popup.onclick = event => {
      if (event.target !== popup) return;
      const r = popup.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) popup.close();
    };
    function position() {
      const rect = anchor.getBoundingClientRect();
      const gap = 8;
      const below = rect.bottom + gap;
      const above = rect.top - gap - popup.offsetHeight;
      const top = below + popup.offsetHeight > innerHeight - gap && above >= gap ? above : below;
      const left = innerWidth < 440 ? (innerWidth - popup.offsetWidth) / 2 : rect.left;
      popup.style.setProperty("--popover-left", Math.max(gap, Math.min(left, innerWidth - popup.offsetWidth - gap)) + "px");
      popup.style.setProperty("--popover-top", Math.max(gap, Math.min(top, innerHeight - popup.offsetHeight - gap)) + "px");
    }

    popup.innerHTML = `<header>
      ${back ? '<button type="button" data-back class="btn-icon btn-icon--plain" aria-label="Volver a personajes"><i data-lucide="arrow-left"></i></button>' : ""}
      <strong>${title}</strong>
      <button type="button" class="btn-modal-close" data-close aria-label="Cerrar"><i data-lucide="x"></i></button>
    </header>${content}`;
    popup.querySelector("[data-close]").onclick = () => popup.close();
    popup.querySelector("[data-back]")?.addEventListener("click", back);
    icons(popup);
    if (!popup.open) popup.showModal();
    popup.scrollTop = 0;
    position();
    popup.querySelector("[data-candidate], [data-permission]:not(:disabled), input[type=search]")?.focus({ preventScroll: true });
    return position;
  }
  function participants(host, doc, change) {
    const author = isAuthor(doc);
    const members = doc.people.filter(p => labels[p.permission]);
    const candidates = doc.people.filter(p => !p.permission);
    const canAdd = candidates.length && !doc.is_archived && (author || doc.kind !== "note");
    const manage = author && !doc.is_archived;
    const creator = doc.people.find(p => p.id === doc.author_id);
    // Una cara por participante; el nombre y el permiso aparecen debajo al pasar o enfocar.
    const face = (person, role, clickable) => {
      const name = person?.name || "Participante anterior";
      const attrs = `class="wd-face${role === "Autor" ? " wd-face--author" : ""}" data-tip="${esc(name + " · " + role)}"
        aria-label="${esc(name + ", " + role)}"`;
      const picture = portrait({ name, avatar: person?.avatar });
      return clickable
        ? `<button type="button" ${attrs} data-person="${esc(person.id)}" aria-haspopup="dialog">${picture}</button>`
        : `<span ${attrs} role="img" tabindex="0">${picture}</span>`;
    };
    // Abierta a toda la crónica: una sola cara por todos, más quienes además pueden editar.
    const shown = doc.everyone ? members.filter(p => p.permission === "editor") : members;
    const total = members.length + 1;
    const summary = doc.everyone ? "Toda la crónica" : total === 1 ? "Solo el autor" : total + " participantes";
    const crowd = `class="wd-face wd-face--everyone" data-tip="Toda la crónica · Lector" aria-label="Toda la crónica, Lector"`;
    const crowdIcon = '<span class="wd-avatar" aria-hidden="true"><i data-lucide="users"></i></span>';
    host.innerHTML = `
      <div class="wd-label"><h3>Participantes</h3>
        ${canAdd ? `<button class="btn-icon btn-icon--plain btn-icon--md" type="button"
          data-add aria-haspopup="dialog" aria-label="Agregar participante" title="Agregar participante"><i data-lucide="plus"></i></button>` : ""}
      </div>
      <div class="wd-faces">
        ${face(creator, "Autor", false)}
        ${doc.everyone ? manage ? `<button type="button" ${crowd} data-everyone aria-haspopup="dialog">${crowdIcon}</button>`
          : `<span ${crowd} role="img" tabindex="0">${crowdIcon}</span>` : ""}
        ${shown.map(p => face(p, labels[p.permission], manage)).join("")}
      </div>
      <p class="wd-faces-caption" aria-hidden="true">${esc(summary)}</p>
      <dialog class="app-popover wd-picker" aria-label="Participantes"></dialog>`;
    const caption = host.querySelector(".wd-faces-caption");
    const faces = host.querySelector(".wd-faces");
    const tell = event => {
      const target = event.target.closest?.(".wd-face");
      caption.textContent = target ? target.dataset.tip : summary;
      caption.classList.toggle("wd-faces-caption--named", Boolean(target));
    };
    faces.onmouseover = faces.onfocusin = tell;
    faces.onmouseleave = faces.onfocusout = () => tell({ target: document.createElement("i") });
    icons(host);
    if (!canAdd && !manage) return;
    const popup = host.querySelector(".wd-picker");
    let anchor;

    const display = (title, content, back) => showPicker(popup, anchor, title, content, back && choosePerson);

    function choosePerson() {
      display(author ? "Agregar participante" : "Agregar lector", `
        ${manage && !doc.everyone ? `<button class="btn btn--ghost wd-everyone wd-whole" type="button" data-whole>
          <i data-lucide="users"></i><span>Toda la crónica<small>La lee cualquiera que participe, también quien entre después</small></span></button>` : ""}
        <div class="wd-candidates">
          ${candidates.map(p => chip(p, { dataAttrs: {
            "data-candidate": p.id, "aria-label": p.name,
          }, statusLabel: candidates.some(other => other.id !== p.id && other.name === p.name) ? p.player_name : null })).join("")}
        </div>
        ${candidates.length > 1 ? `<button class="btn btn--ghost wd-everyone" type="button" data-candidate="all">
          <i data-lucide="users"></i>Todos los restantes (${candidates.length})</button>` : ""}
        <small class="wd-muted">También podrán leer los comentarios anteriores.</small>`);
      const whole = popup.querySelector("[data-whole]");
      if (whole) whole.onclick = () => {
        popup.close();
        change("everyone", true);
      };
      popup.querySelectorAll("[data-candidate]").forEach(button => {
        button.onclick = () => {
          const person = button.dataset.candidate === "all"
            ? { id: null, name: `Todos los restantes (${candidates.length})` }
            : candidates.find(p => p.id === button.dataset.candidate);
          if (!person) return;
          if (author) choosePermission(person);
          else {
            popup.close();
            change(person.id, "reader");
          }
        };
      });
    }

    function choosePermission(person) {
      const current = person.permission;
      const name = person.id ? chip(person, { readonly: true }) : esc(person.name);
      display(name, `
        <div class="wd-permissions">
          ${Object.entries(labels).map(([value, label]) => `
            <button type="button" class="btn btn--ghost" data-permission="${value}" ${current === value ? 'disabled aria-current="true"' : ""}>
              <i data-lucide="${value === "editor" ? "pencil" : "eye"}"></i>
              <span>${label}<small>${value === "editor" ? "Puede editar y comentar" : "Puede leer y comentar"}</small></span>
              ${current === value ? '<i data-lucide="check"></i>' : ""}
            </button>`).join("")}
        </div>
        ${current ? '<button class="btn btn--ghost" type="button" data-remove><i data-lucide="user-minus"></i>Quitar acceso</button>' : ""}`, !current);
      popup.querySelectorAll("[data-permission]").forEach(button => {
        button.onclick = () => {
          popup.close();
          change(person.id, button.dataset.permission);
        };
      });
      const remove = popup.querySelector("[data-remove]");
      if (remove) remove.onclick = async () => {
        popup.close();
        if (await shared.modal.confirm(`¿Quitarle a ${person.name} el acceso a este documento y sus comentarios?`, { confirmLabel: "Quitar" })) {
          change(person.id, "remove");
        }
      };
    }

    host.querySelector("[data-add]")?.addEventListener("click", event => {
      anchor = event.currentTarget;
      choosePerson();
    });
    const everyone = host.querySelector("button[data-everyone]");
    if (everyone) everyone.onclick = () => {
      anchor = everyone;
      display("Toda la crónica", `<small class="wd-muted">La lee cualquiera que participe de la crónica, también quien entre después.</small>
        <button class="btn btn--ghost" type="button" data-close-whole><i data-lucide="users-round"></i>Dejar de compartir con toda la crónica</button>`);
      popup.querySelector("[data-close-whole]").onclick = async () => {
        popup.close();
        if (await shared.modal.confirm("Dejan de verla quienes no estén agregados uno por uno.", { confirmLabel: "Dejar de compartir" })) {
          change("everyone", false);
        }
      };
    };
    host.querySelectorAll("button[data-person]").forEach(button => {
      button.onclick = () => {
        anchor = button;
        choosePermission(members.find(p => p.id === button.dataset.person));
      };
    });
  }

  function portrait(person) {
    const initial = Array.from(person.name || "?")[0].toUpperCase();
    return `<span class="wd-avatar" aria-hidden="true">${esc(initial)}${person.avatar
      ? `<img src="${esc(person.avatar)}" alt="">` : ""}</span>`;
  }

  function comments(host, doc, submit, draft, navigate) {
    const people = new Map(doc.people.map(p => [p.id, p]));
    const characters = new Map((doc.comment_characters || []).map(c => [c.id, c]));
    const mine = [...characters.values()].filter(c => c.mine);
    const key = `wd-comment-character:${doc.chronicle_id}:${doc.me}`;
    const preferred = draft?.characterId || sessionStorage.getItem(key);
    let author = mine.find(c => c.id === preferred) || mine[0] ||
      { id: null, name: people.get(doc.me)?.player_name || "Jugador" };
    const date = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" });
    host.innerHTML = `<div class="wd-thread-heading">
        <h3 class="wd-heading">Comentarios <span class="wd-muted">${doc.comments.length}</span></h3>
        <button type="button" class="btn btn--ghost" data-compose aria-expanded="false" aria-controls="wd-reply">
          <i data-lucide="message-square"></i><span>Comentar</span>
        </button>
      </div>
      <form class="wd-compose" id="wd-reply" hidden>
        <div class="wd-signature"></div>
        <textarea class="doc-form-input" name="body" placeholder="Escribí un comentario… Usá [[ para mencionar." aria-label="Comentario" required maxlength="4000" rows="2">${esc(draft?.text || "")}</textarea>
        <button class="btn btn--primary" type="submit">Publicar</button>
      </form>
      <dialog class="app-popover wd-picker wd-character-picker" aria-label="Comentar como"></dialog>
      <div class="wd-thread"></div>`;
    const composer = host.querySelector("#wd-reply");
    const signature = composer.querySelector(".wd-signature");
    const popup = host.querySelector("dialog");
    const toggle = host.querySelector("[data-compose]");
    // También si la imagen dejó de estar disponible queda visible la inicial.
    host.addEventListener("error", event => {
      if (event.target.matches(".wd-avatar img")) event.target.remove();
    }, true);

    function showAuthor() {
      const identity = portrait(author) + `<strong>${esc(author.name)}</strong>`;
      signature.innerHTML = mine.length > 1
        ? `<button type="button" aria-haspopup="dialog" aria-label="Comentar como ${esc(author.name)}" title="Cambiar personaje">
            ${identity}<i data-lucide="chevron-down"></i></button>`
        : identity;
      const button = signature.querySelector("button");
      if (!button) return;
      icons(signature);
      button.onclick = () => {
        showPicker(popup, button, "Comentar como", `<div class="wd-characters">${mine.map(c =>
          `<button type="button" class="btn btn--ghost" data-character="${c.id}" aria-pressed="${c.id === author.id}">
            ${portrait(c)}<span>${esc(c.name)}</span>${c.id === author.id ? '<i data-lucide="check"></i>' : ""}
          </button>`).join("")}</div>`);
        popup.querySelectorAll("[data-character]").forEach(option => {
          option.onclick = () => {
            author = characters.get(option.dataset.character);
            sessionStorage.setItem(key, author.id);
            popup.close();
            showAuthor();
            composer.elements.body.focus();
          };
        });
        popup.querySelector('[aria-pressed="true"]')?.focus();
      };
    }

    function expand(open) {
      composer.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector("span").textContent = open ? "Ocultar" : composer.elements.body.value.trim() ? "Continuar" : "Comentar";
    }
    toggle.onclick = () => {
      expand(composer.hidden);
      if (!composer.hidden) composer.elements.body.focus();
    };
    showAuthor();
    expand(Boolean(draft?.open));

    function bindComposer(form, commentId = null) {
      const field = form.elements.body;
      const refs = shared.worldMentions.attach(field, doc, doc.chronicle_id);
      form.onsubmit = event => {
        event.preventDefault();
        const value = refs.markdown().trim();
        if (value) submit(commentId, value, commentId ? null : author.id);
      };
      return refs.markdown;
    }
    const draftText = bindComposer(composer);
    for (const comment of doc.comments) {
      const article = document.createElement("article");
      article.className = "wd-comment";
      const person = characters.get(comment.character_sheet_id) ||
        (comment.signature_name ? { name: comment.signature_name } : people.get(comment.player_id)) ||
        { name: "Participante anterior" };
      function render() {
        article.innerHTML = `<header>
          ${portrait(person)}
          <strong>${esc(person.name)}</strong>
          <time datetime="${esc(comment.created_at)}">${esc(date.format(new Date(comment.created_at)))}${comment.edited_at ? " · Editado" : ""}</time>
          ${comment.player_id === doc.me ? `<div class="wd-buttons">
            <button type="button" class="btn-icon btn-icon--plain btn-icon--md" data-edit title="Editar comentario" aria-label="Editar comentario"><i data-lucide="pencil"></i></button>
            <button type="button" class="btn-icon btn-icon--plain btn-icon--md" data-delete title="Eliminar comentario" aria-label="Eliminar comentario"><i data-lucide="trash-2"></i></button>
          </div>` : ""}
        </header><p></p>`;
        shared.worldLinks.renderText(article.querySelector("p"), comment.body, doc.link_options || [], navigate, { plain: true });
        if (comment.player_id !== doc.me) return;
        article.querySelector("[data-delete]").onclick = async () => {
          if (await shared.modal.confirm("¿Eliminar tu comentario?", { confirmLabel: "Eliminar" })) submit(comment.id, null);
        };
        article.querySelector("[data-edit]").onclick = () => {
          article.querySelector(".wd-buttons").remove();
          article.querySelector("p").outerHTML = `<form class="wd-compose">
            <textarea name="body" class="doc-form-input" aria-label="Editar comentario" rows="3" maxlength="4000" required>${esc(comment.body)}</textarea>
            <div class="wd-buttons"><button type="button" class="btn btn--ghost">Cancelar</button>
            <button type="submit" class="btn btn--primary">Guardar</button></div></form>`;
          article.querySelector("button").onclick = () => { render(); icons(article); };
          bindComposer(article.querySelector("form"), comment.id);
          article.querySelector("textarea").focus();
        };
      }
      render();
      host.querySelector(".wd-thread").append(article);
    }
    return () => ({ text: draftText(), open: !composer.hidden, characterId: author.id });
  }

  // La ficha es una capa a pantalla completa con URL propia (`#entity?id=…`). Abrirla suma
  // una entrada al historial sin recargar la pantalla de abajo; «Volver» y el atrás del
  // navegador hacen lo mismo. `abnWorld` cuenta las entradas sumadas desde esa pantalla.
  const ROUTE = "entity";
  const day = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" });
  let layer = null;
  let worldOn = false;
  const urlOf = target => "#" + ROUTE + "?id=" + encodeURIComponent(target);
  function routeOf(hash) {
    const [base, query = ""] = String(hash || "").replace(/^#/, "").split("?");
    return base === ROUTE ? new URLSearchParams(query) : null;
  }
  const ownsHash = hash => worldOn && Boolean(routeOf(hash));
  const depth = () => global.history.state?.abnWorld || 0;
  const pushEntry = hash => global.history.pushState({ abnWorld: depth() + 1 }, "", hash);
  // Deja la URL en la pantalla desde la que se abrió la capa.
  function unwind() {
    const steps = depth();
    if (!steps) return Promise.resolve(false);
    return new Promise(resolve => {
      const done = () => {
        clearTimeout(timer);
        global.removeEventListener("popstate", done);
        resolve(true);
      };
      const timer = setTimeout(done, 1000);
      global.addEventListener("popstate", done);
      global.history.go(-steps);
    });
  }
  function goToChronicle(chronicle, tab = "mundo") {
    if (chronicle) sessionStorage.setItem("chronicle-tab", tab);
    global.location.replace(chronicle ? "#chronicle?id=" + encodeURIComponent(chronicle) : "#chronicles");
  }
  // El enrutador delega acá cuando la URL es de una ficha: un enlace pegado, una recarga
  // o el atrás/adelante del navegador entre fichas.
  function handleRoute(params) {
    worldOn = true;
    const target = params.get("id");
    if (layer) {
      if (target) layer.goto(target);
      return;
    }
    // Una creación a medias no se puede retomar desde la URL.
    if (!target) return goToChronicle(params.get("new"));
    open({ id: target, fromRoute: true });
  }

  function open({ id, chronicleId, initialKind = "note", canCreateKnowledge = false, sheetId, onSaved, onClosed, fromRoute = false } = {}) {
    let doc, busy = false, closed = false, changed = false;
    let editing = false;
    let isDirty = () => false;
    const trail = [];
    const firstId = id;
    let getDraft = () => null;
    let mentions;
    let localImage;
    worldOn = true;
    layer?.dismiss();
    if (!fromRoute) pushEntry(id ? urlOf(id) : "#" + ROUTE + "?new=" + encodeURIComponent(chronicleId || ""));
    const screen = shared.documentScreen.open({
      docType: "world", title: id ? "Cargando…" : "Nuevo documento",
      closeIcon: "arrow-left", closeLabel: "Volver",
      onRequestClose: () => { void back(); },
      keepOnHash: hash => Boolean(routeOf(hash)),
      onClosed() {
        setMeta("");
        closed = true;
        if (layer === session) layer = null;
        sizeObserver.disconnect();
        shared.imageLightbox.close();
        mentions?.close();
        releasePreview();
        const original = firstId || id;
        if (changed) onSaved?.({ noteId: original, id: original });
        onClosed?.(doc);
      },
    });
    // Cerrar desde el código también deja la URL donde estaba.
    const api = { ...screen, close: () => exit() };
    const session = {
      goto: target => {
        if (closed || target === id) return;
        void refresh({ target, back: trail.at(-1)?.id === target, lenient: true }).catch(() => {});
      },
      dismiss: () => screen.close(),
    };
    layer = session;
    const body = api.getBody();

    // Renglón bajo el título: quién la escribió y cuándo se tocó por última vez.
    function setMeta(text) {
      const wrap = body.closest(".ds-shell").querySelector(".ds-title-wrap");
      let line = wrap.querySelector(".wd-meta");
      if (!text) return line?.remove();
      if (!line) {
        line = document.createElement("p");
        line.className = "wd-meta";
        wrap.querySelector(".ds-title").after(line);
      }
      line.textContent = text;
    }

    function fallback() {
      const under = global.abnCurrentRoute?.();
      if (under) return global.location.replace("#" + under);
      goToChronicle(doc?.chronicle_id || chronicleId, doc?.kind === "note" ? "diario" : "mundo");
    }
    // Un paso atrás: la ficha anterior o la pantalla desde la que se llegó.
    function leave() {
      if (depth()) global.history.back();
      else fallback();
    }
    async function exit() {
      const pushed = depth();
      screen.close();
      if (pushed) await unwind();
      else fallback();
    }
    async function back() {
      // Leyendo siempre se puede volver, aunque una carga siga en curso.
      if (closed || (editing && busy)) return;
      if (editing && isDirty() && !await shared.modal.confirm("Hay cambios sin guardar. ¿Descartarlos?", { confirmLabel: "Descartar" })) return;
      if (closed) return;
      leave();
    }
    function unavailable() {
      editing = false;
      setMeta("");
      api.setTitle("Ficha no disponible");
      api.setSubtitle("");
      api.setTags([]);
      api.setActions([]);
      api.setFooterActions([]);
      body.innerHTML = `<div class="wd-empty">
        <i data-lucide="lock" aria-hidden="true"></i>
        <h3>No tenés acceso a esta ficha</h3>
        <p>Puede que ya no exista, que esté archivada o que no la hayan compartido con vos. Pedile acceso a quien te pasó el enlace.</p>
        <button type="button" class="btn btn--ghost" data-leave><i data-lucide="arrow-left"></i>Volver</button>
      </div>`;
      body.querySelector("[data-leave]").onclick = leave;
      icons(body);
    }
    async function copyLink() {
      const target = id;
      const link = global.location.origin + global.location.pathname + urlOf(target);
      try {
        await global.navigator.clipboard.writeText(link);
      } catch (_error) {
        await shared.modal.alert(link, { title: "Enlace de la ficha" });
        return;
      }
      if (closed || id !== target) return;
      api.updateAction("link", { icon: "check", title: "Enlace copiado" });
      setTimeout(() => {
        if (!closed && id === target) api.updateAction("link", { icon: "link", title: "Copiar enlace" });
      }, 1600);
    }
    // El alto útil varía con el título y las etiquetas. Mantener el scroll del
    // documento en ds-body para conservar la posición al seguir enlaces.
    const sizeObserver = new ResizeObserver(([entry]) => {
      body.querySelector(".wd-content")?.style.setProperty("--wd-available", entry.contentRect.height + "px");
    });
    function releasePreview() {
      if (localImage) URL.revokeObjectURL(localImage);
      localImage = null;
    }
    async function run(work) {
      if (closed || busy) return;
      busy = true;
      body.setAttribute("aria-busy", "true");
      try {
        await work();
      } catch (error) {
        if (!closed) await shared.modal.alert(error.message || "No se pudo completar la acción.", { title: "Documento" });
      } finally {
        busy = false;
        if (!closed) body.removeAttribute("aria-busy");
      }
    }
    // `lenient`: la URL ya cambió (atrás/adelante del navegador), así que una ficha que no se
    // puede leer se muestra como no disponible en vez de avisar y quedarse en la anterior.
    async function refresh({ draft = null, posted = false, target = id, back = false, lenient = false } = {}) {
      const next = await service.get(target);
      if (closed) return;
      if (!next) {
        if (target !== id && !lenient) throw new Error("El documento ya no existe o no tenés acceso.");
        if (target !== id) {
          if (back) trail.pop();
          else if (doc) trail.push({ id, title: doc.title, scroll: body.scrollTop, draft: null });
          id = target;
        }
        doc = null;
        unavailable();
        return;
      }
      [next.src, next.files] = await Promise.all([service.imageUrl(next.image_url), service.files(next)]);
      if (closed) return;
      // Otra parte de la ficha se guardó mientras se escribía el contenido: el texto sigue ahí.
      const writing = editing && doc && target === id && !back ? mentions?.markdown() : null;
      let scroll = 0;
      if (back) {
        const last = trail.pop();
        draft = last.draft;
        scroll = last.scroll;
      } else if (id !== target) {
        trail.push({ id, title: doc?.title || "", scroll: body.scrollTop, draft: doc ? getDraft() : null });
      }
      const moving = id !== target || back;
      id = target;
      doc = next;
      const kept = body.scrollTop;
      read(draft);
      if (writing != null) editBody(writing, { keep: kept });
      if (moving) body.scrollTop = scroll;
      if (posted) body.querySelector(".wd-thread .wd-comment")?.scrollIntoView({ block: "nearest" });
    }
    // Las imágenes adjuntas se nombran `adjunto:archivo` en el texto; para dibujarlas se cambia
    // ese nombre por su enlace firmado. Las de enlace externo pasan tal cual.
    const pictures = text => text.replace(/adjunto:([\w-]+\.[a-z0-9]+)/gi,
      (ref, name) => doc.files?.find(file => file.name === name)?.url || ref);
    const draftInput = () => body.querySelector(".wd-inline textarea");
    const inText = name => (draftInput()?.value ?? doc.body_markdown ?? "").includes("adjunto:" + name);
    function markFiles() {
      for (const row of body.querySelectorAll(".wd-file")) {
        row.querySelector(".wd-file-note").textContent = inText(row.dataset.name) ? "En el texto" : "Sin usar";
      }
    }
    // Lista de adjuntos al pie de la columna de datos: solo para quien puede editar.
    function renderFiles() {
      const box = body.querySelector(".wd-files");
      if (!box) return;
      const files = doc.files || [];
      box.hidden = !files.length;
      const writing = Boolean(draftInput());
      box.innerHTML = files.length ? `<div class="wd-label"><h3>Adjuntos</h3></div>
        <ul class="wd-file-list">${files.map(file => `<li class="wd-file" data-name="${esc(file.name)}">
          <img class="wd-file-thumb" src="${esc(file.url)}" alt="Imagen adjunta" loading="lazy">
          <span class="wd-file-note"></span>
          <button type="button" class="btn-icon btn-icon--plain btn-icon--md" data-file-copy
            title="${writing ? "Insertar en el texto" : "Copiar para pegar en el texto"}"
            aria-label="${writing ? "Insertar en el texto" : "Copiar para pegar en el texto"}">
            <i data-lucide="${writing ? "corner-down-left" : "copy"}"></i></button>
          <button type="button" class="btn-icon btn-icon--plain btn-icon--md" data-file-delete
            title="Borrar archivo" aria-label="Borrar archivo"><i data-lucide="trash-2"></i></button>
        </li>`).join("")}</ul>` : "";
      box.querySelectorAll(".wd-file-thumb").forEach(shared.imageLightbox.bind);
      markFiles();
      icons(box);
      box.onclick = async event => {
        const name = event.target.closest(".wd-file")?.dataset.name;
        const copy = event.target.closest("[data-file-copy]");
        if (copy) {
          const input = draftInput();
          if (input) return insertPicture(input, name);
          await navigator.clipboard.writeText("![](adjunto:" + name + ")");
          copy.innerHTML = '<i data-lucide="check"></i>';
          icons(copy);
          setTimeout(() => { if (copy.isConnected) { copy.innerHTML = '<i data-lucide="copy"></i>'; icons(copy); } }, 1500);
        } else if (event.target.closest("[data-file-delete]")) {
          if (busy) return;
          const warning = inText(name) ? "Esta imagen todavía está en el texto y ahí va a quedar un hueco. " : "";
          if (!await shared.modal.confirm(warning + "¿Borrar el archivo? No se puede recuperar.", { confirmLabel: "Borrar" })) return;
          run(async () => {
            await service.detach(doc, name);
            doc.files = doc.files.filter(file => file.name !== name);
            renderFiles();
          });
        }
      };
    }

    function navigate(event, target) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (target === id) return;
      // La URL cambia recién cuando la ficha se pudo abrir.
      run(async () => {
        if (editing && isDirty() && !await shared.modal.confirm("Hay cambios sin guardar. ¿Descartarlos?", { confirmLabel: "Descartar" })) return;
        await refresh({ target });
        if (!closed) pushEntry(urlOf(target));
      });
    }
    function read(draft = null) {
      editing = false;
      isDirty = () => false;
      mentions?.close();
      mentions = null;
      releasePreview();
      const owner = isAuthor(doc);
      const canEdit = owner || doc.permission === "editor";
      const shell = body.closest(".ds-shell");
      const actions = [{
        id: "link", kind: "icon", icon: "link", title: "Copiar enlace", ariaLabel: "Copiar enlace",
        className: "btn-icon--plain btn-icon--md", onClick: () => { void copyLink(); },
      }];
      if (owner) actions.push({
        id: "more", kind: "icon", icon: "more-horizontal", title: "Más acciones", ariaLabel: "Más acciones",
        className: "btn-icon--plain btn-icon--md",
        onClick: () => { if (!busy) manageDocument(); },
      });
      api.setTitle(doc.title);
      if (canEdit) bindTitle(shell.querySelector(".ds-title"));
      api.setSubtitle(kindLabel(doc) + (doc.is_archived ? " · Archivado" : ""));
      // Tipo y subtipo, cada uno con su ícono.
      const subtitle = shell.querySelector(".ds-subtitle");
      const part = (icon, label) => `<span class="wd-kind"><i data-lucide="${esc(icon)}" aria-hidden="true"></i>${esc(label)}</span>`;
      const sub = subtypeOf(doc);
      const separator = '<span class="wd-kind-sep" aria-hidden="true">·</span>';
      const taxonomy = [
        part(kind(doc.kind)?.icon || "file", kind(doc.kind)?.label || "Documento"),
        sub && part(sub.icon, sub.label),
      ].filter(Boolean).join(separator);
      // El tipo queda fijo desde que se crea la ficha; el subtipo se elige desde acá.
      subtitle.innerHTML = [
        canEdit ? `<button type="button" class="wd-kind-edit" data-subtype-edit aria-haspopup="dialog"
          title="Cambiar subtipo" aria-label="Cambiar subtipo">${taxonomy}<i data-lucide="chevron-down" aria-hidden="true"></i></button>` : taxonomy,
        doc.is_archived && '<span class="wd-kind">Archivado</span>',
      ].filter(Boolean).join(separator);
      icons(subtitle);
      const subtypeButton = subtitle.querySelector("[data-subtype-edit]");
      if (subtypeButton) subtypeButton.onclick = () => { if (!busy) chooseSubtype(subtypeButton); };
      api.setTags(doc.tags);
      if (canEdit && (doc.kind === "note" || doc.revelation_id)) bindTags(shell.querySelector(".ds-tags"));
      const writer = doc.people.find(p => p.id === doc.author_id)?.name;
      const touched = doc.updated_at && !Number.isNaN(Date.parse(doc.updated_at))
        ? "Editada el " + day.format(new Date(doc.updated_at)) : "";
      setMeta([writer && "Por " + writer, touched].filter(Boolean).join(" · "));
      api.setActions(actions);
      api.setFooterActions([]);
      body.innerHTML = `<div class="wd-content${doc.title.length > 20 ? " wd-long-title" : ""}">
        <div class="wd-reading">
          <div class="wd-story">
            ${canEdit ? `<div class="wd-story-tools"><button type="button" class="btn btn--ghost" data-edit-body>
              <i data-lucide="pencil"></i><span>Editar</span></button></div>` : ""}
            <article class="doc-markdown"></article>
          </div>
          <section class="wd-related" aria-label="Relacionados"></section>
          <section class="wd-comments" aria-label="Comentarios"></section>
        </div>
        <aside class="wd-details" aria-label="Detalles del documento">
          ${doc.src ? `<div class="wd-cover-wrap">
            <img class="wd-cover" src="${esc(doc.src)}" alt="${esc(doc.title)}">
            ${canEdit ? `<div class="wd-cover-tools">
              <button type="button" class="btn btn--ghost" data-image-change><i data-lucide="replace"></i>Cambiar</button>
              <button type="button" class="btn-icon btn-icon--plain btn-icon--md" data-image-clear title="Quitar imagen" aria-label="Quitar imagen">
                <i data-lucide="trash-2"></i></button>
            </div>` : ""}
          </div>` : canEdit ? `<button type="button" class="wd-cover-add" data-image-change>
            <i data-lucide="image-plus"></i><span>Agregar imagen</span></button>` : ""}
          ${canEdit ? '<input type="file" data-image-file accept="image/png,image/jpeg,image/gif,image/avif,image/webp" hidden>' : ""}
          <section class="wd-location" aria-label="Ubicación" hidden></section>
          <section class="wd-people" aria-label="Participantes"></section>
          ${doc.organization ? `<section class="wd-saved" aria-label="En mi hoja">
            <div class="wd-label"><h3>En mi hoja</h3></div>
            <button type="button" data-action-id="favorite" aria-label="Guardar como" aria-haspopup="dialog"></button>
          </section>` : ""}
          ${canEdit ? '<section class="wd-files" aria-label="Adjuntos" hidden></section>' : ""}
        </aside>
        ${owner ? '<dialog class="app-popover wd-picker wd-manage" aria-label="Más acciones"></dialog>' : ""}
      </div>`;
      sizeObserver.disconnect();
      sizeObserver.observe(body);
      shared.imageLightbox.bind(body.querySelector(".wd-cover"));
      renderFiles();
      if (canEdit) {
        body.querySelector("[data-edit-body]").onclick = () => { if (!busy) editBody(); };
        bindCover();
      }
      const discussion = body.querySelector(".wd-comments");
      const article = body.querySelector(".doc-markdown");
      const related = body.querySelector(".wd-related");
      const move = (destination, shareWith) => run(async () => {
        await service.move(id, destination, shareWith);
        await refresh({ draft: getDraft() });
      });
      if (doc.organization) {
        const changeFavorite = async (sheet, category, add) => {
          const target = id;
          await service.favorite(target, sheet, category, add);
          if (!closed && id === target) sheetId = sheet;
        };
        shared.worldOrganization.render(body, doc, sheetId, changeFavorite);
      }
      shared.worldOrganization.renderWhere(body, doc, navigate, {
        move,
        // Un punto propio que todavía no tiene nombre de lugar (los marcados antes de que
        // se guardara) lo consigue la primera vez que lo abre quien puede ubicarlo.
        load: async () => {
          if (doc.is_archived) return null;
          const mark = await service.mapMark(id);
          if (mark?.lat == null || mark.inside || mark.place || !mark.can_place) return mark;
          return await service.namePlace(id, mark.lat, mark.lng) ? service.mapMark(id) : mark;
        },
        clear: () => run(async () => {
          await service.setMapMark(id, null, null);
          await refresh({ draft: getDraft() });
        }),
        place: (lat, lng) => run(async () => {
          await service.setMapMark(id, lat, lng);
          changed = true;
          await refresh({ draft: getDraft() });
        }),
        // El Mapa vive en la crónica: la ficha se cierra y deja el pedido para esa pantalla.
        goToMap: async mode => {
          const chronicle = doc.chronicle_id;
          sessionStorage.setItem("abn-world-map-intent", JSON.stringify({
            chronicleId: chronicle, id, title: doc.title, mode,
          }));
          screen.close();
          await unwind();
          const tab = document.querySelector('#chronicle-tabs .app-tab[data-tab="territorio"]');
          const here = new URLSearchParams(global.location.hash.split("?")[1] || "").get("id") === chronicle;
          if (tab && here && global.location.hash.startsWith("#chronicle?")) {
            tab.click();
            global.ABNChronicleDetail?.territory?.consumeMapIntent?.();
          } else {
            global.location.hash = "chronicle?id=" + encodeURIComponent(chronicle);
          }
        },
      });
      const mentioned = shared.worldLinks.renderText(article, pictures(doc.body_markdown || ""), doc.link_options || [], navigate);
      outline();
      const changeLink = (other, link) => run(async () => {
        await service.link(id, other, link);
        if (closed) return;
        const next = await service.get(id);
        if (closed) return;
        if (next?.permission !== doc.permission || next.updated_at !== doc.updated_at) {
          return refresh({ draft: getDraft() });
        }
        doc.link_options = next.link_options;
        const mentions = shared.worldLinks.renderText(article, pictures(doc.body_markdown || ""), doc.link_options, navigate);
        outline();
        shared.worldLinks.render(related, doc, mentions, navigate, changeLink);
      });
      shared.worldLinks.render(related, doc, mentioned, navigate, changeLink);
      const people = body.querySelector(".wd-people");
      const changePermission = (player, permission) => run(async () => {
        if (player === "everyone") await service.everyone(id, permission);
        else await service.participant(id, player, permission);
        changed = true;
        if (closed) return;
        const next = await service.get(id);
        if (closed) return;
        if (next?.permission !== doc.permission || next.is_archived !== doc.is_archived) {
          return refresh({ draft: getDraft() });
        }
        // Conservar el scroll, la portada y cualquier comentario que se esté editando.
        doc.people = next.people;
        doc.everyone = next.everyone;
        participants(people, doc, changePermission);
        icons(people);
        const member = Array.from(people.querySelectorAll("button[data-person]")).find(b => b.dataset.person === player);
        (member || people.querySelector("[data-add]"))?.focus({ preventScroll: true });
      });
      participants(people, doc, changePermission);
      getDraft = comments(discussion, doc, (commentId, text, characterId) => run(async () => {
        await service.comment(id, text, commentId, characterId);
        await refresh({ draft: commentId ? getDraft() : null, posted: !commentId });
      }), draft, navigate);
      icons(body);
    }

    // Guarda una sola parte de la ficha (nombre, contenido, imagen, subtipo o etiquetas);
    // lo demás viaja tal como está.
    function savePart(changes) {
      return run(async () => {
        await service.save(doc, {
          title: doc.title, body: doc.body_markdown || "", tags: null, subtypeId: doc.subtype_id || null, ...changes,
        });
        changed = true;
        await refresh({ draft: getDraft() });
      });
    }

    function bindTitle(heading) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn-icon btn-icon--plain wd-title-edit";
      button.title = "Cambiar nombre";
      button.setAttribute("aria-label", "Cambiar nombre");
      button.innerHTML = '<i data-lucide="pencil"></i>';
      heading.append(button);
      icons(heading);
      button.onclick = () => {
        if (busy) return;
        heading.innerHTML = `<input class="wd-title-input" aria-label="Nombre" required
          maxlength="${doc.revelation_id ? 120 : 160}" value="${esc(doc.title)}">`;
        const input = heading.firstElementChild;
        let done = false;
        const restore = () => {
          if (closed || !heading.contains(input)) return;
          api.setTitle(doc.title);
          bindTitle(heading);
        };
        const finish = save => {
          if (done) return;
          done = true;
          const value = input.value.trim();
          if (save && value && value !== doc.title) void savePart({ title: value }).then(restore);
          else restore();
        };
        input.onkeydown = event => {
          if (event.key === "Enter") finish(true);
          if (event.key === "Escape") {
            // Escape deja de escribir; no cierra la ficha.
            event.stopPropagation();
            finish(false);
          }
        };
        input.onblur = () => finish(true);
        input.focus();
        input.select();
      };
    }

    function chooseSubtype(anchor) {
      const popup = body.querySelector(".wd-organize-picker");
      showPicker(popup, anchor, "Subtipo", `<div class="wd-menu">${Object.entries(subtypes[doc.kind] || {}).map(([key, item]) => `
        <button type="button" class="btn btn--ghost" data-subtype="${key}" aria-pressed="${key === doc.subtype_id}">
          <i data-lucide="${item.icon}"></i><span>${item.label}</span></button>`).join("")}</div>`);
      popup.querySelectorAll("[data-subtype]").forEach(option => {
        option.onclick = () => {
          popup.close();
          // Elegir el que ya estaba lo quita.
          void savePart({ subtypeId: option.dataset.subtype === doc.subtype_id ? null : option.dataset.subtype });
        };
      });
    }

    function bindTags(host) {
      let composerOpen = false;
      const container = document.createElement("div");
      container.className = "doc-form-tag-editor";
      host.replaceChildren(container);
      host.classList.remove("hidden");
      const draw = () => shared.tags.renderEditor({
        container, tags: doc.tags || [], composerOpen, editable: true, displayMode: "title",
        addButtonLabel: "+ Etiqueta", placeholder: "Nueva etiqueta",
        onChange(values) {
          composerOpen = false;
          void savePart({ tags: shared.tags.dedupe(values) }).then(() => { if (!closed && container.isConnected) draw(); });
        },
        onComposerToggle(value) { composerOpen = value; draw(); },
      });
      draw();
    }

    function bindCover() {
      const file = body.querySelector("[data-image-file]");
      body.querySelector("[data-image-change]").onclick = () => { if (!busy) file.click(); };
      file.onchange = () => {
        const selected = file.files[0];
        file.value = "";
        if (!selected) return;
        try {
          service.validateImage(selected);
        } catch (error) {
          shared.modal.alert(error.message, { title: "Imagen principal" });
          return;
        }
        void savePart({ file: selected });
      };
      const clear = body.querySelector("[data-image-clear]");
      if (clear) clear.onclick = async () => {
        if (busy || !await shared.modal.confirm("¿Quitar la imagen de esta ficha?", { confirmLabel: "Quitar" })) return;
        void savePart({ removeImage: true });
      };
    }

    // El contenido se escribe en el mismo lugar donde se lee: el editor ocupa todo el alto del
    // texto (el único scroll es el de la página) y se abre en lo que se estaba leyendo.
    function editBody(text = doc.body_markdown || "", { keep = null } = {}) {
      const story = body.querySelector(".wd-story");
      const reading = body.getBoundingClientRect().top + 70;
      const anchor = keep == null ? readingAnchor(text, reading) : null;
      body.onscroll = null;
      editing = true;
      story.innerHTML = `<form class="wd-inline">
        <div class="wd-editor">
          <div class="wd-toolbar">
            <div class="wd-tools" role="group" aria-label="Formato Markdown"></div>
            <button type="button" class="btn btn--ghost" data-preview><i data-lucide="eye"></i>Vista previa</button>
          </div>
          <textarea name="content" rows="12" aria-label="Contenido" placeholder="Escribí acá…">${esc(text)}</textarea>
          <article class="doc-markdown" hidden></article>
          <div class="wd-editor-hint">Usá <kbd>[[</kbd> para mencionar otro documento · Pegá o arrastrá una imagen</div>
          <input type="file" data-picture-file accept="image/png,image/jpeg,image/gif,image/avif,image/webp" multiple hidden>
        </div>
        <div class="wd-inline-actions">
          <button type="button" class="btn btn--ghost" data-cancel>Cancelar</button>
          <button type="submit" class="btn btn--primary"><i data-lucide="check"></i>Guardar</button>
        </div>
      </form>`;
      const form = story.querySelector("form");
      const { content } = form.elements;
      // Para medir hay que soltar el alto un instante; la página no debe moverse por eso.
      const grow = () => {
        const at = body.scrollTop;
        content.style.height = "auto";
        content.style.height = content.scrollHeight + "px";
        body.scrollTop = at;
      };
      // Dónde cae, dentro del editor, el renglón que se estaba leyendo: se mide con el texto
      // cortado ahí, antes de enlazar las menciones.
      const start = anchor ? sourceOffset(text, anchor) : 0;
      let above = 0;
      if (start > 0) {
        const look = getComputedStyle(content);
        content.value = text.slice(0, start);
        content.style.height = "auto";
        above = content.scrollHeight - parseFloat(look.paddingBottom) - parseFloat(look.lineHeight);
        content.value = text;
      }
      grow();
      content.addEventListener("input", grow);
      mentions?.close();
      mentions = shared.worldMentions.attach(content, doc, doc.chronicle_id);
      bindEditor(form, mentions, pictures);
      // Imágenes en el texto: se suben al momento y quedan en Adjuntos aunque no se guarde.
      const addPictures = list => {
        const images = Array.from(list || []).filter(file => file.type.startsWith("image/"));
        if (!images.length) return;
        run(async () => {
          for (const file of images) {
            const added = await service.attach(doc, file);
            doc.files = [...(doc.files || []), added];
            insertPicture(content, added.name);
          }
          renderFiles();
        });
      };
      const picker = form.querySelector("[data-picture-file]");
      form.querySelector(".wd-tools").insertAdjacentHTML("beforeend", `<button type="button"
        class="btn-icon btn-icon--plain btn-icon--md" data-picture title="Insertar imagen" aria-label="Insertar imagen">
        <i data-lucide="image-plus"></i></button>`);
      form.querySelector("[data-picture]").onclick = () => picker.click();
      picker.onchange = () => { addPictures(picker.files); picker.value = ""; };
      content.addEventListener("paste", event => {
        const data = event.clipboardData;
        if (!data?.files.length || data.getData("text/plain")) return;
        event.preventDefault();
        addPictures(data.files);
      });
      content.addEventListener("dragover", event => {
        if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
      });
      content.addEventListener("drop", event => {
        if (!event.dataTransfer?.files.length) return;
        event.preventDefault();
        addPictures(event.dataTransfer.files);
      });
      content.addEventListener("input", markFiles);
      renderFiles();
      isDirty = () => mentions.markdown() !== (doc.body_markdown || "");
      // Al salir del editor, la lectura vuelve a donde estaba el cursor.
      const leaveAt = () => sourceAnchor(content.value, content.selectionStart);
      form.querySelector("[data-cancel]").onclick = async () => {
        if (busy) return;
        if (isDirty() && !await shared.modal.confirm("Hay cambios sin guardar. ¿Descartarlos?", { confirmLabel: "Descartar" })) return;
        if (closed) return;
        const at = leaveAt();
        read(getDraft());
        showAnchor(at);
      };
      form.onsubmit = event => {
        event.preventDefault();
        const written = mentions.markdown();
        const at = leaveAt();
        run(async () => {
          await service.save(doc, { title: doc.title, body: written, tags: null, subtypeId: doc.subtype_id || null });
          changed = true;
          editing = false;
          await refresh({ draft: getDraft() });
          if (!closed) showAnchor(at);
        });
      };
      icons(story);
      content.setSelectionRange(start, start);
      content.focus({ preventScroll: true });
      if (keep != null) body.scrollTop = keep;
      else if (start > 0) body.scrollTop += content.getBoundingClientRect().top + above - reading;
    }

    // Índice mínimo en el margen del texto: una rayita por título, más corta cuanto más
    // adentro está. Marca dónde va la lectura; al pasar el mouse muestra los títulos.
    function outline() {
      const story = body.querySelector(".wd-story");
      story?.querySelector(".wd-toc")?.remove();
      body.onscroll = null;
      if (!story) return;
      // Al dejar atrás el comienzo del texto, «Editar» se achica a un lápiz que acompaña la lectura.
      const pin = () => {
        if (!story.isConnected) return;
        story.classList.toggle("is-scrolled", story.getBoundingClientRect().top < body.getBoundingClientRect().top - 12);
      };
      body.onscroll = pin;
      pin();
      const heads = Array.from(story.querySelectorAll("article.doc-markdown :is(h1, h2, h3)"))
        .filter(head => head.textContent.trim());
      if (heads.length < 3) return;
      const top = Math.min(...heads.map(head => Number(head.tagName[1])));
      const nav = document.createElement("nav");
      nav.className = "wd-toc";
      nav.setAttribute("aria-label", "Índice");
      nav.innerHTML = `<ol>${heads.map((head, i) => `<li><a href="#" data-head="${i}"
        data-level="${Number(head.tagName[1]) - top + 1}"><span>${esc(head.textContent.trim())}</span></a></li>`).join("")}</ol>`;
      story.prepend(nav);
      const links = Array.from(nav.querySelectorAll("a"));
      nav.onclick = event => {
        const link = event.target.closest("a");
        if (!link) return;
        event.preventDefault();
        heads[link.dataset.head].scrollIntoView({ behavior: "smooth", block: "start" });
      };
      const mark = () => {
        if (!nav.isConnected) return;
        const line = body.getBoundingClientRect().top + 90;
        let current = 0;
        heads.forEach((head, i) => { if (head.getBoundingClientRect().top <= line) current = i; });
        links.forEach((link, i) => link.classList.toggle("is-current", i === current));
      };
      body.onscroll = () => { pin(); mark(); };
      mark();
    }

    // Para no perder el lugar al pasar de leer a escribir y volver: una posición se anota como
    // «sección N, a tal fracción de su largo», que vale igual en el texto mostrado y en el Markdown.
    const sectionHeads = () => Array.from(body.querySelectorAll(".wd-story article.doc-markdown > :is(h1, h2, h3)"));
    function sectionStarts(text) {
      const starts = [];
      let at = 0, fenced = false;
      for (const line of text.split("\n")) {
        if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
        else if (!fenced && /^#{1,3}\s+\S/.test(line)) starts.push(at);
        at += line.length + 1;
      }
      return starts;
    }
    const fraction = (value, start, end) => (end > start ? Math.min(1, Math.max(0, (value - start) / (end - start))) : 0);
    // Qué se está leyendo a la altura `line` de la pantalla.
    function readingAnchor(text, line) {
      const article = body.querySelector(".wd-story article.doc-markdown");
      if (!article) return null;
      const heads = sectionHeads();
      const tops = heads.length === sectionStarts(text).length ? heads.map(head => head.getBoundingClientRect().top) : [];
      const box = article.getBoundingClientRect();
      let index = -1;
      tops.forEach((top, i) => { if (top <= line) index = i; });
      return { index, ratio: fraction(line, index < 0 ? box.top : tops[index], tops[index + 1] ?? box.bottom) };
    }
    function sourceOffset(text, anchor) {
      const starts = sectionStarts(text);
      const usable = anchor.index < starts.length;
      const start = usable && anchor.index >= 0 ? starts[anchor.index] : 0;
      const end = usable ? starts[anchor.index + 1] ?? text.length : text.length;
      const rough = Math.round(start + anchor.ratio * (end - start));
      return rough <= 0 ? 0 : text.lastIndexOf("\n", rough - 1) + 1;
    }
    function sourceAnchor(text, offset) {
      const starts = sectionStarts(text);
      let index = -1;
      starts.forEach((start, i) => { if (start <= offset) index = i; });
      return { index, ratio: fraction(offset, index < 0 ? 0 : starts[index], starts[index + 1] ?? text.length) };
    }
    // Lleva la lectura al lugar anotado, a un tercio del alto de la pantalla.
    function showAnchor(anchor) {
      const article = body.querySelector(".wd-story article.doc-markdown");
      if (!article || !anchor) return;
      const heads = sectionHeads();
      const usable = heads.length === sectionStarts(doc.body_markdown || "").length && anchor.index < heads.length;
      const box = article.getBoundingClientRect();
      const start = usable && anchor.index >= 0 ? heads[anchor.index].getBoundingClientRect().top : box.top;
      const end = usable ? heads[anchor.index + 1]?.getBoundingClientRect().top ?? box.bottom : box.bottom;
      const frame = body.getBoundingClientRect();
      body.scrollTop += start + anchor.ratio * (end - start) - (frame.top + frame.height / 3);
    }

    function manageDocument() {
      const menu = body.querySelector(".wd-manage");
      const anchor = body.closest(".ds-shell").querySelector('[data-action-id="more"]');
      showPicker(menu, anchor, "Más acciones", `
        <button type="button" class="btn btn--ghost" data-action-id="archive">
          <i data-lucide="${doc.is_archived ? "archive-restore" : "archive"}"></i>
          ${doc.is_archived ? "Desarchivar" : "Archivar"}
        </button>
        <button type="button" class="btn btn--ghost" data-action-id="delete">
          <i data-lucide="trash-2"></i>Eliminar documento
        </button>`);
      menu.querySelector('[data-action-id="archive"]').onclick = () => {
        menu.close();
        run(async () => {
          if (!doc.is_archived && !await shared.modal.confirm("Al archivar, los demás pierden acceso hasta que lo restaures.", { confirmLabel: "Archivar" })) return;
          await service.manage(id, doc.is_archived ? "restore" : "archive");
          changed = true;
          await refresh({ draft: getDraft() });
        });
      };
      menu.querySelector('[data-action-id="delete"]').onclick = () => {
        menu.close();
        run(async () => {
          if (!await shared.modal.confirm("¿Eliminar el documento y todos sus comentarios? Esta acción es permanente.", { confirmLabel: "Eliminar" })) return;
          await service.remove(doc);
          changed = true;
          if (!closed) api.close();
        });
      };
    }

    function bindImage(form) {
      const file = form.elements.file;
      const upload = form.querySelector(".wd-upload");
      const thumb = upload.querySelector(".wd-thumb");
      shared.imageLightbox.bind(thumb);
      const clear = upload.querySelector("[data-clear]");
      const imageButton = upload.querySelector("[data-image]");
      let removeImage = false;
      let imageFile;
      function showImage() {
        const hasImage = Boolean(imageFile || (!removeImage && doc?.image_url));
        clear.hidden = !hasImage;
        imageButton.innerHTML = hasImage ? '<i data-lucide="replace"></i>Cambiar imagen'
          : '<i data-lucide="image-plus"></i>Agregar imagen<small>Hasta 10 MB</small>';
        icons(imageButton);
      }
      function selectImage(selected) {
        if (!selected) return;
        try {
          service.validateImage(selected);
        } catch (error) {
          shared.modal.alert(error.message, { title: "Imagen principal" });
          return;
        }
        releasePreview();
        imageFile = selected;
        localImage = URL.createObjectURL(selected);
        thumb.src = localImage;
        thumb.hidden = removeImage = false;
        showImage();
      }
      imageButton.onclick = () => file.click();
      file.onchange = () => {
        selectImage(file.files[0]);
        file.value = "";
      };
      upload.ondragover = event => {
        event.preventDefault();
        upload.classList.add("is-dragging");
      };
      upload.ondragleave = event => {
        if (!upload.contains(event.relatedTarget)) upload.classList.remove("is-dragging");
      };
      upload.ondrop = event => {
        event.preventDefault();
        upload.classList.remove("is-dragging");
        selectImage(event.dataTransfer.files[0]);
      };
      clear.onclick = () => {
        releasePreview();
        imageFile = null;
        thumb.removeAttribute("src");
        thumb.hidden = removeImage = true;
        showImage();
      };
      showImage();
      return () => ({ file: imageFile, removeImage });
    }

    // Crear una ficha: el único momento en que nombre, tipo, imagen y contenido se cargan juntos.
    function create() {
      editing = true;
      setMeta("");
      sizeObserver.disconnect();
      const canChoose = initialKind !== "note";
      const choices = kinds.filter(k => k.key !== "note" && (k.key !== "knowledge" || canCreateKnowledge));
      // El filtro activo puede ser Conocimientos aunque el jugador solo pueda leerlos.
      const type = canChoose ? choices.find(k => k.key === initialKind) || choices[0] : kind(initialKind);
      const tags = { values: [], composerOpen: false };
      api.setActions([]);
      api.setTags([]);
      const saveLabel = canChoose ? "Crear documento" : "Crear nota";
      api.setTitle(canChoose ? "Nuevo documento" : "Nueva nota", canChoose ? "file-plus-2" : type.icon);
      api.setSubtitle("Solo vos hasta que agregues participantes");
      api.setFooterActions([
        { id: "cancel", label: "Cancelar", onClick: () => { void back(); } },
        { id: "save", label: saveLabel, icon: "check", variant: "primary", onClick: () => form.requestSubmit() },
      ]);
      body.innerHTML = `<form class="doc-form-wrap wd-form">
        ${canChoose ? `<div class="wd-kinds" role="radiogroup" aria-label="Tipo de documento">
          ${choices.map(k => `<label class="btn btn--ghost">
            <input type="radio" name="kind" value="${k.key}" ${type.key === k.key ? "checked" : ""}>
            <i data-lucide="${k.icon}" aria-hidden="true"></i>${k.label}
          </label>`).join("")}
        </div>` : ""}
        <div class="wd-name-field">
          <label class="doc-form-group"><span class="doc-form-label">Nombre</span>
            <input class="doc-form-input" name="title" required maxlength="160">
          </label>
          ${type.key === "note" ? '<div class="doc-form-tag-editor"></div>' : ""}
        </div>
        <div class="wd-properties">
          <div class="doc-form-group wd-image-field">
            <div class="doc-form-label">Imagen principal</div>
            <div class="wd-upload">
              <input type="file" name="file" accept="image/png,image/jpeg,image/gif,image/avif,image/webp" hidden>
              <img class="wd-thumb" alt="Imagen principal" hidden>
              <button type="button" class="btn btn--ghost" data-image></button>
              <button type="button" class="btn-icon btn-icon--plain btn-icon--md" data-clear title="Quitar imagen" aria-label="Quitar imagen">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
          <div class="doc-form-group">
            <div class="doc-form-label">Subtipo <span>Opcional</span></div>
            <input type="hidden" name="subtype">
            <div class="wd-subtypes" role="group" aria-label="Subtipo"></div>
          </div>
        </div>
        <div class="wd-writing doc-form-group--grow">
          <label class="doc-form-label" for="wd-content-input">Contenido <span>Markdown</span></label>
          <div class="wd-editor">
            <div class="wd-toolbar">
              <div class="wd-tools" role="group" aria-label="Formato Markdown"></div>
              <button type="button" class="btn btn--ghost" data-preview><i data-lucide="eye"></i>Vista previa</button>
            </div>
            <textarea id="wd-content-input" name="content" rows="6" placeholder="Escribí acá…"></textarea>
            <article class="doc-markdown" hidden></article>
            <div class="wd-editor-hint">Usá <kbd>[[</kbd> para mencionar otro documento</div>
          </div>
        </div>
      </form>`;
      const form = body.querySelector("form");
      const { title, content, subtype } = form.elements;
      bindClassification(form, type);
      mentions = shared.worldMentions.attach(content, null, chronicleId);
      bindEditor(form, mentions);
      const imageValues = bindImage(form);
      const container = form.querySelector(".doc-form-tag-editor");
      function renderTags() {
        if (!container) return;
        shared.tags.renderEditor({
          container, tags: tags.values, composerOpen: tags.composerOpen, editable: true, displayMode: "title",
          addButtonLabel: "+ Etiqueta", placeholder: "Nueva etiqueta",
          onChange(values) { tags.values = shared.tags.dedupe(values); tags.composerOpen = false; renderTags(); },
          onComposerToggle(value) { tags.composerOpen = value; renderTags(); },
        });
      }
      renderTags();
      const snapshot = () => JSON.stringify([
        title.value, mentions.markdown(), subtype.value, tags.values, form.elements.kind?.value || "",
        Boolean(imageValues().file), imageValues().removeImage,
      ]);
      const initial = snapshot();
      isDirty = () => snapshot() !== initial;
      form.onsubmit = event => {
        event.preventDefault();
        if (!title.value.trim()) { title.focus(); return; }
        run(async () => {
          api.updateFooterAction("save", { label: "Guardando…", disabled: true });
          try {
            const values = {
              title: title.value.trim(), body: mentions.markdown(), ...imageValues(),
              tags: container ? tags.values : null, subtypeId: subtype.value || null,
            };
            id = await service.create(chronicleId, form.elements.kind?.value || type.key,
              values.title, values.body, tags.values, values.subtypeId);
            changed = true;
            // La entrada «nueva» del historial pasa a ser la de la ficha creada.
            if (routeOf(global.location.hash)) global.history.replaceState(global.history.state, "", urlOf(id));
            if (values.file) await service.save(await service.get(id), values);
            await refresh();
          } finally {
            if (!closed) api.updateFooterAction("save", { label: saveLabel, disabled: false });
          }
        });
      };
      icons(body);
      body.scrollTop = 0;
      if (!global.matchMedia("(pointer: coarse)").matches) title.focus({ preventScroll: true });
    }
    if (id) run(() => refresh());
    else create();
    return api;
  }
  shared.worldScreen = { open, handleRoute, ownsHash, kinds, kind, kindLabel, subtypeOf, documentIcon, showPicker };
})(window);
