// Pestaña "Mundo" de la crónica: catálogo de entidades (entrega 1: solo el narrador).
(function initEntitiesCatalog(global) {
  const ns = (global.ABNEntities = global.ABNEntities || {});

  const state = {
    chronicleId: null,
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

  function renderFilters() {
    const wrap = el("ent-kind-filters");
    if (!wrap) return;
    const { esc } = ns.view;
    const live = state.rows.filter((r) => !r.archived_at);
    const count = (k) => live.filter((r) => r.kind === k).length;
    const archivedCount = state.rows.length - live.length;
    const items = [
      { key: "all", label: "Todos", n: live.length },
      ...ns.service.KINDS.map((k) => ({ key: k.key, label: k.plural, n: count(k.key) })),
    ];
    if (archivedCount > 0) items.push({ key: "archived", label: "Archivadas", n: archivedCount });
    wrap.innerHTML = items
      .map(
        (i) => `<button type="button" class="ent-filter${state.filter === i.key ? " active" : ""}" data-filter="${esc(i.key)}">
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
        ns.view.fold(r.summary).includes(q) ||
        (r.tags || []).some((t) => ns.view.fold(t).includes(q))
      );
    });
  }

  function renderGrid() {
    const grid = el("ent-grid");
    if (!grid) return;
    const rows = visibleRows();
    if (!state.rows.length) {
      grid.innerHTML = `<p class="ent-empty">Todavía no hay nada en el Mundo de esta crónica. Creá el primer PNJ, lugar u objeto.</p>`;
      return;
    }
    if (!rows.length) {
      grid.innerHTML = `<p class="ent-empty">No hay resultados.</p>`;
      return;
    }
    grid.innerHTML = rows.map(ns.view.entityCard).join("");
    ns.view.icons();
  }

  function render() {
    renderFilters();
    renderGrid();
  }

  async function load() {
    if (state.loading) return state.loading;
    state.loading = (async () => {
      const { data, error } = await ns.service.listEntities(state.chronicleId);
      if (error) {
        const grid = el("ent-grid");
        if (grid) grid.innerHTML = `<p class="ent-empty">No se pudo cargar el Mundo.</p>`;
        console.error("Mundo:", error);
      } else {
        state.rows = data;
        state.loaded = true;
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
      state.filter = btn.dataset.filter;
      sessionStorage.setItem(filterKey(), state.filter);
      render();
    });
    el("ent-search")?.addEventListener("input", (e) => {
      state.query = e.target.value || "";
      renderGrid();
    });
    el("ent-new")?.addEventListener("click", () => toggleNewForm(el("ent-new-form")?.classList.contains("hidden")));
    el("ent-new-cancel")?.addEventListener("click", () => toggleNewForm(false));
    el("ent-new-form")?.addEventListener("submit", submitNew);
  }

  // Lo llama el controlador de la crónica al abrir la pestaña Mundo.
  async function activate({ chronicleId }) {
    if (state.chronicleId !== chronicleId) {
      state.chronicleId = chronicleId;
      state.rows = [];
      state.loaded = false;
      state.query = "";
      state.filter = sessionStorage.getItem(`abn-entities-filter:${chronicleId}`) || "all";
    }
    bind();
    state.query = el("ent-search")?.value || "";
    await load();
  }

  ns.catalog = { activate, reload: load };
})(window);
