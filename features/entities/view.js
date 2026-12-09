(function initEntitiesView(global) {
  const ns = (global.ABNEntities = global.ABNEntities || {});

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Pliega acentos y mayúsculas, como ent_fold en la base.
  function fold(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
  }

  function markdown(raw) {
    if (typeof global.renderMarkdown === "function") return global.renderMarkdown(raw || "");
    return esc(raw || "").replace(/\n/g, "<br>");
  }

  function icons() {
    if (global.lucide?.createIcons) global.lucide.createIcons();
  }

  function kindIcon(kindKey, extraClass = "") {
    const k = ns.service.kind(kindKey);
    return `<i data-lucide="${esc(k.icon)}" class="${esc(extraClass)}"></i>`;
  }

  function entityCard(entity) {
    const k = ns.service.kind(entity.kind);
    const image = entity.image_url
      ? `<img class="ent-card-img" src="${esc(entity.image_url)}" alt="" loading="lazy">`
      : `<div class="ent-card-img ent-card-img--empty">${kindIcon(entity.kind)}</div>`;
    const archived = entity.archived_at ? `<span class="ent-chip ent-chip--muted">Archivada</span>` : "";
    const known = entity.is_public ? `<span class="ent-chip">Todos la conocen</span>` : "";
    const summary = entity.summary ? `<p class="ent-card-summary">${esc(entity.summary)}</p>` : "";
    return `
      <a class="ent-card${entity.archived_at ? " ent-card--archived" : ""}" href="#entity?id=${encodeURIComponent(entity.id)}">
        ${image}
        <div class="ent-card-body">
          <span class="ent-card-kind">${kindIcon(entity.kind, "ent-card-kind-icon")}${esc(k.label)}</span>
          <h3 class="ent-card-name">${esc(entity.name)}</h3>
          ${summary}
          <div class="ent-card-chips">${known}${archived}</div>
        </div>
      </a>`;
  }

  ns.view = { esc, fold, markdown, icons, kindIcon, entityCard };
})(window);
