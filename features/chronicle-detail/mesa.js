(function initChronicleDetailMesa(global) {
  const ns = (global.ABNChronicleDetail = global.ABNChronicleDetail || {});
  const service = () => ns.service;
  const TEXT = {
    loading: "Cargando encuentros...",
    loadError: "No se pudieron cargar los encuentros.",
    emptyNarratorActive:
      "No hay encuentros activos todavía. Crea el primero para iniciar la mesa virtual.",
    emptyNarratorArchived: "No hay encuentros archivados.",
    defaultEncounterName: "Encuentro",
    createPrompt: "Nombre del nuevo encuentro:",
    creating: "Creando...",
    createError: "No se pudo crear el encuentro.",
  };

  function normalizeEncounterStatus(status) {
    if (status === "active") return "in_game";
    if (
      status === "wip" ||
      status === "ready" ||
      status === "in_game" ||
      status === "archived"
    ) {
      return status;
    }
    return "wip";
  }

  function encounterStatusLabel(status) {
    const normalized = normalizeEncounterStatus(status);
    const labels = {
      wip: "WIP",
      ready: "Listo",
      in_game: "En juego",
      archived: "Archivado",
    };
    return labels[normalized] || "WIP";
  }

  function statusOptionsMarkup(currentStatus) {
    const normalized = normalizeEncounterStatus(currentStatus);
    const statuses = ["wip", "ready", "in_game", "archived"];
    return statuses
      .map((status) => {
        const selected = status === normalized ? " selected" : "";
        return `<option value="${status}"${selected}>${encounterStatusLabel(
          status,
        )}</option>`;
      })
      .join("");
  }

  // Solo el narrador carga los editores, la primera vez que abre una sección de recursos.
  function setupSections(config, list) {
    const nav = document.getElementById("cd-mesa-sections");
    const host = document.getElementById("cd-mesa-resources");
    const head = list.parentElement.querySelector(".cd-mesa-head");
    if (!nav || !host || !head) return;
    const { chronicleId, currentUserId } = config;
    let manager;
    let section = "list";
    async function load() {
      const response = await fetch("fragments/resource-manager.html");
      if (!response.ok) throw new Error("No se pudo cargar el gestor");
      const template = document.createElement("template");
      template.innerHTML = await response.text();
      if (!host.isConnected) return;
      host.replaceChildren(template.content);
      return ns.initResourceManager({ host, chronicleId, currentUserId });
    }
    function select(next) {
      section = next;
      for (const button of nav.children) {
        const active = button.dataset.section === section;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      }
      head.classList.toggle("hidden", section !== "list");
      list.classList.toggle("hidden", section !== "list");
      host.classList.toggle("hidden", section === "list");
      if (section === "list") return;
      if (!manager) {
        host.textContent = "Cargando recursos…";
        manager = load().catch(() => {
          manager = null;
          host.textContent = "No se pudieron cargar los recursos. Volvé a elegir la sección para reintentar.";
        });
      }
      manager.then((show) => {
        if (section === next) show?.(section);
      });
    }
    nav.classList.remove("hidden");
    nav.onclick = (event) => {
      const button = event.target.closest("[data-section]");
      if (button) select(button.dataset.section);
    };
    select("list");
  }

  function destroy() {
    document.querySelector("#cd-mesa-resources #modal-decor[open]")?.close();
  }

  async function init(config) {
    const { chronicleId, isNarrator, currentUserId, isChronicleOwner } = config;
    // La ficha del jugador ya recibe el encuentro en juego mediante encounter-bridge.
    if (!isNarrator) return;

    const listEl = document.getElementById("cd-mesa-encounters-list");
    const createBtn = document.getElementById("cd-mesa-create-encounter");
    const filtersWrap = document.getElementById("cd-mesa-filters");
    const filterActiveBtn = document.getElementById("cd-mesa-filter-active");
    const filterArchivedBtn = document.getElementById("cd-mesa-filter-archived");
    if (!listEl || !createBtn || !filtersWrap || !filterActiveBtn || !filterArchivedBtn)
      return;

    setupSections(config, listEl);
    let allEncounters = [];
    let currentFilter = "active";

    const importBtn = document.getElementById("cd-mesa-import");
    const scenarioFile = document.getElementById("cd-mesa-scenario-file");
    if (importBtn && scenarioFile) {
      importBtn.classList.remove("hidden");
      importBtn.onclick = () => scenarioFile.click();
      scenarioFile.onchange = async () => {
        const file = scenarioFile.files[0];
        scenarioFile.value = "";
        if (!file) return;
        try {
          const { showImport } = await import("./scenario/dialog.js");
          if (importBtn.isConnected) await showImport(file, config, openEncounter);
        } catch (error) {
          console.error("Importar escenario", error);
          await global.ABNShared.modal.alert("No se pudo abrir el importador de escenarios.");
        }
      };
    }
    createBtn.classList.remove("hidden");
    filtersWrap.classList.remove("hidden");

    function setFilter(nextFilter) {
      currentFilter = nextFilter === "archived" ? "archived" : "active";
      filterActiveBtn.classList.toggle("active", currentFilter === "active");
      filterArchivedBtn.classList.toggle("active", currentFilter === "archived");
      renderEncounters();
    }

    function openEncounter(encounter) {
      const query = new URLSearchParams({ id: encounter.sceneId, chronicle: chronicleId });
      window.location.hash = "map-scene?" + query;
    }

    function renderEncounters() {
      const archived = currentFilter === "archived";
      const encounters = allEncounters.filter((encounter) =>
        (normalizeEncounterStatus(encounter.status) === "archived") === archived);
      if (!encounters.length) {
        listEl.innerHTML = `<span class="cd-card-muted">${archived ? TEXT.emptyNarratorArchived : TEXT.emptyNarratorActive}</span>`;
        return;
      }

      listEl.innerHTML = "";
      encounters.forEach((encounter) => {
        const status = normalizeEncounterStatus(encounter.status);
        const canDeleteEncounter =
          isChronicleOwner || encounter.user_id === currentUserId;
        const card = document.createElement("article");
        card.className = "cd-mesa-card";
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute(
          "aria-label",
          `Abrir ${encounter.name || TEXT.defaultEncounterName}`,
        );
        const statusControl = `<select class="cd-mesa-status-select ${status}" data-encounter-id="${escapeHtml(encounter.id)}">
          ${statusOptionsMarkup(status)}
        </select>`;
        const deleteControl = canDeleteEncounter && status === "archived"
          ? `
            <button
              type="button"
              class="btn-icon btn-icon--danger cd-mesa-delete-encounter"
              data-encounter-id="${escapeHtml(encounter.id)}"
              title="Eliminar encuentro"
              aria-label="Eliminar ${escapeHtml(encounter.name || TEXT.defaultEncounterName)}"
            >
              <i data-lucide="trash-2"></i>
            </button>
          `
          : "";
        card.innerHTML = `
          <div class="cd-mesa-card-head">
            <h4 class="cd-mesa-card-title">${escapeHtml(
              encounter.name || TEXT.defaultEncounterName
            )}</h4>
            <div class="cd-mesa-card-actions">
              ${statusControl}
              ${deleteControl}
            </div>
          </div>
        `;

        card.addEventListener("click", () => {
          openEncounter(encounter);
        });

        card.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          openEncounter(encounter);
        });

        card
          .querySelector(".cd-mesa-status-select")
          ?.addEventListener("click", (event) => {
            event.stopPropagation();
          });

        card
          .querySelector(".cd-mesa-status-select")
          ?.addEventListener("keydown", (event) => {
            event.stopPropagation();
          });

        card
          .querySelector(".cd-mesa-status-select")
          ?.addEventListener("change", async (event) => {
            event.stopPropagation();
            const select = event.currentTarget;
            const nextStatus = normalizeEncounterStatus(select.value);
            const previousStatus = status;
            select.disabled = true;
            const { error } = await service().updateEncounterStatus({
              encounterId: encounter.id,
              status: nextStatus,
            });
            select.disabled = false;

            if (error) {
              alert(global.ABNShared.mapEncounters.statusError(error));
              select.value = previousStatus;
              return;
            }

            encounter.status = nextStatus;
            renderEncounters();
          });

        card
          .querySelector(".cd-mesa-delete-encounter")
          ?.addEventListener("click", async (event) => {
            event.stopPropagation();
            const button = event.currentTarget;
            const ok = await global.ABNShared.modal.confirm(
              `¿Eliminar "${encounter.name || TEXT.defaultEncounterName}"? Esta acción no se puede deshacer. Se borrará el encuentro y los datos asociados.`,
              { confirmLabel: "Eliminar", danger: true },
            );
            if (!ok) return;

            button.disabled = true;
            const { data, error } = await service().deleteArchivedEncounter({
              encounterId: encounter.id,
            });
            if (error || data?.error || data?.deleted === false) {
              const message =
                error?.message ||
                {
                  unauthenticated: "La sesión no está activa.",
                  not_found: "El encuentro ya no existe.",
                  not_archived: "El encuentro debe estar archivado antes de eliminarse.",
                  not_authorized: "No tienes permisos para eliminar este encuentro.",
                }[data?.error] ||
                "No se pudo eliminar el encuentro.";
              button.disabled = false;
              await global.ABNShared.modal.alert(message, { title: "No se pudo eliminar" });
              return;
            }

            allEncounters = allEncounters.filter((item) => item.id !== encounter.id);
            renderEncounters();
          });

        listEl.appendChild(card);
      });
      if (global.lucide?.createIcons) {
        global.lucide.createIcons({ nodes: [listEl] });
      }
    }

    let loadId = 0;
    async function loadEncounters() {
      const mine = ++loadId;
      listEl.innerHTML = `<span class="cd-card-muted">${TEXT.loading}</span>`;
      const { data, error } = await service().fetchEncountersForChronicle({
        chronicleId,
        isNarrator,
      });

      if (mine !== loadId || !listEl.isConnected) return;
      if (error) {
        console.error("chronicle-detail.mesa.loadEncounters:", error);
        listEl.innerHTML = `<span class="cd-card-muted">${TEXT.loadError}</span>`;
        return;
      }

      allEncounters = data || [];
      renderEncounters();
    }

    async function createEncounter() {
      const name = window.prompt(TEXT.createPrompt);
      const cleanName = (name || "").trim();
      if (!cleanName) return;

      createBtn.disabled = true;
      const previousLabel = createBtn.textContent;
      createBtn.textContent = TEXT.creating;
      try {
        const { data, error } = await service().createEncounter({
          chronicleId,
          name: cleanName,
        });
        if (error || !data) {
          alert(TEXT.createError);
          return;
        }
        await loadEncounters();
      } finally {
        createBtn.disabled = false;
        createBtn.textContent = previousLabel;
      }
    }

    createBtn.addEventListener("click", () => {
      void createEncounter();
    });
    filterActiveBtn.addEventListener("click", () => setFilter("active"));
    filterArchivedBtn.addEventListener("click", () => setFilter("archived"));

    await loadEncounters();
    return {
      reload: loadEncounters,
    };
  }

  ns.mesa = {
    init,
    destroy,
  };
})(window);
