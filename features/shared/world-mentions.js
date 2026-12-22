// Autocompletado para el textarea Markdown de Mundo y Diario.
(function initWorldMentions(global) {
  const shared = global.ABNShared;
  let menuId = 0;
  const { searchKey, storedMention } = shared.worldLinks;
  const esc = global.escapeHtml;
  const titleText = name => name.replace(/[\r\n]+/g, " ").replaceAll("]", "］");

  // El textarea muestra [[Nombre]]. Al guardar, cada ocurrencia elegida recupera
  // su propio ID, incluso cuando dos fichas tienen exactamente el mismo título.
  function bindings(input, options) {
    const titles = new Map(options.map(item => [item.id, item.title]));
    let spans = [];
    let delta = 0;
    input.value = input.value.replace(storedMention, (raw, id, fallback, index) => {
      const title = titleText(titles.get(id) || fallback);
      const start = index + delta;
      const value = "[[" + title + "]]";
      spans.push({ start, end: start + value.length, id, title });
      delta += value.length - raw.length;
      return value;
    });
    let previous = input.value;

    // Mover los rangos posteriores a la edición. Al reescribir una mención se
    // descarta solo ese vínculo para no apuntar al destino anterior por error.
    function sync() {
      const value = input.value;
      if (previous === value) return;
      const shift = value.length - previous.length;
      let from = 0;
      let end = previous.length;
      const caret = input.selectionStart;
      while (from < Math.min(caret, caret - shift) && previous[from] === value[from]) from++;
      while (end > from && end + shift > caret && previous[end - 1] === value[end + shift - 1]) end--;
      spans = spans.filter(span => {
        if (span.end <= from) return true;
        if (span.start < end) return false;
        span.start += shift;
        span.end += shift;
        return true;
      });
      previous = value;
    }

    function insert(start, end, item) {
      const title = titleText(item.title);
      const text = "[[" + title + "]]";
      input.setRangeText(text, start, end, "end");
      sync();
      spans.push({ start, end: start + text.length, id: item.id, title });
      spans.sort((a, b) => a.start - b.start);
    }

    function markdown() {
      sync();
      let cursor = 0;
      const parts = [];
      for (const span of spans) {
        parts.push(input.value.slice(cursor, span.start), "[[doc:" + span.id + "|" + span.title + "]]");
        cursor = span.end;
      }
      return parts.join("") + input.value.slice(cursor);
    }
    return { sync, insert, markdown };
  }

  // Medir el cursor con la misma tipografía, ancho y saltos de línea del textarea.
  function position(input, menu) {
    const style = getComputedStyle(input);
    const mirror = document.createElement("div");
    mirror.style.cssText = "position:fixed;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;top:0;left:0;box-sizing:border-box;";
    for (const prop of ["font", "fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight", "tabSize", "padding", "wordSpacing"]) {
      mirror.style[prop] = style[prop];
    }
    mirror.style.width = input.clientWidth + "px";
    const mark = document.createElement("span");
    mark.textContent = input.value.slice(input.selectionStart) || "\u200b";
    mirror.append(input.value.slice(0, input.selectionStart), mark);
    document.body.append(mirror);
    const rect = input.getBoundingClientRect();
    const x = rect.left + input.clientLeft + mark.offsetLeft - input.scrollLeft;
    const y = rect.top + input.clientTop + mark.offsetTop - input.scrollTop;
    mirror.remove();
    const viewport = global.visualViewport;
    const top = (viewport?.offsetTop || 0) + 8;
    const bottom = top + (viewport?.height || innerHeight) - 16;
    // En comentarios, line-height puede ser "normal" y no un valor en píxeles.
    const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
    const below = y + lineHeight + 6;
    const above = y - 8;
    const upward = bottom - below < 165 && above - top > bottom - below;
    const room = upward ? above - top : bottom - below;
    menu.style.maxHeight = Math.max(60, Math.min(250, room)) + "px";
    menu.style.setProperty("--popover-left", Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + "px");
    menu.style.setProperty("--popover-top", Math.max(top, upward ? above - menu.offsetHeight : below) + "px");
  }

  function queryAt(input) {
    if (input.selectionStart !== input.selectionEnd) return null;
    const before = input.value.slice(0, input.selectionStart);
    const match = /\[\[([^\[\]\n|]*)$/.exec(before);
    if (!match || /[!\\]/.test(before[match.index - 1] || "")) return null;
    if ((before.match(/^\s*(?:`{3,}|~{3,})/gm) || []).length % 2) return null;
    const line = before.slice(before.lastIndexOf("\n") + 1);
    if ((line.match(/`+/g) || []).length % 2) return null;
    const rest = input.value.slice(input.selectionStart);
    const suffix = /^[^\[\]\n|]*\]\]/.exec(rest);
    return { start: match.index, end: input.selectionStart + (suffix?.[0].length || 0), text: match[1] };
  }

  // `load` reemplaza la lista de documentos que se ofrecen (por ejemplo, sin notas).
  function attach(input, doc, chronicleId, load) {
    let options = doc?.link_options;
    const refs = bindings(input, options || []);
    const menu = document.createElement("div");
    menu.className = "app-popover wd-mentions";
    menu.setAttribute("popover", "manual");
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", "Mencionar documento");
    menu.id = "wd-mention-list-" + (++menuId);
    menu.hidden = true;
    (input.form || input.parentNode).append(menu);
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", menu.id);
    let matches = [], selected = 0, loading = false, tracking;
    const place = () => position(input, menu);
    function close() {
      tracking?.abort();
      tracking = null;
      if (!menu.hidden && menu.isConnected) menu.hidePopover?.();
      menu.hidden = true;
      input.removeAttribute("aria-activedescendant");
    }

    function highlight(index) {
      menu.children[selected]?.setAttribute("aria-selected", "false");
      selected = index;
      const row = menu.children[index];
      row.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", row.id);
      if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop;
      if (row.offsetTop + row.offsetHeight > menu.scrollTop + menu.clientHeight) {
        menu.scrollTop = row.offsetTop + row.offsetHeight - menu.clientHeight;
      }
    }

    function choose(index) {
      const query = queryAt(input);
      if (!query || !matches[index]) return close();
      close();
      input.focus({ preventScroll: true });
      refs.insert(query.start, query.end, matches[index]);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function update(failed = false) {
      const query = queryAt(input);
      if (!query || document.activeElement !== input || input.hidden || !input.isConnected) return close();
      if (!options && !loading && !failed) {
        loading = true;
        (load ? load() : shared.worldService.mentionOptions(chronicleId)).then(rows => {
          options = rows;
          loading = false;
          if (!menu.hidden) update();
        }).catch(() => {
          loading = false;
          if (!menu.hidden) update(true);
        });
      }
      const key = searchKey(query.text);
      matches = (options || []).filter(item => searchKey(item.title).includes(key))
        .sort((a, b) => Number(searchKey(b.title).startsWith(key)) - Number(searchKey(a.title).startsWith(key)));
      const msg = failed ? "No se pudieron cargar los documentos." : loading ? "Buscando…" : "Sin coincidencias";
      menu.innerHTML = matches.map((item, index) => {
        const type = shared.worldScreen.kind(item.kind);
        return `<div role="option" aria-selected="false" id="${menu.id}-${index}" data-index="${index}">
          <i data-lucide="${type.icon}"></i><span>${esc(item.title)}</span><small>${esc(type.label)}</small></div>`;
      }).join("") || `<span class="wd-muted">${msg}</span>`;
      global.lucide?.createIcons({ nodes: [menu] });
      if (menu.hidden) {
        menu.hidden = false;
        menu.showPopover?.();
        tracking = new AbortController();
        const opts = { signal: tracking.signal, passive: true };
        global.addEventListener("resize", place, opts);
        global.visualViewport?.addEventListener("resize", place, opts);
        input.closest(".ds-body")?.addEventListener("scroll", place, opts);
        input.addEventListener("scroll", place, opts);
      }
      place();
      menu.scrollTop = 0;
      if (matches.length) highlight(0);
      else input.removeAttribute("aria-activedescendant");
    }

    menu.onmousedown = event => event.preventDefault();
    menu.onclick = event => {
      const row = event.target.closest("[data-index]");
      if (row) choose(Number(row.dataset.index));
    };
    input.addEventListener("input", event => {
      refs.sync();
      if (!event.isComposing) update();
    });
    input.addEventListener("compositionend", () => update());
    input.addEventListener("blur", close);
    input.addEventListener("click", () => { if (!menu.hidden) update(); });
    input.addEventListener("keydown", event => {
      if (menu.hidden || event.isComposing) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
      } else if (matches.length && ["ArrowDown", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        highlight((selected + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
      } else if (matches.length && (event.key === "Enter" || (event.key === "Tab" && !event.shiftKey))) {
        event.preventDefault();
        choose(selected);
      } else if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) close();
    });
    return { close, markdown: refs.markdown, options: () => options || [] };
  }
  shared.worldMentions = { attach };
})(window);
