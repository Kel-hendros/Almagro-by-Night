(function initChronicleDetailController(global) {
  const ns = (global.ABNChronicleDetail = global.ABNChronicleDetail || {});
  const service = () => ns.service;
  const createSharedModal = global.ABNShared?.modal?.createController;

  function createModalController(options) {
    if (createSharedModal) {
      return createSharedModal(options);
    }

    const overlay =
      typeof options.overlay === "string"
        ? document.getElementById(options.overlay) ||
          document.querySelector(options.overlay)
        : options.overlay;
    if (!overlay) {
      return {
        open() {},
        close() {},
        destroy() {},
        isOpen() {
          return false;
        },
      };
    }

    const visibleClass = options.visibleClass || "visible";
    return {
      open() {
        overlay.classList.add(visibleClass);
      },
      close() {
        overlay.classList.remove(visibleClass);
      },
      destroy() {},
      isOpen() {
        return overlay.classList.contains(visibleClass);
      },
    };
  }

  function escapeHtml(str) {
    const d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  function truncateText(text, maxLen = 120) {
    const clean = String(text || "").replace(/\n+/g, " ").trim();
    if (clean.length <= maxLen) return clean;
    return clean.slice(0, maxLen) + "…";
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleDateString("es-AR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch (_e) {
      return "";
    }
  }

  function documentList() {
    return global.ABNShared?.documentList || null;
  }

  function revelationAdapter() {
    return global.ABNShared?.documentTypes?.get?.("revelation") || null;
  }

  // ── Revelaciones helpers ──

  const revelacionState = {
    chronicleId: null,
    currentPlayerId: null,
    isNarrator: false,
    listenersBound: false,
  };

  async function loadRevelacionesList(chronicleId, currentPlayerId, isNarrator) {
    const listEl = document.getElementById("cd-revelaciones-list");
    if (!listEl) return;

    const handoutsApi = global.ABNShared?.handouts;
    if (!handoutsApi) {
      listEl.innerHTML = '<span class="cd-card-muted">Servicio no disponible</span>';
      return;
    }

    try {
      let items;
      if (isNarrator) {
        items = await handoutsApi.listHandoutsByChronicle(chronicleId);
        renderNarratorRevelaciones(listEl, items);
      } else {
        items = await handoutsApi.listPendingDeliveries({
          playerId: currentPlayerId,
          chronicleId,
        });
        renderPlayerRevelaciones(listEl, items);
      }
    } catch (err) {
      console.error("Error loading revelaciones:", err);
      listEl.innerHTML = '<span class="cd-card-muted">Error al cargar revelaciones</span>';
    }
  }

  function renderNarratorRevelaciones(listEl, revelations) {
    if (!revelations || !revelations.length) {
      listEl.innerHTML = '<span class="cd-card-muted">Sin revelaciones creadas</span>';
      return;
    }
    const listApi = documentList();
    const adapter = revelationAdapter();
    listApi?.applyPreset?.(listEl, "complete");
    listEl.innerHTML = "";
    revelations.forEach((rev) => {
      const itemOptions = adapter?.buildDetailedListItemOptions?.(rev, { isNarrator: true }) || {
        title: rev.title || "Revelación",
        meta: formatDate(rev.created_at),
        tagsHtml: renderTagsMarkup(rev.tags),
        preview: truncateText(rev.body_markdown),
        image: rev.image_signed_url
          ? {
              src: rev.image_signed_url,
              alt: rev.title || "Revelación",
            }
          : null,
      };

      const card = listApi?.createItem
        ? listApi.createItem({
            preset: "complete",
            variant: "detailed",
            title: itemOptions.title,
            meta: itemOptions.meta,
            tagsHtml: itemOptions.tagsHtml,
            preview: itemOptions.preview,
            image: itemOptions.image,
            dataAttrs: { "document-id": rev.id },
            onActivate: () => {
              revelationScreen()?.showForPlayer?.({
                revelationId: rev.id,
                onSaved: () => loadRevelacionesList(
                  revelacionState.chronicleId,
                  revelacionState.currentPlayerId,
                  revelacionState.isNarrator,
                ),
              });
            },
          })
        : document.createElement("div");

      if (!listApi?.createItem) {
        card.className = "cd-recap-card";
        card.dataset.documentId = rev.id;
        card.innerHTML = `
          <div class="cd-recap-info">
            <span class="cd-recap-title">${escapeHtml(itemOptions.title || rev.title)}</span>
            <span class="cd-recap-meta">${escapeHtml(itemOptions.meta || "")}</span>
            ${itemOptions.tagsHtml || ""}
            ${itemOptions.preview ? `<p class="cd-recap-body">${escapeHtml(itemOptions.preview)}</p>` : ""}
          </div>
        `;
      }
      listEl.appendChild(card);
    });
  }

  function renderPlayerRevelaciones(listEl, deliveries) {
    if (!deliveries || !deliveries.length) {
      listEl.innerHTML = '<span class="cd-card-muted">Sin revelaciones recibidas</span>';
      return;
    }
    const listApi = documentList();
    const adapter = revelationAdapter();
    listApi?.applyPreset?.(listEl, "complete");
    listEl.innerHTML = "";
    deliveries.forEach((del) => {
      const handout = del.handout || {};
      const row = {
        ...handout,
        id: handout.id || del.revelation_id || del.handout_id || del.id,
        revelation_id: handout.id || del.revelation_id || del.handout_id || null,
        delivered_at: del.delivered_at,
        deliveries: [],
      };
      const itemOptions = adapter?.buildDetailedListItemOptions?.(row, { isNarrator: false }) || {
        title: handout.title || "Sin título",
        meta: formatDate(del.delivered_at),
        tagsHtml: renderTagsMarkup(handout.tags),
        preview: truncateText(handout.body_markdown),
        image: handout.image_signed_url
          ? {
              src: handout.image_signed_url,
              alt: handout.title || "Revelación",
            }
          : null,
      };

      const card = listApi?.createItem
        ? listApi.createItem({
            preset: "complete",
            variant: "detailed",
            title: itemOptions.title,
            meta: itemOptions.meta,
            tagsHtml: itemOptions.tagsHtml,
            preview: itemOptions.preview,
            image: itemOptions.image,
            dataAttrs: {
              "delivery-id": del.id,
              "document-id": handout.id || "",
            },
            onActivate: () => {
              const revelationId = handout.id || row.revelation_id || row.id || null;
              if (!revelationId) return;
              revelationScreen()?.showForPlayer?.({ revelationId });
            },
          })
        : document.createElement("div");

      if (!listApi?.createItem) {
        card.className = "cd-recap-card";
        card.dataset.deliveryId = del.id;
        card.dataset.documentId = handout.id || "";
        card.innerHTML = `
          <div class="cd-recap-info">
            <span class="cd-recap-title">${escapeHtml(itemOptions.title || handout.title || "Sin título")}</span>
            <span class="cd-recap-meta">${escapeHtml(itemOptions.meta || "")}</span>
            ${itemOptions.tagsHtml || ""}
            ${itemOptions.preview ? `<p class="cd-recap-body">${escapeHtml(itemOptions.preview)}</p>` : ""}
          </div>
        `;
      }
      listEl.appendChild(card);
    });
  }

  function revelationScreen() {
    return global.ABNShared?.revelationScreen || null;
  }

  function tagSystem() {
    return global.ABNShared?.tags || null;
  }

  function renderTagsMarkup(tags) {
    const list = Array.isArray(tags)
      ? tags.map((tag) => String(tag || "").trim()).filter(Boolean)
      : [];
    if (!list.length) return "";

    const sharedTags = tagSystem();
    const normalized = sharedTags?.dedupe ? sharedTags.dedupe(list) : list;

    return `<div class="ra-tags-row">${normalized
      .map((tag) => {
        const label = sharedTags?.formatLabel
          ? sharedTags.formatLabel(tag, { displayMode: "title" })
          : tag;
        const className = sharedTags ? "abn-tag" : "ra-tag";
        return `<span class="${className}">${escapeHtml(label)}</span>`;
      })
      .join("")}</div>`;
  }

  function handleRevelacionesListClick(event) {
    const rs = revelationScreen();
    if (!rs) return;
    if (event.target.closest(".dl-item--clickable")) return;

    const onSaved = () => loadRevelacionesList(
      revelacionState.chronicleId,
      revelacionState.currentPlayerId,
      revelacionState.isNarrator,
    );

    const narratorCard = event.target.closest("[data-document-id]");
    if (revelacionState.isNarrator && narratorCard?.dataset.documentId) {
      rs.showForPlayer({ revelationId: narratorCard.dataset.documentId, onSaved });
      return;
    }

    const playerCard = event.target.closest("[data-delivery-id]");
    if (playerCard?.dataset.documentId) {
      rs.showForPlayer({ revelationId: playerCard.dataset.documentId });
    }
  }

  function bindRevelacionListeners() {
    if (revelacionState.listenersBound) return;

    document.getElementById("cd-open-revelaciones-archive")?.addEventListener("click", () => {
      if (!revelacionState.chronicleId) return;
      window.location.hash =
        `document-archive?id=${encodeURIComponent(revelacionState.chronicleId)}&type=revelation`;
    });

    document.getElementById("cd-add-revelacion")?.addEventListener("click", () => {
      revelationScreen()?.openCreate({
        chronicleId: revelacionState.chronicleId,
        currentPlayerId: revelacionState.currentPlayerId,
        onSaved: () => loadRevelacionesList(
          revelacionState.chronicleId,
          revelacionState.currentPlayerId,
          revelacionState.isNarrator,
        ),
      });
    });

    document.getElementById("cd-revelaciones-list")?.addEventListener("click", handleRevelacionesListClick);

    revelacionState.listenersBound = true;
  }

  function initRevelaciones(chronicleId, currentPlayerId, isNarrator) {
    revelacionState.chronicleId = chronicleId;
    revelacionState.currentPlayerId = currentPlayerId;
    revelacionState.isNarrator = isNarrator;

    if (isNarrator) {
      document.getElementById("cd-add-revelacion")?.classList.remove("hidden");
    }

    bindRevelacionListeners();
    loadRevelacionesList(chronicleId, currentPlayerId, isNarrator);
  }

  function buildSkeletonRows(count = 3) {
    return Array.from({ length: count })
      .map(
        () => `
          <div class="cd-skeleton-card" aria-hidden="true">
            <span class="cd-skeleton-line cd-skeleton-line--title"></span>
            <span class="cd-skeleton-line"></span>
            <span class="cd-skeleton-line cd-skeleton-line--short"></span>
          </div>
        `,
      )
      .join("");
  }

  function getChronicleTabButtons() {
    return Array.from(document.querySelectorAll("#chronicle-tabs .app-tab[data-tab]"));
  }

  function getChronicleTabPanels() {
    return Array.from(document.querySelectorAll(".cd-tab-panel[data-panel]"));
  }

  function getSavedChronicleTab() {
    const savedTab = sessionStorage.getItem("chronicle-tab");
    if (!savedTab) return null;
    return document.querySelector(`#chronicle-tabs .app-tab[data-tab="${savedTab}"]`)
      ? savedTab
      : null;
  }

  function applyChronicleTab(target, options = {}) {
    const normalizedTarget = String(target || "").trim();
    if (!normalizedTarget) return false;

    const tabButtons = getChronicleTabButtons();
    const tabPanels = getChronicleTabPanels();
    if (!tabButtons.length || !tabPanels.length) return false;
    if (!tabButtons.some((button) => button.dataset.tab === normalizedTarget)) return false;

    tabButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === normalizedTarget);
    });
    tabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.panel === normalizedTarget);
    });

    if (options.persist) {
      sessionStorage.setItem("chronicle-tab", normalizedTarget);
    }
    return true;
  }

  function renderLoadingState() {
    const ids = [
      "cd-last-session-card",
      "cd-character-card",
      "cd-players-grid",
      "cd-sesiones-list",
      "cd-notas-list",
      "cd-revelaciones-list",
      "cd-mesa-encounters-list",
    ];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const count = id === "cd-players-grid" ? 2 : 3;
      el.innerHTML = buildSkeletonRows(count);
    });
  }

  function getChronicleContextFromHash() {
    const rawHash = (window.location.hash || "").replace(/^#/, "");
    const query = rawHash.includes("?") ? rawHash.split("?")[1] : "";
    const params = new URLSearchParams(query);
    const chronicleIdFromQuery = params.get("id");
    const recapIdFromQuery = params.get("recap");
    return {
      chronicleIdFromQuery: chronicleIdFromQuery || null,
      recapIdFromQuery: recapIdFromQuery || null,
    };
  }

  async function initPage() {
    ns.territory?.destroy?.();
    const { chronicleIdFromQuery, recapIdFromQuery } = getChronicleContextFromHash();
    const savedTab = getSavedChronicleTab();
    applyChronicleTab(recapIdFromQuery ? "diario" : savedTab && savedTab !== "mesa" ? savedTab : "resumen");
    renderLoadingState();

    const chronicleId = chronicleIdFromQuery || localStorage.getItem("currentChronicleId");
    if (!chronicleId) {
        window.location.hash = "chronicles";
        return;
    }
    localStorage.setItem("currentChronicleId", chronicleId);

    const session = await service().getSession();
    if (!session) {
        window.location.hash = "welcome";
        return;
    }

    // Single parallel burst: player identity, chronicle row, and the whole
    // dashboard payload. These are independent, so there is no reason to wait
    // for one before firing the next. fetchDashboardData already returns every
    // participant with their role, so we derive isNarrator from it instead of
    // making a separate getParticipation round-trip.
    const [currentPlayer, chronicleResult, dashboardData, worldEnabled] = await Promise.all([
        service().getCurrentPlayerByUserId(session.user.id),
        service().getChronicleById(chronicleId),
        service().fetchDashboardData(chronicleId),
        global.ABNShared.worldService.available(),
    ]);
    const { data: chronicle, error: cErr } = chronicleResult || {};

    if (cErr || !chronicle) {
        console.error("Error loading chronicle:", cErr);
        document.getElementById("chronicle-name").textContent = "Crónica no encontrada";
        return;
    }

    if (!currentPlayer) {
        window.location.hash = "chronicles";
        return;
    }

    const {
        participants = [],
        characters = [],
        encountersCount: _encountersCount,
        sessionsCount,
        game,
        latestRecap,
    } = dashboardData || {};

    // Derive participation/role from the dashboard payload we already fetched.
    const myParticipation = participants.find((p) => p.player_id === currentPlayer.id);
    const isNarrator =
        myParticipation?.role === "narrator" || chronicle.creator_id === currentPlayer.id;

    document.querySelector('#chronicle-tabs [data-tab="mesa"]')?.classList.toggle("hidden", !isNarrator);
    const activeSessionBtn = document.getElementById("cd-open-active-session");
    if (activeSessionBtn) {
        if (isNarrator) activeSessionBtn.classList.remove("hidden");
        activeSessionBtn.addEventListener("click", () => {
            window.location.hash = `active-session?id=${encodeURIComponent(chronicleId)}`;
        });
    }

    await ns.header?.populate({ chronicleId, chronicle, isNarrator });
    ns.banner?.init({ chronicle, isNarrator });

    // ── Territory is the heaviest tab (3 queries + MapLibre + map tiles).
    //    Load it lazily the first time the "territorio" tab is opened instead
    //    of eagerly on every chronicle entry.
    const territoryConfig = {
        chronicleId,
        currentPlayerId: currentPlayer.id,
        currentPlayerName: currentPlayer.name || "",
        isNarrator,
        worldEnabled,
    };
    let territoryInitialized = false;
    async function ensureTerritoryLoaded() {
        if (!territoryInitialized) {
            territoryInitialized = true;
            await ns.territory?.init(territoryConfig);
            if (window.lucide) lucide.createIcons();
        }
        ns.territory?.handleTabActivated?.("territorio");
    }

    // Antes de instalar la migración se conserva el catálogo anterior del narrador.
    const mundoTab = document.getElementById("cd-tab-mundo");
    if (mundoTab) {
        if ((isNarrator || worldEnabled) && window.ABNEntities?.catalog) mundoTab.classList.remove("hidden");
        else mundoTab.remove();
    }
    if (worldEnabled) {
      document.querySelector('[data-dtab="revelaciones"]')?.remove();
      document.querySelector('[data-dcol="revelaciones"]')?.remove();
      const create = document.getElementById("ent-new");
      if (create) {
        create.classList.toggle("hidden", !isNarrator && !myParticipation);
        create.textContent = "+ Nuevo documento";
      }
      const label = document.querySelector(".cd-diario-label--notas");
      if (label) label.textContent = "NOTAS";
      const tab = document.querySelector('[data-dtab="notas"]');
      if (tab) tab.textContent = "Notas";
    }

    // ── Tab switching ──
    const tabButtons = getChronicleTabButtons();

    const scrollContainer = document.querySelector(".content");

    function switchTab(target) {
        const scrollPos = scrollContainer?.scrollTop || 0;
        applyChronicleTab(target, { persist: true });
        if (scrollContainer) scrollContainer.scrollTop = scrollPos;
        if (target === "mundo") {
            void window.ABNEntities?.catalog?.activate({ chronicleId, worldEnabled, isNarrator });
        }
        if (target === "territorio") {
            void ensureTerritoryLoaded();
        } else {
            ns.territory?.handleTabActivated?.(target);
        }
    }

    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Restore last active tab
    const initialTab = recapIdFromQuery ? "diario" : savedTab;
    if (initialTab === "mesa" && !isNarrator) switchTab("resumen");
    else if (initialTab) switchTab(initialTab);

    // Game — store for later use
    if (game) {
        localStorage.setItem("currentGameId", game.id);
    }

    // Group characters by user_id
    const charsByUserId = ns.players?.groupCharsByUser(characters) || {};

    const existingSheetIds = characters.map(c => c.character_sheet_id);
    const charPickerModal = createModalController({
        overlay: "modal-char-picker",
        closeButtons: ["#char-picker-close"],
    });

    const participantsApi = (await ns.participants?.init({
        chronicleId,
        currentPlayerId: currentPlayer.id,
        currentUserId: session.user.id,
        existingSheetIds,
        charPickerModal,
        onReload: () => loadRoute(true),
    })) || {};

    // ── Render Jugadores tab (cd-players-grid) ──
    const playersGrid = document.getElementById("cd-players-grid");
    ns.players?.renderPlayers({
        playersGrid,
        participants,
        charsByUserId,
        sessionUserId: session.user.id,
        isNarrator,
        onOpenCharacter: (sheetId) => {
            window.location.hash = `active-character-sheet?id=${encodeURIComponent(sheetId)}`;
        },
        onAddCharacter: () => participantsApi.openCharPicker?.(),
        onRemovePlayer: (playerId) => participantsApi.removePlayerFromChronicle?.(playerId),
        onRemoveChar: (sheetId) => participantsApi.removeCharFromChronicle?.(sheetId),
    });

    // ── Diario sub-tabs (synchronous DOM wiring) ──
    const diarioTabs = document.querySelectorAll(".cd-diario-tab");
    const diarioCols = document.querySelectorAll(".cd-diario-col");
    diarioTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const target = tab.dataset.dtab;
            diarioTabs.forEach((t) => {
                t.classList.toggle("active", t.dataset.dtab === target);
            });
            diarioCols.forEach((col) => {
                const active = col.dataset.dcol === target;
                col.classList.toggle("active-dcol", active);
                col.classList.toggle("hidden-dcol", !active);
            });
        });
    });

    const myChars = charsByUserId[session.user.id] || [];

    // ── Independent content blocks run concurrently instead of in a waterfall.
    //    summary / recaps / notes / mesa each hit the network on their own;
    //    serializing them was the main reason the first load felt slow.
    //    recaps only calls onLastSessionRefresh on a later user action, so a
    //    lazy wrapper over summaryApi is safe even though they resolve together.
    let summaryApi = {};
    const onLastSessionRefresh = () => summaryApi.refreshLastSessionCard?.();

    await Promise.all([
        (async () => {
            summaryApi = (await ns.summary?.init({
                chronicleId,
                chronicle,
                isNarrator,
                latestRecap,
                myChars,
                participantsCount: participants.length,
                charactersCount: characters.length,
                sessionsCount: sessionsCount || 0,
                onRequestAddCharacter: () => {
                    switchTab("jugadores");
                    participantsApi.openCharPicker?.();
                },
            })) || {};
        })(),
        ns.recaps?.init({
            chronicleId,
            chronicleName: chronicle.name || "Crónica",
            currentPlayerId: currentPlayer.id,
            isNarrator,
            initialRecapId: recapIdFromQuery,
            previewLines: ns.summary?.previewLines,
            onLastSessionRefresh,
        }),
        ns.notes?.init({
            chronicleId,
            currentPlayerId: currentPlayer.id,
        }),
        isNarrator && ns.mesa?.init({
            chronicleId,
            isNarrator,
            currentUserId: session.user.id,
            isChronicleOwner: chronicle.creator_id === currentPlayer.id,
        }),
    ]);

    // ── Revelaciones tab (kicks off its own background fetch) ──
    if (!worldEnabled) initRevelaciones(chronicleId, currentPlayer.id, isNarrator);

    // If the chronicle opened straight onto the territory tab, load it now.
    const activeTab = document.querySelector("#chronicle-tabs .app-tab.active")?.dataset.tab;
    if (activeTab === "territorio") {
        void ensureTerritoryLoaded();
    }
    // Una ficha de Mundo pidió ver o ubicar su punto: se abre el Mapa, que atiende el pedido.
    try {
        const intent = JSON.parse(sessionStorage.getItem("abn-world-map-intent") || "null");
        if (worldEnabled && intent?.chronicleId === chronicleId && activeTab !== "territorio") {
            document.querySelector('#chronicle-tabs .app-tab[data-tab="territorio"]')?.click();
        }
    } catch (_e) {}

    // Refresh lucide icons
    if (window.lucide) lucide.createIcons();

    // Navigation helper
    window.navigateToSection = function(hash) {
        window.location.hash = hash;
    };
  }

  ns.controller = {
    initPage,
  };
})(window);
