(function initMapEncounters(global) {
  const shared = (global.ABNShared = global.ABNShared || {});

  async function create(chronicleId, name) {
    return global.supabase.rpc("create_map_encounter", {
      p_chronicle_id: chronicleId,
      p_name: name,
    });
  }

  async function setStatus(encounterId, status) {
    return global.supabase.rpc("set_map_encounter_status", {
      p_encounter_id: encounterId,
      p_status: status,
    });
  }

  function rename(encounterId, name) {
    return global.supabase.rpc("rename_map_encounter", {
      p_encounter_id: encounterId,
      p_name: name,
    });
  }

  // Leemos la iniciativa que ya comparte la ficha. Al reconectar recuperamos
  // también los cambios que no llegaron por el canal.
  function watchTurns(encounterId, render) {
    const client = global.supabase;
    let revision = 0;
    let disposed = false;
    async function refresh() {
      const mine = ++revision;
      const { data, error } = await client.from("encounters")
        .select("data").eq("id", encounterId).maybeSingle();
      if (disposed || mine !== revision) return;
      render(data?.data, error);
    }
    const channel = client.channel("map-turns:" + encounterId)
      .on("postgres_changes", {
        schema: "public", table: "encounters", event: "UPDATE", filter: "id=eq." + encounterId,
      }, ({ new: row }) => {
        if (disposed) return;
        revision++;
        render(row.data);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void refresh();
      });
    void refresh();
    return () => {
      disposed = true;
      void client.removeChannel(channel);
    };
  }

  // El aviso de la hoja y los enlaces guardados conocen el encuentro, no la escena.
  async function resolveRoute(params) {
    const encounterId = params.get("id");
    if (!encounterId) return null;
    const { data, error } = await global.supabase
      .from("map_scenes")
      .select("id, chronicle_id")
      .eq("encounter_id", encounterId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const query = new URLSearchParams({ id: data.id, chronicle: data.chronicle_id });
    if (params.get("embed") === "true") query.set("embed", "true");
    return "map-scene?" + query;
  }

  function statusError(error) {
    return error?.code === "23505"
      ? "Ya hay un encuentro en juego en esta crónica. Cambiá su estado primero."
      : "No se pudo actualizar el estado del encuentro.";
  }

  // Los avisos nunca conceden acceso. Releer la lista o la escena con RLS,
  // también tras reconectar y al volver a la pestaña.
  function watch(chronicleId, refresh) {
    const client = global.supabase;
    let disposed = false;
    let channel;
    let timer;
    const check = () => {
      if (!disposed) void refresh();
    };
    function fallback() {
      if (!disposed && !timer) timer = global.setInterval(check, 10000);
    }
    async function connect() {
      await client.realtime.setAuth();
      if (disposed) return;
      channel = client.channel("mesa:" + chronicleId, { config: { private: true } });
      channel.on("broadcast", { event: "changed" }, check).subscribe((status) => {
        if (status === "SUBSCRIBED") {
          global.clearInterval(timer);
          timer = null;
          check();
        } else fallback();
      });
    }
    global.addEventListener("focus", check);
    connect().catch(fallback);
    return () => {
      disposed = true;
      global.removeEventListener("focus", check);
      global.clearInterval(timer);
      if (channel) void client.removeChannel(channel);
    };
  }

  // Quien dirige una ficha controla también sus seguidores visibles. Las acciones
  // extra no agregan dueños. No atravesar un vínculo oculto ni seguir un ciclo.
  function controlledFollowers(instances, ownsSheet) {
    const children = new Map(), stack = [], visited = new Set(), controlled = new Set();
    for (const item of instances) {
      if (item.visible === false || item.isExtraAction || item.extraActionSourceInstanceId) continue;
      if (item.isPC && item.characterSheetId && ownsSheet(item.characterSheetId)) stack.push(item);
      if (!item.followsId) continue;
      if (!children.has(item.followsId)) children.set(item.followsId, []);
      children.get(item.followsId).push(item);
    }
    while (stack.length) {
      const item = stack.pop();
      if (visited.has(item.id)) continue;
      visited.add(item.id);
      for (const follower of children.get(item.id) || []) {
        controlled.add(follower.id);
        stack.push(follower);
      }
    }
    return controlled;
  }

  shared.mapEncounters = { controlledFollowers, create, rename, setStatus, watchTurns, resolveRoute, statusError, watch };
})(window);
