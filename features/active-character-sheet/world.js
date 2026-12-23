// La hoja vive en un iframe del mismo origen. El visor y los permisos son
// los del anfitrión, para conservar la hoja mientras se navega entre fichas.
(function initSheetWorld(global) {
  const ns = global.ABNActiveCharacterSheet;
  const { worldService, worldScreen, worldLinks, tags } = global.ABNShared;
  const esc = global.escapeHtml;

  async function mount(frame, sheetId) {
    const inner = frame.contentDocument;
    const tab = inner?.querySelector('[data-panel="panel-revelaciones"]');
    const panel = inner?.querySelector("#panel-mundo");
    if (!tab || !panel || !sheetId) return;
    const host = panel.querySelector("[data-sheet-world]");
    const search = panel.querySelector("input");
    const attached = () => frame.isConnected && frame.contentDocument === inner;
    let data, version = 0;

    function render() {
      const query = worldLinks.searchKey(search.value);
      const groups = new Map();
      const carried = [];
      const results = [];
      for (const doc of data.documents) {
        if (doc.carried) carried.push(doc);
        if (query && worldLinks.searchKey(doc.title + " " + worldScreen.kindLabel(doc)).includes(query)) results.push(doc);
        for (const category of doc.categories) {
          const key = tags.createTagKey(category);
          if (!groups.has(key)) groups.set(key, { title: category, rows: [] });
          groups.get(key).rows.push(doc);
        }
      }
      function section(title, rows, icon) {
        if (!rows.length) return "";
        return `<div class="sheet-world-section">
          <h3><i data-lucide="${icon}"></i>${esc(title)}</h3>
          ${rows.map(doc => {
            return `<button type="button" class="note-card" data-world="${doc.id}">
              <i data-lucide="${worldScreen.documentIcon(doc)}" aria-hidden="true"></i><span>${esc(doc.title)}</span><small>${esc(worldScreen.kindLabel(doc))}</small>
            </button>`;
          }).join("")}
        </div>`;
      }
      const favorites = [...groups.values()].sort((a,b) => a.title.localeCompare(b.title,"es"));
      host.innerHTML = query
        ? section("Resultados", results, "search") || '<p class="muted">Sin coincidencias.</p>'
        : section("Lleva consigo", carried, "backpack") +
          favorites.map(group => section(group.title, group.rows, "star")).join("") ||
          '<p class="muted">Buscá una ficha y tocá la estrella para guardarla en una categoría. Acá también aparece lo que lleva tu personaje.</p>';
      frame.contentWindow.lucide?.createIcons({ nodes: [host] });
    }

    async function refresh() {
      const request = ++version;
      const next = await worldService.sheet(sheetId);
      if (!attached() || request !== version) return;
      data = next;
      if (data) render();
      else host.innerHTML = '<p class="muted">Esta hoja ya no está disponible.</p>';
    }
    function reload() {
      refresh().catch(() => { host.innerHTML = '<p class="muted">No se pudieron actualizar los documentos. Volvé a abrir Mundo.</p>'; });
    }
    function open(id) {
      if (!data || !attached()) return;
      worldScreen.open({
        id, sheetId, chronicleId: data.chronicle_id, initialKind: "note",
        onClosed() {
          if (!attached()) return;
          reload();
          frame.contentWindow.ABNSheetNotes?.refresh();
        },
      });
    }

    // Mantener el panel anterior si la base todavía no tiene Mundo.
    try {
      if (!await worldService.available()) return;
      await refresh();
    } catch (error) {
      console.warn("Mundo en hoja:", error.message);
      return;
    }
    if (!data || !attached()) return;
    frame.contentWindow.ABNSheetWorld = { open, displayTitles: worldLinks.displayTitles };
    inner.querySelector('[data-panel="panel-notas"]')?.addEventListener("click", () => {
      frame.contentWindow.ABNSheetNotes?.refresh();
    });
    tab.dataset.panel = panel.id;
    tab.textContent = "★ Mundo";
    tab.addEventListener("click", reload);
    // Cuando al jugador le comparten una ficha, la lista se actualiza sin volver a entrar.
    global.addEventListener("abn-revelation-notification", function onShared() {
      if (attached()) reload();
      else global.removeEventListener("abn-revelation-notification", onShared);
    });
    if (tab.classList.contains("active") || new URLSearchParams(global.location.hash.split("?")[1]).get("panel") === "mundo") tab.click();
    search.oninput = () => { if (data) render(); };
    host.onclick = event => {
      const row = event.target.closest("[data-world]");
      if (row) open(row.dataset.world);
    };
  }
  ns.world = { mount };
})(window);
