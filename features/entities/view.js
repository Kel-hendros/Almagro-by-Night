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

  const dateFormat = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

  function participants(row) {
    const people = row.participants || [];
    if (row.everyone || (!people.length && row.is_public)) return "Toda la crónica";
    if (!people.length) return "—";
    const faces = people.slice(0, 5).map(person => {
      return global.ABNCharacterChip.buildChipMarkup({
        name: person.name, avatar_url: person.avatar,
      }, { readonly: true, dataAttrs: { role: "img", "aria-label": person.name } });
    });
    if (people.length > 5) {
      const rest = esc(people.slice(5).map(person => person.name).join(", "));
      faces.push(`<span class="ent-more" aria-label="${rest}" title="${rest}">+${people.length - 5}</span>`);
    }
    return `<span class="ent-faces">${faces.join("")}</span>`;
  }

  function groupCell(item, size, level) {
    const span = size > 1 ? ` rowspan="${size}"` : "";
    const icon = item.icon ? `<i data-lucide="${esc(item.icon)}" aria-hidden="true"></i>` : "";
    return `<th class="ent-${level}"${span}><span>${icon}${esc(item.label)}</span></th>`;
  }

  function entityList(rows, filter) {
    const { subtypeOf } = global.ABNShared.worldScreen;
    const showKind = filter === "all" || filter === "archived";
    const sections = [];
    for (const kind of ns.service.KINDS) {
      const items = rows.filter(row => row.kind === kind.key);
      if (!items.length) continue;
      const groups = new Map();
      for (const item of items) {
        const key = item.subtype_id || "";
        if (!groups.has(key)) groups.set(key, { subtype: subtypeOf(item), rows: [] });
        groups.get(key).rows.push(item);
      }
      const sorted = [...groups.values()].sort((a, b) =>
        Number(!a.subtype) - Number(!b.subtype) || collator.compare(a.subtype?.label || "", b.subtype?.label || ""));
      const lines = [];
      for (const group of sorted) {
        const subtype = group.subtype || { label: "Sin subtipo" };
        const heading = showKind ? kind.label + " › " + subtype.label : subtype.label;
        group.rows.sort((a, b) => collator.compare(a.name, b.name) || a.id.localeCompare(b.id));
        for (const [index, row] of group.rows.entries()) {
          const first = index === 0;
          const date = row.created_at ? new Date(row.created_at) : null;
          const created = date && Number.isFinite(date.getTime())
            ? `<time datetime="${date.toISOString()}">${dateFormat.format(date)}</time>` : "—";
          lines.push(`<tr data-world-id="${esc(row.id)}"${first ? ` data-group="${esc(heading)}"` : ""}>
            <td class="ent-created">${created}</td>
            ${showKind && !lines.length ? groupCell(kind, items.length, "type") : ""}
            ${first ? groupCell(subtype, group.rows.length, "subtype") : ""}
            <td class="ent-name"><a href="#entity?id=${encodeURIComponent(row.id)}">${esc(row.name)}</a></td>
            <td class="ent-participants">${participants(row)}</td>
          </tr>`);
        }
      }
      sections.push(`<tbody>${lines.join("")}</tbody>`);
    }
    return `<table class="ent-list" aria-label="Documentos de Mundo">
      <thead><tr>
        <th scope="col" class="ent-created">Fecha de creación</th>
        ${showKind ? '<th scope="col" class="ent-type">Tipo</th>' : ""}
        <th scope="col" class="ent-subtype">Subtipo</th>
        <th scope="col" class="ent-name">Nombre</th>
        <th scope="col" class="ent-participants" title="Jugadores que conocen el documento">Conocido por</th>
      </tr></thead>
      ${sections.join("")}
    </table>`;
  }

  ns.view = { esc, fold, markdown, icons, kindIcon, entityList };
})(window);
