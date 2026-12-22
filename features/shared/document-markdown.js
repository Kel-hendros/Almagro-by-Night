// Extensiones de lectura sobre el DOM ya saneado por renderMarkdown.
(function initDocumentMarkdown(global) {
  const shared = (global.ABNShared = global.ABNShared || {});
  const callouts = new Map();
  for (const [names, icon, tone] of [
    ["note", "Pencil", "info"],
    ["abstract summary tldr", "ClipboardList", "tip"],
    ["info", "Info", "info"],
    ["todo", "CheckCircle2", "info"],
    ["tip hint important", "Flame", "tip"],
    ["success check done", "Check", "success"],
    ["question help faq", "HelpCircle", "question"],
    ["warning caution attention", "AlertTriangle", "warning"],
    ["failure fail missing", "X", "danger"],
    ["danger error", "Zap", "danger"],
    ["bug", "Bug", "danger"],
    ["example", "List", "example"],
    ["quote cite", "Quote", "quote"],
  ]) {
    for (const name of names.split(" ")) callouts.set(name, { icon, tone });
  }

  function formatCallout(quote) {
    const paragraph = quote.firstElementChild;
    const start = paragraph?.firstChild;
    if (paragraph?.localName !== "p" || start?.nodeType !== Node.TEXT_NODE) return;
    const match = /^\[!([\w-]+)\]([+-]?)[ \t]*/.exec(start.data);
    if (!match) return;

    const type = match[1].toLowerCase();
    const fold = match[2];
    const { icon, tone } = callouts.get(type) || callouts.get("note");
    const box = document.createElement(fold ? "details" : "div");
    box.className = "doc-callout doc-callout--" + tone;
    box.dataset.callout = type;
    if (fold === "+") box.open = true;

    const heading = document.createElement(fold ? "summary" : "div");
    heading.className = "doc-callout-title";
    const glyph = global.lucide?.icons?.[icon];
    if (glyph && global.lucide.createElement) {
      const svg = global.lucide.createElement(glyph);
      svg.setAttribute("aria-hidden", "true");
      heading.append(svg);
    }

    // Con breaks: true, marked separa el título del cuerpo con un <br>.
    // Mover los nodos conserva énfasis y menciones sin reinterpretar HTML.
    start.deleteData(0, match[0].length);
    const label = document.createElement("span");
    while (paragraph.firstChild && paragraph.firstChild.localName !== "br") {
      label.append(paragraph.firstChild);
    }
    paragraph.firstChild?.remove();
    if (!paragraph.hasChildNodes()) paragraph.remove();
    if (!label.textContent.trim() && !label.children.length) {
      label.textContent = type.charAt(0).toUpperCase() + type.slice(1);
    }
    heading.append(label);
    box.append(heading, ...quote.childNodes);
    quote.replaceWith(box);
  }

  shared.formatMarkdownBlocks = function formatMarkdownBlocks(fragment) {
    fragment.querySelectorAll("blockquote").forEach(formatCallout);
    fragment.querySelectorAll("table").forEach(table => {
      const wrap = document.createElement("div");
      wrap.className = "doc-table-scroll";
      table.replaceWith(wrap);
      wrap.append(table);
    });
  };
})(window);
