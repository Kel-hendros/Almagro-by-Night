// Las menciones se resuelven sobre el texto ya saneado. Solo un clic explícito crea una relación.
(function initWorldLinks(global) {
  const shared = global.ABNShared;
  const { kinds, kind, showPicker } = shared.worldScreen;
  const esc = global.escapeHtml;
  const normalize = value => value.trim().normalize("NFC").toLocaleLowerCase("es");
  const searchKey = value => normalize(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const url = id => "#entity?id=" + encodeURIComponent(id);
  const icons = node => global.lucide?.createIcons({ nodes: [node] });
  const storedMention = /\[\[doc:([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\|([^\]\n]+)\]\]/gi;

  function displayTitles(markdown, titles = new Map()) {
    return markdown.replace(storedMention, (_, id, fallback) => titles.get(id) || fallback);
  }

  function renderText(host, body, options, navigate, { plain = false } = {}) {
    const mentioned = new Set();
    const putText = text => {
      if (plain) host.textContent = text;
      else {
        host.innerHTML = global.renderMarkdown(text);
        host.querySelectorAll("img").forEach(shared.imageLightbox.bind);
      }
    };
    if (!body) {
      host.innerHTML = '<span class="wd-muted">Sin contenido todavía.</span>';
      return mentioned;
    }
    if (!body.includes("[[")) {
      putText(body);
      return mentioned;
    }
    const byTitle = new Map();
    const byId = new Map(options.map(item => [item.id, item]));
    for (const item of options) {
      const key = normalize(item.title);
      byTitle.set(key, byTitle.has(key) ? null : item);
    }

    // El renderizador compartido interpreta [[...]] por su cuenta. Reservar cada
    // mención antes de procesar Markdown y reconstruirla en nodos de texto seguros.
    const refs = [];
    let marker = "\uE000";
    while (body.includes(marker)) marker += "\uE000";
    const source = body.replace(/\[\[([^|\]\n]+)(?:\|([^\]\n]+))?\]\]/g, (raw, name, alias, offset) => {
      if (body[offset - 1] === "!" && !name.startsWith("doc:")) return raw;
      const id = /^doc:([\da-f-]{36})$/i.exec(name)?.[1].toLowerCase();
      const target = id ? byId.get(id) : byTitle.get(normalize(name));
      const label = id ? target?.title || alias || "Documento" : (alias || name).trim();
      const literal = id ? "[[" + label + "]]" : raw;
      refs.push({ target, label, literal });
      return marker + (refs.length - 1) + "\uE001";
    });
    putText(source);
    if (!refs.length) return mentioned;

    const pattern = new RegExp(marker + "(\\d+)\uE001", "g");
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      if (walker.currentNode.data.includes(marker)) nodes.push(walker.currentNode);
    }
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      const literalContext = node.parentElement.closest("a, pre, code, textarea, button");
      let offset = 0;
      for (const match of node.data.matchAll(pattern)) {
        const ref = refs[Number(match[1])];
        if (!ref) continue;
        const { target, label, literal } = ref;
        fragment.append(node.data.slice(offset, match.index));
        if (literalContext) {
          fragment.append(literal);
        } else if (target && navigate) {
          const link = document.createElement("a");
          link.href = url(target.id);
          link.className = "doc-wikilink";
          link.textContent = label;
          link.onclick = event => navigate(event, target.id);
          fragment.append(link);
          mentioned.add(target.id);
        } else {
          fragment.append(label);
        }
        offset = match.index + match[0].length;
      }
      if (offset) {
        fragment.append(node.data.slice(offset));
        node.replaceWith(fragment);
      }
    }
    return mentioned;
  }

  function picker(host, anchor, options, change) {
    const popup = host.querySelector("dialog");
    const choices = options.filter(item => !item.linked);
    const types = kinds.filter(type => choices.some(item => item.kind === type.key));
    showPicker(popup, anchor, "Relacionar documento", `
      <input type="search" class="app-input" autocomplete="off" placeholder="Buscar por nombre…" aria-label="Buscar documento">
      <div class="wd-link-types">
        <button type="button" class="btn btn--ghost" data-filter="" aria-pressed="true">Todos</button>
        ${types.map(t => `<button type="button" class="btn-icon btn-icon--md" data-filter="${t.key}" title="${t.plural}"
          aria-label="${t.plural}" aria-pressed="false"><i data-lucide="${t.icon}"></i></button>`).join("")}
      </div>
      <div class="wd-results"></div>`);
    const search = popup.querySelector("input");
    const results = popup.querySelector(".wd-results");
    const buttons = popup.querySelectorAll("[data-filter]");
    let filter = "";
    function update() {
      const query = searchKey(search.value);
      const matches = choices.filter(item => (!filter || item.kind === filter) && searchKey(item.title).includes(query));
      results.innerHTML = matches.map(item => `<button type="button" class="btn btn--ghost" data-link="${item.id}">
        <i data-lucide="${kind(item.kind).icon}"></i><span>${esc(item.title)}<small>${kind(item.kind).label}</small></span>
        <i data-lucide="plus"></i></button>`).join("") ||
        `<p class="wd-muted">${choices.length ? "Sin resultados." : "No hay otros documentos disponibles."}</p>`;
      results.scrollTop = 0;
      icons(results);
    }
    buttons.forEach(button => {
      button.onclick = () => {
        filter = button.dataset.filter;
        buttons.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
        update();
      };
    });
    search.oninput = update;
    results.onclick = event => {
      const button = event.target.closest("[data-link]");
      if (!button) return;
      popup.close();
      change(button.dataset.link, true);
    };
    update();
  }

  function render(host, doc, mentioned, navigate, change) {
    const editable = !doc.is_archived && ["editor", "author"].includes(doc.permission);
    const options = doc.link_options || [];
    const linked = options.filter(item => item.linked);
    const suggestions = editable ? options.filter(item => !item.linked && mentioned.has(item.id)) : [];
    host.hidden = !doc.link_options || (!editable && !linked.length);
    if (host.hidden) return;
    const icon = item => shared.worldScreen.documentIcon(item);
    // Agrupados por tipo, en el orden de siempre (PNJs, Lugares, Objetos…).
    const groups = kinds.map(type => ({ type, items: linked.filter(item => item.kind === type.key) }))
      .filter(group => group.items.length);
    host.innerHTML = `<div class="wd-related-heading">
        <h3 class="wd-heading">Relacionados <span class="wd-muted">${linked.length}</span></h3>
        ${editable ? `<button class="btn btn--ghost" type="button" data-add-link aria-haspopup="dialog"
            aria-label="Relacionar documento"><i data-lucide="plus"></i>Relacionar</button>` : ""}
      </div>
      <div class="wd-links">
        ${groups.map(({ type, items }) => `<section class="wd-link-group" aria-label="${type.plural}">
          <h4 class="wd-link-kind"><i data-lucide="${type.icon}" aria-hidden="true"></i>${type.plural}</h4>
          <div class="wd-link-grid">${items.map(item => `<div class="wd-linked">
            <a href="${url(item.id)}" data-go="${item.id}"><i data-lucide="${icon(item)}"></i><span>${esc(item.title)}</span></a>
            ${item.removable ? `<button type="button" class="btn-icon btn-icon--plain"
              aria-label="Desvincular ${esc(item.title)}" title="Desvincular" data-unlink="${item.id}"><i data-lucide="unlink"></i></button>` : ""}
          </div>`).join("")}</div>
        </section>`).join("")}
        ${suggestions.length ? `<p class="wd-mentioned"><span>Mencionados en el texto:</span>
          ${suggestions.map(item => `<button class="wd-suggestion" type="button"
            data-suggest="${item.id}" aria-label="Relacionar ${esc(item.title)}" title="Relacionar ${esc(item.title)}">
            <i data-lucide="${icon(item)}"></i><span>${esc(item.title)}</span><i data-lucide="plus"></i></button>`).join("")}</p>` : ""}
      </div>
      <dialog class="app-popover wd-picker wd-link-picker" aria-label="Relacionar documento"></dialog>`;
    host.querySelectorAll("[data-go]").forEach(link => link.onclick = event => navigate(event, link.dataset.go));
    host.querySelectorAll("[data-suggest]").forEach(btn => btn.onclick = () => change(btn.dataset.suggest, true));
    host.querySelectorAll("[data-unlink]").forEach(btn => btn.onclick = () => change(btn.dataset.unlink, false));
    host.querySelector("[data-add-link]")?.addEventListener("click", event => picker(host, event.currentTarget, options, change));
    icons(host);
  }

  shared.worldLinks = { renderText, render, storedMention, displayTitles, searchKey };
})(window);
