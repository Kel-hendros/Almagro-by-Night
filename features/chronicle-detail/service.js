(function initChronicleDetailService(global) {
  const ns = (global.ABNChronicleDetail = global.ABNChronicleDetail || {});
  const CHRONICLE_CACHE_TTL = 60 * 1000;
  const DASHBOARD_CACHE_TTL = 20 * 1000;

  function cacheGet(key, fetcher, opts) {
    if (global.ABNCache?.get) {
      return global.ABNCache.get(key, fetcher, opts);
    }
    return fetcher();
  }

  function cacheInvalidate(key) {
    global.ABNCache?.invalidate?.(key);
  }

  function invalidateChronicleCaches(chronicleId) {
    if (!chronicleId) return;
    cacheInvalidate(`chronicle-detail:chronicle:${chronicleId}`);
    cacheInvalidate(`chronicle-detail:dashboard:${chronicleId}`);
    cacheInvalidate(`chronicle-detail:storage:${chronicleId}`);
  }

  async function getSession() {
    const {
      data: { session },
    } = await window.abnGetSession();
    return session || null;
  }

  async function getCurrentPlayerByUserId(userId) {
    if (!userId) return null;
    return cacheGet(
      `chronicle-detail:player:user:${userId}`,
      async () => {
        const { data, error } = await supabase
          .from("players")
          .select("id, name, is_admin")
          .eq("user_id", userId)
          .maybeSingle();

        if (error) {
          console.error("chronicle-detail.service.getCurrentPlayerByUserId:", error);
          return null;
        }
        return data || null;
      },
      { ttl: "session" },
    );
  }

  async function getChronicleById(chronicleId) {
    return cacheGet(
      `chronicle-detail:chronicle:${chronicleId}`,
      async () => {
        const { data, error } = await supabase
          .from("chronicles")
          .select(
            "id, name, description, status, invite_code, creator_id, created_at, banner_url, banner_config, next_session, in_game_date"
          )
          .eq("id", chronicleId)
          .maybeSingle();
        return { data: data || null, error: error || null };
      },
      { ttl: CHRONICLE_CACHE_TTL },
    );
  }

  async function getParticipation(chronicleId, playerId) {
    if (!chronicleId || !playerId) return null;
    return cacheGet(
      `chronicle-detail:participation:${chronicleId}:${playerId}`,
      async () => {
        const { data, error } = await supabase
          .from("chronicle_participants")
          .select("role")
          .eq("chronicle_id", chronicleId)
          .eq("player_id", playerId)
          .maybeSingle();
        if (error) return null;
        return data || null;
      },
      { ttl: CHRONICLE_CACHE_TTL },
    );
  }

  async function getPlayerNameById(playerId) {
    if (!playerId) return null;
    return cacheGet(
      `chronicle-detail:player-name:${playerId}`,
      async () => {
        const { data, error } = await supabase
          .from("players")
          .select("name")
          .eq("id", playerId)
          .maybeSingle();
        if (error) return null;
        return data?.name || null;
      },
      { ttl: "session" },
    );
  }

  async function updateChronicle(chronicleId, patch) {
    const { error } = await supabase
      .from("chronicles")
      .update(patch)
      .eq("id", chronicleId);
    if (!error) {
      invalidateChronicleCaches(chronicleId);
      // Archiving / un-archiving changes which chronicles can have a band.
      if (patch && Object.prototype.hasOwnProperty.call(patch, "status")) {
        window.dispatchEvent(new CustomEvent("abn-chronicles-changed"));
      }
    }
    return { error: error || null };
  }

  async function regenerateInviteCode(chronicleId) {
    const { data: newCode, error: codeError } = await supabase.rpc(
      "generate_invite_code"
    );
    if (codeError) {
      return { inviteCode: null, error: codeError };
    }

    const { data: updated, error: updateError } = await supabase
      .from("chronicles")
      .update({ invite_code: newCode })
      .eq("id", chronicleId)
      .select("invite_code")
      .single();

    if (updateError) {
      return { inviteCode: null, error: updateError };
    }

    invalidateChronicleCaches(chronicleId);
    return { inviteCode: updated?.invite_code || newCode, error: null };
  }

  async function removeBannerFileByUrl(publicUrl) {
    if (!publicUrl) return { error: null };
    const parts = publicUrl.split("/chronicle-banners/");
    if (parts.length <= 1) return { error: null };
    const { error } = await supabase.storage
      .from("chronicle-banners")
      .remove([parts[1]]);
    return { error: error || null };
  }

  async function uploadBannerFile(filePath, file) {
    const { error: uploadError } = await supabase.storage
      .from("chronicle-banners")
      .upload(filePath, file);
    if (uploadError) return { publicUrl: null, error: uploadError };

    const {
      data: { publicUrl },
    } = supabase.storage.from("chronicle-banners").getPublicUrl(filePath);
    return { publicUrl, error: null };
  }

  async function fetchDashboardData(chronicleId) {
    return cacheGet(
      `chronicle-detail:dashboard:${chronicleId}`,
      async () => {
        const [
          participantsResult,
          charsResult,
          encountersResult,
          gameResult,
          recapResult,
          recapCountResult,
        ] =
          await Promise.all([
            supabase
              .from("chronicle_participants")
              .select("player_id, role, player:players(id, name, user_id)")
              .eq("chronicle_id", chronicleId),
            supabase
              .from("chronicle_characters")
              .select(
                "character_sheet_id, character_sheet:character_sheets(id, name, data, avatar_url, user_id)"
              )
              .eq("chronicle_id", chronicleId),
            supabase
              .from("encounters")
              .select("id", { count: "exact", head: true })
              .eq("chronicle_id", chronicleId),
            supabase
              .from("games")
              .select("id, name, territory_id, territory:territories(id, name, maptiler_dataset_url)")
              .eq("chronicle_id", chronicleId)
              .limit(1),
            supabase
              .from("session_recaps")
              .select("id, session_number, title, body, session_date, created_at")
              .eq("chronicle_id", chronicleId)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle(),
            supabase
              .from("session_recaps")
              .select("id", { count: "exact", head: true })
              .eq("chronicle_id", chronicleId),
          ]);

        return {
          participants: participantsResult.data || [],
          characters: charsResult.data || [],
          encountersCount: encountersResult.count || 0,
          sessionsCount: recapCountResult.count || 0,
          game: gameResult.data?.[0] || null,
          latestRecap: recapResult.data || null,
        };
      },
      { ttl: DASHBOARD_CACHE_TTL },
    );
  }

  // Con Mundo, los puntos del Mapa son las fichas con coordenadas que quien mira puede
  // leer (`world_map`). Se devuelven con la forma de los puntos anteriores.
  async function fetchWorldMapPois(chronicleId) {
    const { data, error } = await supabase.rpc("world_map", { p_chronicle_id: chronicleId });
    return {
      error,
      data: (data || []).map((row) => ({
        id: row.id,
        chronicle_id: chronicleId,
        title: row.title,
        description: "",
        kind: row.kind,
        subtype_id: row.subtype_id,
        lat: row.lat,
        lng: row.lng,
        inside: row.inside,
        can_place: row.can_place,
        world: true,
      })),
    };
  }

  async function setWorldMapMark({ documentId, lat, lng }) {
    const { error } = await supabase.rpc("world_set_map_mark", {
      p_id: documentId, p_lat: lat ?? null, p_lng: lng ?? null,
    });
    // El nombre del lugar se averigua aparte: el Mapa no lo espera para redibujar.
    if (!error && lat != null && lng != null) void global.ABNShared?.worldService?.namePlace?.(documentId, lat, lng);
    return { error: error || null };
  }

  async function fetchChronicleTerritory(chronicleId, { world = false } = {}) {
    const [configResult, poisResult, zonesResult] = await Promise.all([
      supabase
        .from("chronicle_territories")
        .select("chronicle_id, center_label, center_lat, center_lng, zoom, updated_at")
        .eq("chronicle_id", chronicleId)
        .maybeSingle(),
      world ? fetchWorldMapPois(chronicleId) : supabase
        .from("chronicle_territory_pois")
        .select(
          "id, chronicle_id, created_by_player_id, title, description, kind, visibility, lat, lng, linked_document_type, linked_document_id, created_at, updated_at"
        )
        .eq("chronicle_id", chronicleId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("chronicle_territory_zones")
        .select(
          "id, chronicle_id, created_by_player_id, parent_id, nombre, descripcion, tipo, estado, regente, color, visibility, polygon, created_at, updated_at"
        )
        .eq("chronicle_id", chronicleId)
        .order("updated_at", { ascending: false }),
    ]);

    const pois = poisResult.data || [];
    const zones = zonesResult.data || [];
    const allAuthorIds = [
      ...pois.map((poi) => poi.created_by_player_id),
      ...zones.map((zone) => zone.created_by_player_id),
    ].filter(Boolean);
    const authorIds = [...new Set(allAuthorIds)];
    let authorMap = {};
    if (authorIds.length) {
      const { data: authors, error: authorsError } = await supabase
        .from("players")
        .select("id, name")
        .in("id", authorIds);
      if (authorsError) {
        console.error("chronicle-detail.service.fetchChronicleTerritory.authors:", authorsError);
      } else {
        authorMap = Object.fromEntries((authors || []).map((author) => [author.id, author.name || "—"]));
      }
    }

    return {
      config: configResult.data || null,
      pois: pois.map((poi) => ({
        ...poi,
        author_name: authorMap[poi.created_by_player_id] || "—",
      })),
      zones: zones.map((zone) => ({
        ...zone,
        author_name: authorMap[zone.created_by_player_id] || "—",
      })),
      error: configResult.error || poisResult.error || zonesResult.error || null,
    };
  }

  async function upsertChronicleTerritoryConfig({
    chronicleId,
    playerId,
    centerLabel,
    centerLat,
    centerLng,
    zoom,
  }) {
    const payload = {
      chronicle_id: chronicleId,
      center_label: centerLabel,
      center_lat: centerLat,
      center_lng: centerLng,
      zoom,
      created_by: playerId,
      updated_by: playerId,
    };

    const { data, error } = await supabase
      .from("chronicle_territories")
      .upsert(payload, { onConflict: "chronicle_id" })
      .select("chronicle_id, center_label, center_lat, center_lng, zoom, updated_at")
      .maybeSingle();

    return {
      data: data || null,
      error: error || null,
    };
  }

  async function createChronicleTerritoryPoi({
    chronicleId,
    currentPlayerId,
    title,
    description,
    kind,
    visibility,
    lat,
    lng,
  }) {
    const { data, error } = await supabase
      .from("chronicle_territory_pois")
      .insert({
        chronicle_id: chronicleId,
        created_by_player_id: currentPlayerId,
        title,
        description,
        kind,
        visibility,
        lat,
        lng,
      })
      .select(
        "id, chronicle_id, created_by_player_id, title, description, kind, visibility, lat, lng, linked_document_type, linked_document_id, created_at, updated_at"
      )
      .maybeSingle();

    return {
      data: data || null,
      error: error || null,
    };
  }

  async function updateChronicleTerritoryPoi({
    poiId,
    chronicleId,
    title,
    description,
    kind,
    visibility,
    lat,
    lng,
  }) {
    const { data, error } = await supabase
      .from("chronicle_territory_pois")
      .update({
        title,
        description,
        kind,
        visibility,
        lat,
        lng,
      })
      .eq("id", poiId)
      .eq("chronicle_id", chronicleId)
      .select(
        "id, chronicle_id, created_by_player_id, title, description, kind, visibility, lat, lng, linked_document_type, linked_document_id, created_at, updated_at"
      )
      .maybeSingle();

    return {
      data: data || null,
      error: error || null,
    };
  }

  async function deleteChronicleTerritoryPoi({ poiId, chronicleId }) {
    const { error } = await supabase
      .from("chronicle_territory_pois")
      .delete()
      .eq("id", poiId)
      .eq("chronicle_id", chronicleId);

    return { error: error || null };
  }

  async function createChronicleTerritoryZone({
    chronicleId,
    currentPlayerId,
    nombre,
    descripcion,
    tipo,
    estado,
    regente,
    color,
    visibility,
    polygon,
    parentId,
  }) {
    const { data, error } = await supabase
      .from("chronicle_territory_zones")
      .insert({
        chronicle_id: chronicleId,
        created_by_player_id: currentPlayerId,
        nombre,
        descripcion,
        tipo,
        estado,
        regente,
        color,
        visibility,
        polygon,
        parent_id: parentId || null,
      })
      .select(
        "id, chronicle_id, created_by_player_id, parent_id, nombre, descripcion, tipo, estado, regente, color, visibility, polygon, created_at, updated_at"
      )
      .maybeSingle();

    return {
      data: data || null,
      error: error || null,
    };
  }

  async function updateChronicleTerritoryZone({
    zoneId,
    chronicleId,
    nombre,
    descripcion,
    tipo,
    estado,
    regente,
    color,
    visibility,
    polygon,
    parentId,
  }) {
    const { data, error } = await supabase
      .from("chronicle_territory_zones")
      .update({
        nombre,
        descripcion,
        tipo,
        estado,
        regente,
        color,
        visibility,
        polygon,
        parent_id: parentId !== undefined ? (parentId || null) : undefined,
      })
      .eq("id", zoneId)
      .eq("chronicle_id", chronicleId)
      .select(
        "id, chronicle_id, created_by_player_id, parent_id, nombre, descripcion, tipo, estado, regente, color, visibility, polygon, created_at, updated_at"
      )
      .maybeSingle();

    return {
      data: data || null,
      error: error || null,
    };
  }

  async function deleteChronicleTerritoryZone({ zoneId, chronicleId }) {
    const { error } = await supabase
      .from("chronicle_territory_zones")
      .delete()
      .eq("id", zoneId)
      .eq("chronicle_id", chronicleId);

    return { error: error || null };
  }

  function subscribeChronicleTerritory({ chronicleId, onChange }) {
    if (!chronicleId || !global.supabase) return null;
    return global.supabase
      .channel(`chronicle-territory-${chronicleId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "chronicle_territories",
          filter: `chronicle_id=eq.${chronicleId}`,
        },
        () => {
          if (typeof onChange === "function") onChange();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "chronicle_territory_pois",
          filter: `chronicle_id=eq.${chronicleId}`,
        },
        () => {
          if (typeof onChange === "function") onChange();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "world_map_marks",
          filter: `chronicle_id=eq.${chronicleId}`,
        },
        () => {
          if (typeof onChange === "function") onChange();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "chronicle_territory_zones",
          filter: `chronicle_id=eq.${chronicleId}`,
        },
        () => {
          if (typeof onChange === "function") onChange();
        }
      )
      .subscribe();
  }

  function unsubscribeChannel(channel) {
    if (!channel) return;
    try {
      channel.unsubscribe?.();
    } catch (_e) {}
    try {
      global.supabase?.removeChannel?.(channel);
    } catch (_e) {}
  }

  async function fetchEncountersForChronicle({ chronicleId, isNarrator }) {
    let query = supabase
      .from("encounters")
      .select("id, user_id, name, status, created_at, scene:map_scenes!inner(id)")
      .eq("chronicle_id", chronicleId)
      .order("created_at", { ascending: false });

    if (!isNarrator) {
      query = query.in("status", ["in_game"]);
    }

    const { data, error } = await query;
    return {
      data: (data || []).map(({ scene, ...encounter }) => ({
        ...encounter,
        sceneId: (Array.isArray(scene) ? scene[0] : scene)?.id ?? null,
      })).filter((row) => row.sceneId),
      error: error || null,
    };
  }

  async function createEncounter({ chronicleId, name }) {
    const result = await global.ABNShared.mapEncounters.create(chronicleId, name);
    if (!result.error) cacheInvalidate(`chronicle-detail:dashboard:${chronicleId}`);
    return result;
  }

  async function updateEncounterStatus({ encounterId, status }) {
    return global.ABNShared.mapEncounters.setStatus(encounterId, status);
  }

  async function deleteArchivedEncounter({ encounterId }) {
    const baseUrl = String(global.ABN_SUPABASE_URL || global.supabase?.supabaseUrl || "").trim();
    if (!baseUrl || !encounterId || typeof global.abnGetSession !== "function") {
      return { data: null, error: new Error("No se pudo preparar el borrado del encuentro.") };
    }

    const {
      data: { session },
    } = await global.abnGetSession();
    if (!session?.access_token) {
      return { data: null, error: new Error("La sesión no está activa.") };
    }

    let response = null;
    try {
      response = await fetch(new URL("/functions/v1/delete-archived-encounter", `${baseUrl}/`).toString(), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({ encounterId }),
      });
    } catch (error) {
      return { data: null, error };
    }
    const data = await response.json().catch(() => null);

    return {
      data: data || null,
      error: response.ok || data?.error ? null : new Error("No se pudo eliminar el encuentro."),
    };
  }

  async function listChronicleStorageItems(chronicleId) {
    const { data, error } = await supabase.rpc("list_chronicle_storage_items", {
      p_chronicle_id: chronicleId,
    });
    // La RPC de almacenamiento también devuelve fondos de encuentros retirados.
    if (error || !data?.some((item) => item.item_type === "encounter")) {
      return { data: data || [], error: error || null };
    }
    const scenes = await supabase.from("map_scenes").select("encounter_id").eq("chronicle_id", chronicleId);
    if (scenes.error) return { data: [], error: scenes.error };
    const visible = new Set(scenes.data.map((scene) => scene.encounter_id));
    return {
      data: data.filter((item) => item.item_type !== "encounter" || visible.has(item.item_id)),
      error: null,
    };
  }

  async function deleteChronicleStorageItem({ chronicleId, itemType, itemId }) {
    const baseUrl = String(global.ABN_SUPABASE_URL || global.supabase?.supabaseUrl || "").trim();
    if (
      !baseUrl ||
      !chronicleId ||
      !itemType ||
      !itemId ||
      typeof global.abnGetSession !== "function"
    ) {
      return { data: null, error: new Error("No se pudo preparar el borrado.") };
    }

    const {
      data: { session },
    } = await global.abnGetSession();
    if (!session?.access_token) {
      return { data: null, error: new Error("La sesión no está activa.") };
    }

    let response = null;
    try {
      response = await fetch(new URL("/functions/v1/delete-chronicle-storage-item", `${baseUrl}/`).toString(), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({ chronicleId, itemType, itemId }),
      });
    } catch (error) {
      return { data: null, error };
    }
    const data = await response.json().catch(() => null);

    return {
      data: data || null,
      error: response.ok || data?.error ? null : new Error("No se pudo borrar el elemento."),
    };
  }

  async function getChronicleStorageQuota(chronicleId) {
    return cacheGet(
      `chronicle-detail:storage:${chronicleId}`,
      async () => {
        const { data, error } = await supabase.rpc("check_chronicle_storage_quota", {
          p_chronicle_id: chronicleId,
          p_incoming_bytes: 0,
        });
        return {
          data: data || null,
          error: error || null,
        };
      },
      { ttl: DASHBOARD_CACHE_TTL },
    );
  }

  ns.service = {
    getSession,
    getCurrentPlayerByUserId,
    getChronicleById,
    getParticipation,
    getPlayerNameById,
    invalidateChronicleCaches,
    updateChronicle,
    regenerateInviteCode,
    removeBannerFileByUrl,
    uploadBannerFile,
    fetchDashboardData,
    fetchChronicleTerritory,
    upsertChronicleTerritoryConfig,
    createChronicleTerritoryPoi,
    updateChronicleTerritoryPoi,
    deleteChronicleTerritoryPoi,
    setWorldMapMark,
    createChronicleTerritoryZone,
    updateChronicleTerritoryZone,
    deleteChronicleTerritoryZone,
    subscribeChronicleTerritory,
    unsubscribeChannel,
    fetchEncountersForChronicle,
    createEncounter,
    updateEncounterStatus,
    deleteArchivedEncounter,
    listChronicleStorageItems,
    deleteChronicleStorageItem,
    getChronicleStorageQuota,
  };
})(window);
