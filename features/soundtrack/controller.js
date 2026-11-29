/**
 * Soundtrack controller - global state (player side + narrator side).
 * Connected once per login from router.js; keeps playing across screens.
 * Nothing is persisted in the database: Presence says which bands are live,
 * Broadcast carries { preset, tension, playing }.
 */
(function initSoundtrackController(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var LS_SELECTED = "abnSoundtrackSelected";
  var LS_VOLUME = "abnSoundtrackVolume";

  var state = {
    connected: false,
    playerId: null,
    playerName: "",
    bands: {}, // chronicleId -> band
    selectedId: null,
    joined: false,
    volume: 0.8,
    layer: "", // personal layer received for the selected band
    trackedId: null,
  };

  // Narrator side: chronicleId -> { startedAt, seq, state, layers, personal, lastSent }
  var narrator = {};
  var listeners = [];
  var personalChannel = null;
  var personalSeq = 0;
  var trackTimer = null;

  function notify() {
    listeners.slice().forEach(function (cb) {
      try {
        cb(getSnapshot());
      } catch (e) {
        console.warn("ABNSoundtrack: listener error", e);
      }
    });
  }

  function onChange(cb) {
    listeners.push(cb);
    return function () {
      listeners = listeners.filter(function (l) {
        return l !== cb;
      });
    };
  }

  function liveBands() {
    return Object.keys(state.bands)
      .map(function (id) {
        return state.bands[id];
      })
      .filter(function (b) {
        return b.live;
      });
  }

  function getSnapshot() {
    var live = liveBands().map(function (b) {
      return { chronicleId: b.chronicleId, name: b.name, role: b.role };
    });
    var sel = state.bands[state.selectedId] || null;
    return {
      connected: state.connected,
      bands: live,
      selectedId: sel && sel.live ? state.selectedId : null,
      joined: state.joined,
      volume: state.volume,
      layer: state.layer,
      playerId: state.playerId,
    };
  }

  function getBand(chronicleId) {
    return state.bands[chronicleId] || null;
  }

  function getNarratorState(chronicleId) {
    var n = narrator[chronicleId];
    if (!n) return null;
    return {
      startedAt: n.startedAt,
      preset: n.state.preset,
      tension: n.state.tension,
      playing: n.state.playing,
      layers: Object.assign({}, n.layers),
    };
  }

  function getPlayers(chronicleId) {
    var b = state.bands[chronicleId];
    return b ? b.players.slice() : [];
  }

  // ---- Applying audio ---------------------------------------------------

  function applyCurrent() {
    var band = state.bands[state.selectedId];
    if (state.joined && band && band.live && band.state) {
      ns.engine.apply({
        preset: band.state.preset,
        tension: band.state.tension,
        playing: band.state.playing,
        layer: state.layer,
      });
    } else {
      ns.engine.stop();
    }
  }

  // ---- Player presence --------------------------------------------------

  function presencePayload() {
    var band = state.bands[state.selectedId];
    var playing = !!(state.joined && band && band.state && band.state.playing);
    return {
      playerId: state.playerId,
      name: state.playerName,
      role: "player",
      joined: state.joined,
      volume: Math.round(state.volume * 100) / 100,
      nowPlaying: playing ? band.state.preset : "",
      personalLayer: state.layer || "",
    };
  }

  function syncPresence() {
    // Players only publish presence on the band they selected (never on their
    // own narrated band: there the narrator presence entry is used).
    var wantId = state.selectedId;
    var wantBand = state.bands[wantId];
    if (!wantBand || wantBand.role === "narrator") wantId = null;

    if (state.trackedId && state.trackedId !== wantId) {
      var old = state.bands[state.trackedId];
      if (old) ns.service.untrack(old.channel);
      state.trackedId = null;
    }
    if (wantId) {
      state.trackedId = wantId;
      ns.service.track(wantBand.channel, presencePayload());
    }
  }

  function scheduleTrack() {
    if (trackTimer) clearTimeout(trackTimer);
    trackTimer = setTimeout(function () {
      trackTimer = null;
      syncPresence();
    }, 250);
  }

  // ---- Personal layer (received) ---------------------------------------

  function closePersonal() {
    if (personalChannel) ns.service.removeChannel(personalChannel);
    personalChannel = null;
    personalSeq = 0;
    state.layer = "";
  }

  function openPersonalForSelected() {
    closePersonal();
    var band = state.bands[state.selectedId];
    if (!band || band.role === "narrator" || !state.playerId) return;
    personalChannel = ns.service.openPersonal(
      band.chronicleId,
      state.playerId,
      function (payload) {
        if (typeof payload.seq === "number" && payload.seq < personalSeq) return;
        personalSeq = payload.seq || personalSeq;
        state.layer = payload.layer || "";
        applyCurrent();
        scheduleTrack();
        notify();
      },
    );
  }

  // ---- Selection --------------------------------------------------------

  function selectBand(chronicleId, opts) {
    opts = opts || {};
    if (state.selectedId === chronicleId) return;
    var wasJoined = state.joined;
    state.selectedId = chronicleId;
    if (chronicleId) {
      try {
        localStorage.setItem(LS_SELECTED, chronicleId);
      } catch (_e) {}
    }
    openPersonalForSelected();
    syncPresence();
    // Switching band leaves the previous one and enters the new one.
    var band = state.bands[chronicleId];
    if (wasJoined && band && band.live) {
      if (band.state) applyCurrent();
      else ns.engine.stop();
      if (band.role !== "narrator") ns.service.sendSyncRequest(band.channel);
    } else {
      state.joined = false;
      applyCurrent();
    }
    notify();
  }

  function reconcileSelection() {
    var live = liveBands();
    var current = state.bands[state.selectedId];
    if (current && current.live) return;
    var stored = null;
    try {
      stored = localStorage.getItem(LS_SELECTED);
    } catch (_e) {}
    var pick =
      live.filter(function (b) {
        return b.chronicleId === stored;
      })[0] || live[0] || null;
    var wasJoined = state.joined;
    state.joined = false; // previous band is gone: leave it
    if (pick) {
      state.selectedId = null;
      selectBand(pick.chronicleId);
    } else {
      state.selectedId = null;
      closePersonal();
      syncPresence();
      if (wasJoined) ns.engine.stop();
    }
  }

  // ---- Join / pause -----------------------------------------------------

  async function join() {
    var band = state.bands[state.selectedId];
    if (!band || !band.live) return;
    state.joined = true;
    notify();
    try {
      ns.engine.setVolume(state.volume);
      await ns.engine.load();
    } catch (e) {
      console.warn("ABNSoundtrack: no se pudo iniciar el audio", e);
      state.joined = false;
      notify();
      return;
    }
    if (!state.joined) return;
    ns.engine.setVolume(state.volume);
    applyCurrent();
    if (band.role !== "narrator") ns.service.sendSyncRequest(band.channel);
    scheduleTrack();
    notify();
  }

  function pause() {
    state.joined = false;
    ns.engine.stop();
    scheduleTrack();
    notify();
  }

  function setVolume(v) {
    state.volume = Math.max(0, Math.min(1, Number(v) || 0));
    try {
      localStorage.setItem(LS_VOLUME, String(state.volume));
    } catch (_e) {}
    ns.engine.setVolume(state.volume);
    scheduleTrack();
    notify();
  }

  // ---- Band channel handlers -------------------------------------------

  function onPresence(chronicleId, entries) {
    var band = state.bands[chronicleId];
    if (!band) return;

    var narrators = entries.filter(function (e) {
      return e && e.role === "narrator" && e.live;
    });
    narrators.sort(function (a, b) {
      return (b.startedAt || 0) - (a.startedAt || 0);
    });
    var top = narrators[0] || null;
    var wasLive = band.live;
    var prevStarted = band.startedAt;

    band.live = !!top;
    band.startedAt = top ? top.startedAt : null;
    band.name = (top && top.chronicleName) || band.name;
    band.players = entries.filter(function (e) {
      return e && e.role === "player";
    });

    if (!top || (prevStarted && prevStarted !== band.startedAt)) {
      band.state = null;
      band.lastSeq = 0;
    }

    // Two narrator tabs: the most recent launch wins.
    var mine = narrator[chronicleId];
    if (mine && top && top.startedAt > mine.startedAt) {
      endBand(chronicleId, { silent: true });
    }

    if (wasLive !== band.live) {
      if (!band.live && state.selectedId === chronicleId && state.joined) {
        state.joined = false;
        ns.engine.stop();
      }
      reconcileSelection();
    } else if (band.live && !state.selectedId) {
      reconcileSelection();
    }

    // Self-healing for personal layers assigned by the narrator.
    if (mine && narrator[chronicleId]) reconcileLayers(chronicleId);

    notify();
  }

  function onState(chronicleId, payload) {
    var band = state.bands[chronicleId];
    if (!band) return;
    if (band.startedAt && payload.startedAt && payload.startedAt < band.startedAt) return;
    if (
      band.state &&
      payload.startedAt === band.state.startedAt &&
      typeof payload.seq === "number" &&
      payload.seq < band.lastSeq
    ) {
      return;
    }
    band.lastSeq = payload.seq || 0;
    band.state = {
      preset: payload.preset,
      tension: payload.tension,
      playing: !!payload.playing,
      startedAt: payload.startedAt,
    };
    if (chronicleId === state.selectedId) {
      applyCurrent();
      scheduleTrack();
    }
    notify();
  }

  function onSyncRequest(chronicleId) {
    var n = narrator[chronicleId];
    if (!n) return;
    broadcastState(chronicleId);
  }

  // ---- Narrator side ----------------------------------------------------

  function broadcastState(chronicleId) {
    var n = narrator[chronicleId];
    var band = state.bands[chronicleId];
    if (!n || !band) return;
    ns.service.sendState(band.channel, {
      seq: n.seq,
      preset: n.state.preset,
      tension: n.state.tension,
      playing: n.state.playing,
      startedAt: n.startedAt,
      sentAt: Date.now(),
    });
  }

  function applyNarratorLocal(chronicleId) {
    var n = narrator[chronicleId];
    var band = state.bands[chronicleId];
    if (!n || !band) return;
    band.state = {
      preset: n.state.preset,
      tension: n.state.tension,
      playing: n.state.playing,
      startedAt: n.startedAt,
    };
    band.lastSeq = n.seq;
    if (chronicleId === state.selectedId) applyCurrent();
  }

  async function launchBand(chronicleId) {
    var band = state.bands[chronicleId];
    if (!band || band.role !== "narrator" || narrator[chronicleId]) return;
    var startedAt = Date.now();
    narrator[chronicleId] = {
      startedAt: startedAt,
      seq: startedAt,
      state: { preset: ns.presets.PIECES[0].id, tension: 0.3, playing: true },
      layers: {},
      personal: {},
      lastSent: {},
    };
    ns.service.track(band.channel, {
      playerId: state.playerId,
      role: "narrator",
      live: true,
      chronicleName: band.name,
      startedAt: startedAt,
    });

    // Narrator hears the band too: local state + join (this is a user click).
    band.live = true;
    band.startedAt = startedAt;
    applyNarratorLocal(chronicleId);
    state.joined = false;
    state.selectedId = null;
    selectBand(chronicleId);
    await join();
    broadcastState(chronicleId);

    try {
      await global.ABNNotifications?.controller?.pushNotification({
        chronicleId: chronicleId,
        type: "soundtrack",
        title: "El Narrador lanzo la banda de sonido de " + band.name,
        icon: "music",
        metadata: { chronicleId: chronicleId },
      });
    } catch (e) {
      console.warn("ABNSoundtrack: notification error", e);
    }
    notify();
  }

  function endBand(chronicleId, opts) {
    opts = opts || {};
    var n = narrator[chronicleId];
    var band = state.bands[chronicleId];
    if (!n || !band) return;
    if (!opts.silent) {
      n.seq += 1;
      n.state.playing = false;
      broadcastState(chronicleId);
    }
    Object.keys(n.personal).forEach(function (pid) {
      ns.service.removeChannel(n.personal[pid]);
    });
    delete narrator[chronicleId];
    // Untrack only affects this tab's presence entry (a winning tab uses its
    // own channel). Local band state is refreshed by the presence sync.
    ns.service.untrack(band.channel);
    notify();
  }

  function setNarratorState(chronicleId, partial) {
    var n = narrator[chronicleId];
    if (!n) return;
    if (partial.preset !== undefined) n.state.preset = partial.preset;
    if (partial.tension !== undefined) {
      n.state.tension = Math.max(0, Math.min(1, Number(partial.tension) || 0));
    }
    if (partial.playing !== undefined) n.state.playing = !!partial.playing;
    n.seq += 1;
    applyNarratorLocal(chronicleId);
    broadcastState(chronicleId);
    notify();
  }

  function sendLayer(chronicleId, playerId) {
    var n = narrator[chronicleId];
    if (!n) return;
    if (!n.personal[playerId]) {
      n.personal[playerId] = ns.service.openPersonal(chronicleId, playerId, null);
    }
    n.lastSent[playerId] = Date.now();
    ns.service.sendPersonal(n.personal[playerId], {
      seq: Date.now(),
      layer: n.layers[playerId] || "",
    });
  }

  function setPersonalLayer(chronicleId, playerId, layer) {
    var n = narrator[chronicleId];
    if (!n) return;
    n.layers[playerId] = layer || "";
    sendLayer(chronicleId, playerId);
    notify();
  }

  function reconcileLayers(chronicleId) {
    var n = narrator[chronicleId];
    var band = state.bands[chronicleId];
    if (!n || !band) return;
    band.players.forEach(function (p) {
      var want = n.layers[p.playerId] || "";
      var has = p.personalLayer || "";
      var last = n.lastSent[p.playerId] || 0;
      if (want !== has && Date.now() - last > 3000) sendLayer(chronicleId, p.playerId);
    });
  }

  // ---- Lifecycle --------------------------------------------------------

  async function connect() {
    if (state.connected) return;
    var playerId = await global.ABNPlayer?.getId();
    if (!playerId) return;
    state.connected = true;
    state.playerId = playerId;

    try {
      var vol = parseFloat(localStorage.getItem(LS_VOLUME));
      if (isFinite(vol)) state.volume = Math.max(0, Math.min(1, vol));
    } catch (_e) {}

    try {
      var res = await global.supabase
        .from("players")
        .select("name")
        .eq("id", playerId)
        .maybeSingle();
      state.playerName = res.data?.name || "";
    } catch (_e) {}

    var chronicles = [];
    try {
      chronicles = await global.ABNChronicles.service.fetchChroniclesForPlayer(playerId);
    } catch (e) {
      console.warn("ABNSoundtrack: fetch chronicles error", e);
    }
    if (!state.connected) return;

    chronicles.forEach(function (c) {
      if (!c || c.status === "archived" || state.bands[c.id]) return;
      var band = {
        chronicleId: c.id,
        name: c.name,
        role: c.role === "narrator" || c.creator_id === playerId ? "narrator" : "player",
        channel: null,
        live: false,
        startedAt: null,
        state: null,
        lastSeq: 0,
        players: [],
      };
      band.channel = ns.service.subscribeBand(c.id, playerId, {
        onPresence: function (entries) {
          onPresence(c.id, entries);
        },
        onState: function (payload) {
          onState(c.id, payload);
        },
        onSyncRequest: function () {
          onSyncRequest(c.id);
        },
      });
      state.bands[c.id] = band;
    });
    notify();
  }

  function disconnect() {
    if (trackTimer) clearTimeout(trackTimer);
    trackTimer = null;
    Object.keys(narrator).forEach(function (cid) {
      endBand(cid);
    });
    ns.engine.stop();
    closePersonal();
    Object.keys(state.bands).forEach(function (id) {
      ns.service.removeChannel(state.bands[id].channel);
    });
    state.bands = {};
    state.selectedId = null;
    state.trackedId = null;
    state.joined = false;
    state.connected = false;
    state.playerId = null;
    notify();
  }

  ns.controller = {
    connect: connect,
    disconnect: disconnect,
    onChange: onChange,
    getSnapshot: getSnapshot,
    getBand: getBand,
    getPlayers: getPlayers,
    getNarratorState: getNarratorState,
    selectBand: selectBand,
    join: join,
    pause: pause,
    setVolume: setVolume,
    launchBand: launchBand,
    endBand: endBand,
    setNarratorState: setNarratorState,
    setPersonalLayer: setPersonalLayer,
  };
})(window);
