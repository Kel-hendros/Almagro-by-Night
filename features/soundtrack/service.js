/**
 * Soundtrack service - Supabase Realtime channels (no tables).
 *   soundtrack-<chronicleId>            Presence + broadcast (state, sync-request)
 *   soundtrack-<chronicleId>-p-<player> Broadcast (personal layer)
 */
(function initSoundtrackService(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  function sb() {
    return global.supabase;
  }

  function bandChannelName(chronicleId) {
    return "soundtrack-" + chronicleId;
  }

  function personalChannelName(chronicleId, playerId) {
    return "soundtrack-" + chronicleId + "-p-" + playerId;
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
   * Subscribe to a chronicle's band channel.
   * @param {string} chronicleId
   * @param {string} presenceKey - player id
   * @param {Object} handlers - { onPresence(entries), onState(payload), onSyncRequest() }
   */
  function subscribeBand(chronicleId, presenceKey, handlers) {
    var channel = sb().channel(bandChannelName(chronicleId), {
      config: {
        broadcast: { self: false },
        presence: { key: presenceKey },
      },
    });

    channel
      .on("presence", { event: "sync" }, function () {
        if (handlers.onPresence) handlers.onPresence(flattenPresence(channel));
      })
      .on("broadcast", { event: "soundtrack-state" }, function (msg) {
        if (handlers.onState) handlers.onState(msg.payload || {});
      })
      .on("broadcast", { event: "soundtrack-sync-request" }, function () {
        if (handlers.onSyncRequest) handlers.onSyncRequest();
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

  function sendState(channel, state) {
    if (!channel) return;
    channel.send({
      type: "broadcast",
      event: "soundtrack-state",
      payload: state,
    });
  }

  function sendSyncRequest(channel) {
    if (!channel) return;
    channel.send({
      type: "broadcast",
      event: "soundtrack-sync-request",
      payload: {},
    });
  }

  /** Open a personal-layer channel. onLayer is optional (receivers only). */
  function openPersonal(chronicleId, playerId, onLayer) {
    var channel = sb().channel(personalChannelName(chronicleId, playerId), {
      config: { broadcast: { self: false } },
    });
    if (onLayer) {
      channel.on("broadcast", { event: "soundtrack-personal" }, function (msg) {
        onLayer(msg.payload || {});
      });
    }
    channel.subscribe();
    return channel;
  }

  function sendPersonal(channel, payload) {
    if (!channel) return;
    channel.send({
      type: "broadcast",
      event: "soundtrack-personal",
      payload: payload,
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
    subscribeBand: subscribeBand,
    track: track,
    untrack: untrack,
    sendState: sendState,
    sendSyncRequest: sendSyncRequest,
    openPersonal: openPersonal,
    sendPersonal: sendPersonal,
    removeChannel: removeChannel,
  };
})(window);
