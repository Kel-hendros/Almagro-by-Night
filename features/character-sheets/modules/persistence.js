(function initABNSheetPersistence(global) {
  const deps = {
    getCurrentSheetId: null,
    getCharacterData: null,
    getCharacterName: null,
    supabaseClient: null,
    getSaveIcon: null,
    localStorageKey: "characterData",
  };

  let saveTimeout = null;
  let lifecycleBound = false;
  let sheetMeta = { userId: null, chronicleId: null };

  function configure(nextDeps = {}) {
    deps.getCurrentSheetId =
      typeof nextDeps.getCurrentSheetId === "function" ? nextDeps.getCurrentSheetId : null;
    deps.getCharacterData =
      typeof nextDeps.getCharacterData === "function" ? nextDeps.getCharacterData : null;
    deps.getCharacterName =
      typeof nextDeps.getCharacterName === "function" ? nextDeps.getCharacterName : null;
    deps.supabaseClient = nextDeps.supabaseClient || null;
    deps.getSaveIcon =
      typeof nextDeps.getSaveIcon === "function" ? nextDeps.getSaveIcon : null;
    if (typeof nextDeps.localStorageKey === "string" && nextDeps.localStorageKey.trim()) {
      deps.localStorageKey = nextDeps.localStorageKey.trim();
    }
  }

  function debounce(func, wait) {
    return function debounced(...args) {
      const context = this;
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => func.apply(context, args), wait);
    };
  }

  // El guardado de la hoja reemplaza el JSON entero. Una revisión nueva impide
  // que un autoguardado pendiente borre un ajuste del narrador.
  let healthRevision = null, healthChannel = null;
  function withHealthRevision(data) {
    if (healthRevision) data.mapHealthRevision = healthRevision;
    return data;
  }

  function receiveHealth(data) {
    if (!data?.mapHealthRevision || data.mapHealthRevision === healthRevision) return;
    healthRevision = data.mapHealthRevision;
    healthFields().forEach((field) => {
      field.value = data[field.id] || "0";
    });
    global.ABNSheetHealthBlood.updateHealthSquares();
    global.ABNSheetHealthBlood.updateDamagePenalty();
  }

  const healthFields = () => Array.from(document.querySelectorAll(".inputHealth"));
  async function refreshHealth(id) {
    const before = healthRevision;
    const fields = ["mapHealthRevision", ...healthFields().map((field) => field.id)];
    const query = fields.map((key, i) => 'h' + i + ':data->>"' + key + '"').join(",");
    const { data } = await deps.supabaseClient.from("character_sheets").select(query).eq("id", id).maybeSingle();
    if (data && before === healthRevision && deps.getCurrentSheetId() === id) {
      receiveHealth(Object.fromEntries(fields.map((key, i) => [key, data["h" + i]])));
    }
  }

  function watchHealth(id, initial) {
    const db = deps.supabaseClient;
    healthRevision = initial?.mapHealthRevision || null;
    if (healthChannel) void db.removeChannel(healthChannel);
    healthChannel = db.channel("sheet-health:" + id)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "character_sheets", filter: "id=eq." + id },
        ({ new: row }) => { if (deps.getCurrentSheetId() === id) receiveHealth(row.data); })
      .subscribe((status) => { if (status === "SUBSCRIBED") void refreshHealth(id); });
  }

  async function updateSheetRow(sheetId, name, characterData) {
    const revision = healthRevision;
    let query = deps.supabaseClient
      .from("character_sheets")
      .update({
        name,
        data: withHealthRevision(characterData),
        updated_at: new Date(),
      })
      .eq("id", sheetId);
    query = revision ? query.eq("data->>mapHealthRevision", revision) : query.is("data->>mapHealthRevision", null);
    const { data, error } = await query.select("id").maybeSingle();

    if (error) return { ok: false, error };
    if (!data?.id) {
      await refreshHealth(sheetId);
      if (revision !== healthRevision) return { ok: true, retryScheduled: true };
      return {
        ok: false,
        error: new Error("No se actualizó la hoja. Verificá permisos de edición para este personaje."),
      };
    }

    return { ok: true, data };
  }

  async function persistNow() {
    const sheetId = deps.getCurrentSheetId ? deps.getCurrentSheetId() : null;
    if (!sheetId || !deps.getCharacterData || !deps.supabaseClient) return;

    const saveIcon = deps.getSaveIcon ? deps.getSaveIcon() : null;
    if (saveIcon) saveIcon.style.color = "yellow";

    const characterJSON = deps.getCharacterData();
    const characterData = JSON.parse(characterJSON);
    const characterName = deps.getCharacterName ? deps.getCharacterName() : "";
    const name = characterName || "Sin Nombre";

    const result = await updateSheetRow(sheetId, name, characterData);

    if (!result.ok) {
      const error = result.error;
      console.error("Error saving:", error);
      if (saveIcon) saveIcon.style.color = "red";
      return result;
    }

    snapshotToSessionCache();

    if (saveIcon) {
      saveIcon.style.color = "lightgreen";
      setTimeout(() => {
        saveIcon.style.color = "";
      }, 1000);
    }

    return result;
  }

  const debouncedPersist = debounce(persistNow, 1000);

  function saveCharacterData(options = {}) {
    if (!deps.getCharacterData) return;
    const characterJSON = deps.getCharacterData();
    localStorage.setItem(deps.localStorageKey, characterJSON);

    const sheetId = deps.getCurrentSheetId ? deps.getCurrentSheetId() : null;
    if (!sheetId) return;

    if (options?.immediate) {
      return persistNow();
    }

    debouncedPersist();
  }

  function flushPendingSave() {
    clearTimeout(saveTimeout);

    const sheetId = deps.getCurrentSheetId ? deps.getCurrentSheetId() : null;
    if (!sheetId || !deps.getCharacterData || !deps.supabaseClient) return;

    const characterJSON = deps.getCharacterData();
    const characterData = JSON.parse(characterJSON);
    const characterName = deps.getCharacterName ? deps.getCharacterName() : "";
    const name = characterName || "Sin Nombre";

    return updateSheetRow(sheetId, name, characterData);
  }

  function snapshotToSessionCache() {
    const sheetId = deps.getCurrentSheetId ? deps.getCurrentSheetId() : null;
    if (!sheetId || !deps.getCharacterData) return;

    const bootstrap = global.legacyCharacterSheetBootstrap;
    if (!bootstrap?.writeCache) return;

    try {
      const characterJSON = deps.getCharacterData();
      const characterData = JSON.parse(characterJSON);
      const characterName = deps.getCharacterName ? deps.getCharacterName() : "";

      bootstrap.writeCache(sheetId, {
        id: sheetId,
        name: characterName || "Sin Nombre",
        data: withHealthRevision(characterData),
        user_id: sheetMeta.userId || null,
        chronicle_id: sheetMeta.chronicleId || null,
        _cached_at: Date.now(),
      });
    } catch {
      // ignore serialization errors
    }
  }

  function initLifecycleHooks() {
    if (lifecycleBound) return;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        flushPendingSave();
        snapshotToSessionCache();
      }
    });
    window.addEventListener("beforeunload", () => {
      flushPendingSave();
      snapshotToSessionCache();
    });
    window.addEventListener("pagehide", () => {
      snapshotToSessionCache();
    });
    lifecycleBound = true;
  }

  function setSheetMeta(meta = {}) {
    if (meta.userId != null) sheetMeta.userId = meta.userId;
    if (meta.chronicleId != null) sheetMeta.chronicleId = meta.chronicleId;
  }

  global.ABNSheetPersistence = {
    configure,
    saveCharacterData,
    flushPendingSave,
    snapshotToSessionCache,
    setSheetMeta,
    initLifecycleHooks,
    watchHealth,
  };
})(window);
