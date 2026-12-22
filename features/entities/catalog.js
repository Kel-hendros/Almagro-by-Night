// Mundo usa la ficha de documentos al instalarse sql/world_documents.sql.
(function initEntitiesCatalog(global) {
  const ns = (global.ABNEntities = global.ABNEntities || {});

  const state = {
    chronicleId: null,
    isNarrator: false,
    rows: [],
    filter: "all", // "all" | kind | "archived"
    query: "",
    loaded: false,
    loading: null,
  };

  const el = (id) => document.getElementById(id);

  function filterKey() {
    return `abn-entities-filter:${state.chronicleId}`;
  }

  function setFilter(key) {
    state.filter = key;
    sessionStorage.setItem(filterKey(), key);
  }

  function renderFilters() {
    const wrap = el("ent-kind-filters");
    if (!wrap) return;
    const { esc } = ns.view;
    const live = state.rows.filter((r) => !r.archived_at);
    const count = (k) => live.filter((r) => r.kind === k).length;
    const archivedCount = state.rows.length - live.length;
    const items = [
      { key: "all", label: "Todos", icon: "list", n: live.length },
      ...ns.service.KINDS.map((k) => ({ key: k.key, label: k.plural, icon: k.icon, n: count(k.key) })),
    ];
    if (archivedCount > 0) items.push({ key: "archived", label: "Archivadas", icon: "archive", n: archivedCount });
    wrap.innerHTML = items
      .map(
        (i) => `<button type="button" class="ent-filter${state.filter === i.key ? " active" : ""}" data-filter="${esc(i.key)}" aria-pressed="${state.filter === i.key}">
          <i data-lucide="${esc(i.icon)}" aria-hidden="true"></i>
          ${esc(i.label)} <span class="ent-filter-count">${i.n}</span></button>`,
      )
      .join("");
  }

  function visibleRows() {
    const q = ns.view.fold(state.query.trim());
    return state.rows.filter((r) => {
      if (state.filter === "archived") {
        if (!r.archived_at) return false;
      } else {
        if (r.archived_at) return false;
        if (state.filter !== "all" && r.kind !== state.filter) return false;
      }
      if (!q) return true;
      return (
        ns.view.fold(r.name).includes(q) ||
        ns.view.fold(global.ABNShared.worldScreen.kindLabel(r)).includes(q) ||
        ns.view.fold(r.summary).includes(q) ||
        (r.tags || []).some((t) => ns.view.fold(t).includes(q))
      );
    });
  }

  function renderGrid() {
    const grid = el("ent-grid");
    if (!grid) return;
    const rows = visibleRows();
    if (!rows.length) {
      const message = state.rows.length ? "No hay resultados." : "Todavía no hay documentos disponibles para vos.";
      grid.innerHTML = `<p class="ent-empty">${message}</p>`;
      ns.view.icons();
      return;
    }
    grid.innerHTML = ns.view.entityList(rows, state.filter);
    ns.view.icons();
  }

  function render() {
    renderFilters();
    renderGrid();
  }

  async function load({ createdId } = {}) {
    if (state.loading) return state.loading;
    state.loading = (async () => {
      const gridAtStart = el("ent-grid");
      const { data, error } = await (state.worldEnabled
        ? global.ABNShared.worldService.list(state.chronicleId)
        : ns.service.listEntities(state.chronicleId));
      if (gridAtStart !== el("ent-grid")) return;
      if (error) {
        const grid = el("ent-grid");
        if (grid) grid.innerHTML = `<p class="ent-empty">No se pudo cargar el Mundo.</p>`;
        console.error("Mundo:", error);
      } else {
        state.rows = data;
        state.loaded = true;
        // Si se creó desde otro filtro, mostrar el tipo que se terminó eligiendo.
        const created = createdId && data.find(row => row.id === createdId);
        if (created && !created.archived_at && state.filter !== "all") setFilter(created.kind);
        if (state.filter !== "all" && state.filter !== "archived" && !ns.service.KINDS.some((k) => k.key === state.filter)) {
          state.filter = "all";
        }
        render();
      }
      state.loading = null;
    })();
    return state.loading;
  }

  function renderNewForm() {
    const kindSel = el("ent-new-kind");
    if (kindSel && !kindSel.options.length) {
      kindSel.innerHTML = ns.service.KINDS.map(
        (k) => `<option value="${ns.view.esc(k.key)}">${ns.view.esc(k.label)}</option>`,
      ).join("");
    }
    if (kindSel && ns.service.KINDS.some((k) => k.key === state.filter)) kindSel.value = state.filter;
  }

  function toggleNewForm(show) {
    const form = el("ent-new-form");
    if (!form) return;
    form.classList.toggle("hidden", !show);
    if (show) {
      renderNewForm();
      el("ent-new-name")?.focus();
    }
  }

  async function submitNew(event) {
    event.preventDefault();
    const nameInput = el("ent-new-name");
    const name = String(nameInput?.value || "").trim();
    if (!name) {
      nameInput?.focus();
      return;
    }
    const btn = el("ent-new-submit");
    if (btn) btn.disabled = true;
    const { data, error } = await ns.service.createEntity({
      chronicleId: state.chronicleId,
      kind: el("ent-new-kind")?.value || "npc",
      name,
    });
    if (btn) btn.disabled = false;
    if (error) {
      console.error("Mundo: crear", error);
      await global.ABNShared?.modal?.alert?.("No se pudo crear. Probá de nuevo.", { title: "Mundo" });
      return;
    }
    nameInput.value = "";
    toggleNewForm(false);
    window.location.hash = `entity?id=${encodeURIComponent(data.id)}`;
  }

  // El fragmento de la crónica se vuelve a cargar en cada visita: se enlaza una vez por DOM.
  function bind() {
    const root = el("ent-catalog");
    if (!root || root.dataset.bound === "1") return;
    root.dataset.bound = "1";
    el("ent-kind-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      setFilter(btn.dataset.filter);
      render();
    });
    el("ent-search")?.addEventListener("input", (e) => {
      state.query = e.target.value || "";
      renderGrid();
    });
    el("ent-new")?.addEventListener("click", () => {
      if (!state.worldEnabled) return toggleNewForm(el("ent-new-form")?.classList.contains("hidden"));
      const initialKind = ns.service.KINDS.find(k => k.key === state.filter)?.key || "npc";
      global.ABNShared.worldScreen.open({
        chronicleId: state.chronicleId, initialKind, canCreateKnowledge: state.isNarrator,
        onSaved: ({ id }) => load({ createdId: id }),
      });
    });
    el("ent-grid")?.addEventListener("click", (event) => {
      const row = event.target.closest("[data-world-id]");
      if (!row || event.target.closest("th[rowspan]") || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!state.worldEnabled) {
        if (!event.target.closest("a")) row.querySelector("a").click();
        return;
      }
      event.preventDefault();
      global.ABNShared.worldScreen.open({ id: row.dataset.worldId, onSaved: load });
    });
    el("ent-new-cancel")?.addEventListener("click", () => toggleNewForm(false));
    el("ent-new-form")?.addEventListener("submit", submitNew);
  }

  // Lo llama el controlador de la crónica al abrir la pestaña Mundo.
  async function activate({ chronicleId, worldEnabled, isNarrator }) {
    state.worldEnabled = worldEnabled;
    state.isNarrator = isNarrator;
    if (state.grid !== el("ent-grid")) {
      state.grid = el("ent-grid");
      state.loading = null;
    }
    if (state.chronicleId !== chronicleId) {
      state.chronicleId = chronicleId;
      state.rows = [];
      state.loaded = false;
      state.query = "";
    }
    state.filter = sessionStorage.getItem(filterKey()) || "all";
    bind();
    state.query = el("ent-search")?.value || "";
    await load();
  }

  // Cuando al jugador le comparten una ficha, la pestaña abierta la suma sin recargar.
  // El archivo se vuelve a ejecutar con cada visita a la crónica: queda un solo oyente.
  global.removeEventListener("abn-revelation-notification", ns.onWorldShared);
  ns.onWorldShared = (event) => {
    if (state.worldEnabled && el("ent-grid") && event.detail?.chronicle_id === state.chronicleId) void load();
  };
  global.addEventListener("abn-revelation-notification", ns.onWorldShared);

  ns.catalog = { activate, reload: load };
})(window);
