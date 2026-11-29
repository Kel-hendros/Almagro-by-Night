/**
 * Soundtrack service - Supabase access.
 *   Tables: chronicle_soundtracks, chronicle_soundtrack_layers (realtime),
 *           chronicle_scores (narrators only, not realtime).
 *   RPCs:   soundtrack_launch, soundtrack_end, soundtrack_play.
 *   Realtime: one postgres_changes channel per user (RLS decides what
 *             arrives) + one Presence channel per chronicle.
 */
(function initSoundtrackService(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  function sb() {
    return global.supabase;
  }

  function must(res) {
    if (res.error) throw res.error;
    return res.data;
  }

  // ---- Reads ------------------------------------------------------------

  async function fetchLiveBands() {
    return must(
      await sb().from("chronicle_soundtracks").select("*").eq("live", true),
    ) || [];
  }

  async function fetchLayers(chronicleIds) {
    if (!chronicleIds || !chronicleIds.length) return [];
    return must(
      await sb()
        .from("chronicle_soundtrack_layers")
        .select("*")
        .in("chronicle_id", chronicleIds)
        .eq("loop", true) // "once" rows are only reacted to when they arrive live
        .order("started_at", { ascending: true }),
    ) || [];
  }

  async function fetchPlayerName(playerId) {
    var res = await sb().from("players").select("name").eq("id", playerId).maybeSingle();
    return (res.data && res.data.name) || "";
  }

  async function fetchParticipants(chronicleId) {
    var map = await global.ABNChronicles.service.fetchParticipantsByChronicleIds([chronicleId]);
    return (map[chronicleId] || []).map(function (p) {
      return {
        playerId: p.player_id,
        role: p.role,
        name: (p.player && p.player.name) || "Jugador",
      };
    });
  }

  // ---- Narrator actions (bands and layers) -------------------------------

  async function launch(chronicleId) {
    return must(await sb().rpc("soundtrack_launch", { p_chronicle_id: chronicleId }));
  }

  async function end(chronicleId) {
    must(await sb().rpc("soundtrack_end", { p_chronicle_id: chronicleId }));
  }

  async function setPlaying(chronicleId, playing, playerId) {
    must(
      await sb()
        .from("chronicle_soundtracks")
        .update({ playing: !!playing, updated_by: playerId || null })
        .eq("chronicle_id", chronicleId),
    );
  }

  async function play(chronicleId, scoreId, targetPlayerId, loop) {
    return must(
      await sb().rpc("soundtrack_play", {
        p_chronicle_id: chronicleId,
        p_score_id: scoreId,
        p_target_player_id: targetPlayerId || null,
        p_loop: loop !== false,
      }),
    );
  }

  async function setLayerVolume(layerId, volume) {
    must(
      await sb()
        .from("chronicle_soundtrack_layers")
        .update({ volume: Math.max(0, Math.min(1, Number(volume) || 0)) })
        .eq("id", layerId),
    );
  }

  async function deleteLayer(layerId) {
    must(await sb().from("chronicle_soundtrack_layers").delete().eq("id", layerId));
  }

  /** Remove the music of one destination (null = general). */
  async function deleteMusic(chronicleId, targetPlayerId) {
    var q = sb()
      .from("chronicle_soundtrack_layers")
      .delete()
      .eq("chronicle_id", chronicleId)
      .eq("type", "music");
    q = targetPlayerId ? q.eq("target_player_id", targetPlayerId) : q.is("target_player_id", null);
    must(await q);
  }

  /** Silence: remove ALL music of the chronicle (general and personal). */
  async function deleteAllMusic(chronicleId) {
    must(
      await sb()
        .from("chronicle_soundtrack_layers")
        .delete()
        .eq("chronicle_id", chronicleId)
        .eq("type", "music"),
    );
  }

  // ---- Scores repository --------------------------------------------------

  async function fetchScores(chronicleId) {
    return must(
      await sb()
        .from("chronicle_scores")
        .select("*")
        .eq("chronicle_id", chronicleId)
        .order("created_at", { ascending: true }),
    ) || [];
  }

  async function createScore(chronicleId, fields) {
    var row = Object.assign({}, fields, { chronicle_id: chronicleId });
    return must(await sb().from("chronicle_scores").insert(row).select().single());
  }

  async function updateScore(scoreId, fields) {
    return must(
      await sb().from("chronicle_scores").update(fields).eq("id", scoreId).select().single(),
    );
  }

  async function deleteScore(scoreId) {
    must(await sb().from("chronicle_scores").delete().eq("id", scoreId));
  }

  // ---- Realtime -----------------------------------------------------------

  /**
   * One channel for the user: soundtrack and layer changes (RLS filters).
   * handlers: { onBand(payload), onLayer(payload), onStatus(status) }
   */
  function subscribeRows(handlers) {
    var channel = sb().channel("soundtrack-db");
    channel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chronicle_soundtracks" },
        function (payload) {
          if (handlers.onBand) handlers.onBand(payload);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chronicle_soundtrack_layers" },
        function (payload) {
          if (handlers.onLayer) handlers.onLayer(payload);
        },
      )
      .subscribe(function (status) {
        if (handlers.onStatus) handlers.onStatus(status);
      });
    return channel;
  }

  function flattenPresence(channel) {
    var out = [];
    var state = channel.presenceState() || {};
    Object.keys(state).forEach(function (key) {
      (state[key] || []).forEach(function (meta) {
        out.push(meta);
      });
    });
    return out;
  }

  /**
   * Presence-only channel of a chronicle's band.
   * handlers: { onPresence(entries), onStatus(status) }
   */
  function openPresence(chronicleId, presenceKey, handlers) {
    var channel = sb().channel("soundtrack-" + chronicleId, {
      config: { presence: { key: presenceKey } },
    });
    channel
      .on("presence", { event: "sync" }, function () {
        if (handlers.onPresence) handlers.onPresence(flattenPresence(channel));
      })
      .subscribe(function (status) {
        if (handlers.onStatus) handlers.onStatus(status);
      });
    return channel;
  }

  function track(channel, payload) {
    if (!channel) return Promise.resolve();
    return channel.track(payload).catch(function (e) {
      console.warn("ABNSoundtrack: track error", e);
    });
  }

  function untrack(channel) {
    if (!channel) return Promise.resolve();
    return channel.untrack().catch(function (e) {
      console.warn("ABNSoundtrack: untrack error", e);
    });
  }

  function removeChannel(channel) {
    if (!channel) return;
    try {
      sb().removeChannel(channel);
    } catch (e) {
      console.warn("ABNSoundtrack: removeChannel error", e);
    }
  }

  ns.service = {
    fetchLiveBands: fetchLiveBands,
    fetchLayers: fetchLayers,
    fetchPlayerName: fetchPlayerName,
    fetchParticipants: fetchParticipants,
    launch: launch,
    end: end,
    setPlaying: setPlaying,
    play: play,
    setLayerVolume: setLayerVolume,
    deleteLayer: deleteLayer,
    deleteMusic: deleteMusic,
    deleteAllMusic: deleteAllMusic,
    fetchScores: fetchScores,
    createScore: createScore,
    updateScore: updateScore,
    deleteScore: deleteScore,
    subscribeRows: subscribeRows,
    openPresence: openPresence,
    track: track,
    untrack: untrack,
    removeChannel: removeChannel,
  };
})(window);
