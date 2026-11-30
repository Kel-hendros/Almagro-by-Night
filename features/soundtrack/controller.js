/**
 * Soundtrack controller - global state (listener side + narrator side).
 * Connected once per login from router.js; keeps playing across screens.
 *
 * The truth lives in the database (chronicle_soundtracks +
 * chronicle_soundtrack_layers, RLS-filtered, via Realtime postgres_changes).
 * Each browser computes locally what it must hear from the rows it receives.
 * Presence (channel soundtrack-<chronicleId>) only says who is listening.
 */
(function initSoundtrackController(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var LS_SELECTED = "abnSoundtrackSelected";
  var LS_VOLUME = "abnSoundtrackVolume";
  var STALE_MS = 12 * 3600 * 1000;
  var APPLY_DEBOUNCE_MS = 80;
  var TRACK_DEBOUNCE_MS = 250;
  var VOLUME_WRITE_MS = 150;
  var LOCAL_VOLUME_HOLD_MS = 600;
  var TOMBSTONE_MS = 60 * 1000;
  var PERIODIC_REFRESH_MS = 5 * 60 * 1000;
  var SUBSCRIBE_TIMEOUT_MS = 10000;

  var state = {
    connected: false,
    connecting: false,
    playerId: null,
    playerName: "",
    volume: 0.8,
    bands: {}, // chronicleId -> band
    selectedId: null,
    joined: false,
    joining: false,
    loaded: false, // first bands + layers load finished (until then the band state is unknown)
    audioWanted: false, // the user asked to listen: only then do audio problems matter to them
  };

  // band: { chronicleId, name, role, live, updatedAt, startedAt, layers }
  var presence = {}; // chronicleId -> { channel, entries, refs, payload, subscribed }
  var selectionHold = null; // { chronicleId, release }
  var rowsChannel = null;
  var rowsSubscribedOnce = false;
  var loading = false;
  var reloadQueued = false;
  var eventBuffer = [];
  var listeners = [];
  var applyTimer = null;
  var trackTimer = null;
  var staleTimer = null;
  var volumeTimers = {}; // layerId -> timer
  var volumePending = {}; // layerId -> volume
  var localVolumeUntil = {}; // layerId -> timestamp
  var ONCE_CPS = 0.5; // the sandbox clock; used to estimate when a "once" ends
  var ONCE_TAIL_MS = 400;
  var playedOnce = {}; // "layerId|started_at" -> true (each start is reacted to once)
  var pendingOnce = {}; // key -> true: a "once" that just started and must be played here
  var activeOnce = {}; // layerId -> key: one-shots sounding in this browser
  var onceUiTimer = null;
  var previewId = null; // score the narrator is auditioning (this browser only)
  var engineUnsub = null;
  var refreshTimer = null;
  var launchBusy = {};
  var removedLayers = {}; // layerId -> timestamp (tombstones: an RPC answer must not resurrect them)
  var visibilityHandler = null;
  var epoch = 0; // bumped by teardown: a connect() in flight sees it changed and bails out

  // ---- Utilities ----------------------------------------------------------

  function notify() {
    var snap = getSnapshot();
    listeners.slice().forEach(function (cb) {
      try {
        cb(snap);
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

  function isAvailable(band) {
    if (!band || !band.live) return false;
    return Date.now() - band.updatedAt <= STALE_MS;
  }

  function availableBands() {
    return Object.keys(state.bands)
      .map(function (id) {
        return state.bands[id];
      })
      .filter(isAvailable)
      .sort(function (a, b) {
        return a.name.localeCompare(b.name, "es");
      });
  }

  function engineStatus() {
    return ns.engine ? ns.engine.getStatus() : { state: "idle", error: "", suspended: false };
  }

  function getSnapshot() {
    var st = engineStatus();
    var sel = state.bands[state.selectedId];
    return {
      connected: state.connected,
      ready: state.connected && state.loaded,
      bands: availableBands().map(function (b) {
        return { chronicleId: b.chronicleId, name: b.name, role: b.role };
      }),
      selectedId: sel && isAvailable(sel) ? state.selectedId : null,
      joined: state.joined,
      joining: state.joining,
      volume: state.volume,
      playerId: state.playerId,
      // A failed engine load (e.g. a narrator validating a score) is not the
      // listener's problem unless they asked to listen. A suspended context
      // only counts once the engine is ready: a freshly (re)created sandbox
      // starts suspended while it loads.
      audioError: st.state === "error" && state.audioWanted ? st.error : "",
      suspended: state.joined && st.state === "ready" && st.suspended,
    };
  }

  function getBandView(chronicleId) {
    var b = state.bands[chronicleId];
    if (!b) return null;
    return {
      chronicleId: b.chronicleId,
      name: b.name,
      role: b.role,
      live: b.live,
      available: isAvailable(b),
      layers: Object.keys(b.layers).map(function (id) {
        var l = b.layers[id];
        return Object.assign({}, l, { sounding: isSounding(b, l) });
      }),
    };
  }

  function getRole(chronicleId) {
    var b = state.bands[chronicleId];
    return b ? b.role : null;
  }

  function isListening(chronicleId) {
    return state.joined && state.selectedId === chronicleId;
  }

  function getPlayerId() {
    return state.playerId;
  }

  function getLayerErrors() {
    return ns.engine ? ns.engine.getErrors() : {};
  }

  function getOnceErrors() {
    return ns.engine ? ns.engine.getOnceErrors() : {};
  }

  function getPresence(chronicleId) {
    var p = presence[chronicleId];
    return p ? p.entries.slice() : [];
  }

  // ---- Audible layers -------------------------------------------------------

  function toEngineLayer(row) {
    return {
      id: row.id,
      type: row.type,
      code: row.code,
      volume: Number(row.volume),
      startedAt: row.started_at ? Date.parse(row.started_at) : 0,
      fresh: !!row._fresh,
    };
  }

  function isForMe(row) {
    return !row.target_player_id || row.target_player_id === state.playerId;
  }

  function onceKey(row) {
    return row.id + "|" + (row.started_at || "");
  }

  /** Is this sound playing right now for whoever it targets? (UI) */
  function isSounding(band, row) {
    if (!isAvailable(band) || row.paused) return false;
    return row.loop !== false || Date.now() < (row._onceUntil || 0);
  }

  /**
   * The one sound per channel this listener gets: something chosen just for
   * them replaces the general one of that channel, even while it is paused.
   */
  function chosenForMe(band) {
    var byType = {};
    Object.keys(band.layers).forEach(function (id) {
      var r = band.layers[id];
      if (!isForMe(r)) return;
      var cur = byType[r.type];
      if (!cur || (r.target_player_id && !cur.target_player_id)) byType[r.type] = r;
    });
    return Object.keys(byType).map(function (t) {
      return byType[t];
    });
  }

  /** Rows that already existed when we start listening align by started_at. */
  function clearFresh(band) {
    if (!band) return;
    Object.keys(band.layers).forEach(function (id) {
      band.layers[id]._fresh = false;
    });
  }

  function applyAudio() {
    var band = state.bands[state.selectedId];
    if (!(state.joined && band && isAvailable(band))) {
      activeOnce = {};
      pendingOnce = {};
      ns.engine.stop();
      return;
    }
    var chosen = chosenForMe(band).filter(function (r) {
      return !r.paused;
    });
    var wantedOnce = {};
    chosen.forEach(function (r) {
      if (r.loop !== false) return;
      var key = onceKey(r);
      wantedOnce[r.id] = key;
      if (!pendingOnce[key]) return;
      delete pendingOnce[key];
      activeOnce[r.id] = key;
      ns.engine.playOnce({
        id: r.id,
        scoreId: r.score_id || null,
        code: r.code,
        volume: Number(r.volume),
        cycles: Number(r.cycles),
      });
    });
    // A one-shot that was paused, replaced or removed stops right away.
    Object.keys(activeOnce).forEach(function (id) {
      if (wantedOnce[id] === activeOnce[id]) return;
      delete activeOnce[id];
      ns.engine.cutOnce(id);
    });
    pendingOnce = {};
    ns.engine.setLoops(
      chosen
        .filter(function (r) {
          return r.loop !== false;
        })
        .map(toEngineLayer),
    );
    // "Fresh" only matters for the first application of a layer: from now on
    // a rebuild aligns by started_at.
    clearFresh(band);
  }

  function scheduleApply() {
    if (applyTimer) clearTimeout(applyTimer);
    applyTimer = setTimeout(function () {
      applyTimer = null;
      applyAudio();
    }, APPLY_DEBOUNCE_MS);
  }

  /** Re-render when the next "once" is due to end, so it shows as stopped. */
  function scheduleOnceUi() {
    if (onceUiTimer) clearTimeout(onceUiTimer);
    onceUiTimer = null;
    var now = Date.now();
    var next = 0;
    Object.keys(state.bands).forEach(function (cid) {
      var band = state.bands[cid];
      Object.keys(band.layers).forEach(function (id) {
        var r = band.layers[id];
        if (r.loop !== false || r.paused || !(r._onceUntil > now)) return;
        if (!next || r._onceUntil < next) next = r._onceUntil;
      });
    });
    if (!next) return;
    onceUiTimer = setTimeout(function () {
      onceUiTimer = null;
      scheduleOnceUi();
      notify();
    }, next - now + 50);
  }

  // ---- Presence -------------------------------------------------------------

  function acquirePresence(chronicleId) {
    var p = presence[chronicleId];
    if (!p) {
      p = presence[chronicleId] = {
        channel: null,
        entries: [],
        refs: 0,
        payload: null,
        subscribed: false,
      };
      p.channel = ns.service.openPresence(chronicleId, state.playerId, {
        onPresence: function (entries) {
          p.entries = entries;
          notify();
        },
        onStatus: function (status) {
          if (status === "SUBSCRIBED") {
            p.subscribed = true;
            // Re-track after (re)connecting.
            if (p.payload) ns.service.track(p.channel, p.payload);
          } else if (status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            p.subscribed = false;
          }
        },
      });
    }
    p.refs += 1;
    var released = false;
    return function release() {
      if (released) return;
      released = true;
      var cur = presence[chronicleId];
      if (!cur) return;
      cur.refs -= 1;
      if (cur.refs <= 0) {
        ns.service.removeChannel(cur.channel);
        delete presence[chronicleId];
      }
    };
  }

  function observePresence(chronicleId) {
    if (!state.connected) return function () {};
    return acquirePresence(chronicleId);
  }

  function presencePayload() {
    return {
      playerId: state.playerId,
      name: state.playerName,
      listening: !!state.joined,
      volume: Math.round(state.volume * 100) / 100,
    };
  }

  function syncPresence() {
    var band = state.bands[state.selectedId];
    var want = band && isAvailable(band) ? band.chronicleId : null;

    if (selectionHold && selectionHold.chronicleId !== want) {
      var old = presence[selectionHold.chronicleId];
      if (old) {
        old.payload = null;
        ns.service.untrack(old.channel);
      }
      selectionHold.release();
      selectionHold = null;
    }
    if (want) {
      if (!selectionHold) {
        selectionHold = { chronicleId: want, release: acquirePresence(want) };
      }
      var p = presence[want];
      if (p) {
        p.payload = presencePayload();
        if (p.subscribed) ns.service.track(p.channel, p.payload);
      }
    }
  }

  function scheduleTrack() {
    if (trackTimer) clearTimeout(trackTimer);
    trackTimer = setTimeout(function () {
      trackTimer = null;
      syncPresence();
    }, TRACK_DEBOUNCE_MS);
  }

  // ---- Selection ------------------------------------------------------------

  function reconcileSelection() {
    var cur = state.bands[state.selectedId];
    if (cur && isAvailable(cur)) return;

    var wasJoined = state.joined;
    state.joined = false;
    state.audioWanted = false;
    state.selectedId = null;
    if (wasJoined) ns.engine.reset();

    var live = availableBands();
    var stored = null;
    try {
      stored = localStorage.getItem(LS_SELECTED);
    } catch (_e) {}
    var pick =
      live.filter(function (b) {
        return b.chronicleId === stored;
      })[0] ||
      live[0] ||
      null;
    state.selectedId = pick ? pick.chronicleId : null;
  }

  /** Select a band. Only live (available) bands are accepted. */
  function selectBand(chronicleId) {
    var band = state.bands[chronicleId];
    if (!band || !isAvailable(band)) return false;
    if (state.selectedId === chronicleId) return true;
    // Another chronicle: do not let the previous band's scores live on.
    if (state.joined) {
      state.audioWanted = true;
      ns.engine.reset();
      // Still inside the user's click: recreate the sandbox and unlock audio
      // now, so one-shots of a silent band are not dropped (no frame to play in).
      ns.engine.prime();
      ns.engine.load().catch(function () {});
    }
    state.selectedId = chronicleId;
    try {
      localStorage.setItem(LS_SELECTED, chronicleId);
    } catch (_e) {}
    syncPresence();
    if (state.joined) {
      clearFresh(band);
      applyAudio();
    }
    notify();
    return true;
  }

  function afterStateChange() {
    reconcileSelection();
    scheduleApply();
    scheduleOnceUi();
    scheduleTrack();
    notify();
  }

  // ---- Join / pause / volume -------------------------------------------------

  async function join() {
    var band = state.bands[state.selectedId];
    if (!band || !isAvailable(band) || state.joining) return false;
    state.joining = true;
    state.audioWanted = true;
    // Synchronous part of the click: create the sandbox and queue the audio
    // unlock before any await, so it is as close to the user gesture as possible.
    ns.engine.prime();
    notify();
    try {
      ns.engine.setVolume(state.volume);
      await ns.engine.load();
      await ns.engine.resume();
    } catch (e) {
      console.warn("ABNSoundtrack: no se pudo iniciar el audio", e);
      state.joining = false;
      state.joined = false;
      notify();
      return false;
    }
    state.joining = false;
    // The band may have ended while Strudel was loading.
    var still = state.bands[state.selectedId];
    if (!still || !isAvailable(still)) {
      notify();
      return false;
    }
    state.joined = true;
    clearFresh(still);
    ns.engine.setVolume(state.volume);
    applyAudio();
    syncPresence();
    notify();
    return true;
  }

  function pause() {
    state.joined = false;
    state.audioWanted = false;
    activeOnce = {};
    pendingOnce = {};
    ns.engine.stop();
    scheduleTrack();
    notify();
  }

  /** Same behaviour from the sidebar and from the narrator panel. */
  async function toggleListen(chronicleId) {
    var listeningHere = state.joined && state.selectedId === chronicleId;
    if (chronicleId && state.selectedId !== chronicleId && !selectBand(chronicleId)) {
      return false;
    }
    if (listeningHere) {
      pause();
      return true;
    }
    if (!state.joined) return join();
    return true; // already listening to another band: selectBand moved the audio here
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

  // ---- Applying rows -----------------------------------------------------------

  function newBand(c, playerId) {
    return {
      chronicleId: c.id,
      name: c.name,
      role: c.role === "narrator" || c.creator_id === playerId ? "narrator" : "player",
      live: false,
      updatedAt: 0,
      startedAt: 0,
      layers: {},
    };
  }

  function applyBandRow(row) {
    var band = state.bands[row.chronicle_id];
    if (!band) return false;
    band.live = !!row.live;
    band.updatedAt = row.updated_at ? Date.parse(row.updated_at) : Date.now();
    band.startedAt = row.started_at ? Date.parse(row.started_at) : 0;
    // Layers are kept: what was chosen stays chosen (paused) while it is off.
    return true;
  }

  function forgetLayer(id) {
    var now = Date.now();
    removedLayers[id] = now;
    Object.keys(removedLayers).forEach(function (k) {
      if (now - removedLayers[k] > TOMBSTONE_MS) delete removedLayers[k];
    });
  }

  /**
   * Insert/replace a layer row, mirroring soundtrack_play: one sound per
   * channel and destination. viaEvent = it just happened (realtime or our own
   * RPC answer), as opposed to a row read while (re)loading.
   */
  function upsertLayer(band, row, viaEvent) {
    var prev = band.layers[row.id];
    var copy = Object.assign({}, row);
    copy.volume = Number(copy.volume);
    copy.paused = !!copy.paused;
    var key = onceKey(copy);
    var restarted = !prev || prev.started_at !== copy.started_at;
    var startedMs = copy.started_at ? Date.parse(copy.started_at) : 0;
    if (!playedOnce[key]) {
      playedOnce[key] = true;
      if (viaEvent) {
        startedMs = Date.now(); // our clock, not the server's
        if (copy.loop === false && !copy.paused && isListening(band.chronicleId)) {
          pendingOnce[key] = true;
        }
      }
    } else if (prev && !restarted) {
      startedMs = prev._startedMs || startedMs;
    }
    copy._startedMs = startedMs;
    copy._onceUntil =
      startedMs + ((Number(copy.cycles) || 1) / ONCE_CPS) * 1000 + ONCE_TAIL_MS;
    copy._fresh = restarted ? !!viaEvent && isListening(band.chronicleId) : !!prev._fresh;
    Object.keys(band.layers).forEach(function (id) {
      var other = band.layers[id];
      if (id === row.id) return;
      var sameTarget = (other.target_player_id || null) === (row.target_player_id || null);
      if (sameTarget && other.type === row.type) {
        delete band.layers[id];
        forgetLayer(id);
      }
    });
    band.layers[row.id] = copy;
  }

  function removeLayerEverywhere(id) {
    var changed = false;
    Object.keys(state.bands).forEach(function (cid) {
      if (state.bands[cid].layers[id]) {
        delete state.bands[cid].layers[id];
        changed = true;
      }
    });
    forgetLayer(id);
    return changed;
  }

  function processBandEvent(payload) {
    if (payload.eventType === "DELETE") {
      // Band row gone (chronicle deleted, access revoked server-side).
      var gone = payload.old && state.bands[payload.old.chronicle_id];
      if (gone) {
        gone.live = false;
        gone.layers = {};
      }
      return;
    }
    var row = payload.new;
    if (!row) return;
    if (!applyBandRow(row)) {
      scheduleChroniclesRefresh();
      return;
    }
  }

  function processLayerEvent(payload) {
    if (payload.eventType === "DELETE") {
      var oldId = payload.old && payload.old.id;
      if (oldId) removeLayerEverywhere(oldId);
      return;
    }
    var row = payload.new;
    if (!row) return;
    var band = state.bands[row.chronicle_id];
    if (!band) {
      scheduleChroniclesRefresh();
      return;
    }
    if (removedLayers[row.id]) return;
    // Our own volume drag is ahead of the echo: keep the local value.
    if (band.layers[row.id] && Date.now() < (localVolumeUntil[row.id] || 0)) {
      row = Object.assign({}, row, { volume: band.layers[row.id].volume });
    }
    upsertLayer(band, row, true);
  }

  function dispatch(kind, payload) {
    if (loading) {
      eventBuffer.push([kind, payload]);
      return;
    }
    if (kind === "band") processBandEvent(payload);
    else processLayerEvent(payload);
    afterStateChange();
  }

  // ---- Loading state ------------------------------------------------------------

  async function loadChronicles() {
    var chronicles = await global.ABNChronicles.service.fetchChroniclesForPlayer(state.playerId);
    var seen = {};
    chronicles.forEach(function (c) {
      if (!c || c.status === "archived") return;
      seen[c.id] = true;
      var existing = state.bands[c.id];
      if (existing) {
        existing.name = c.name;
        existing.role =
          c.role === "narrator" || c.creator_id === state.playerId ? "narrator" : "player";
      } else {
        state.bands[c.id] = newBand(c, state.playerId);
      }
    });
    Object.keys(state.bands).forEach(function (id) {
      if (!seen[id]) delete state.bands[id];
    });
  }

  /** Reload bands and loop rows from the database (initial load + reconnect). */
  async function reloadState() {
    if (loading) {
      reloadQueued = true;
      return;
    }
    loading = true;
    eventBuffer = [];
    try {
      var liveRows = await ns.service.fetchLiveBands();
      var unknown = liveRows.some(function (r) {
        return !state.bands[r.chronicle_id];
      });
      if (unknown) await loadChronicles();
      // Every band, not only the live ones: what is chosen outlives the transmission.
      var wantedIds = Object.keys(state.bands);
      var layerRows = await ns.service.fetchLayers(wantedIds);

      Object.keys(state.bands).forEach(function (id) {
        var band = state.bands[id];
        var row = liveRows.filter(function (r) {
          return r.chronicle_id === id;
        })[0];
        var before = band.layers;
        band.layers = {};
        if (row) applyBandRow(row);
        else band.live = false;
        layerRows
          .filter(function (l) {
            return l.chronicle_id === id;
          })
          .forEach(function (l) {
            if (before[l.id]) band.layers[l.id] = before[l.id]; // keeps its local marks
            upsertLayer(band, l, false);
          });
      });
    } finally {
      loading = false;
      var buffered = eventBuffer;
      eventBuffer = [];
      buffered.forEach(function (ev) {
        if (ev[0] === "band") processBandEvent(ev[1]);
        else processLayerEvent(ev[1]);
      });
    }
    state.loaded = true;
    afterStateChange();
    if (reloadQueued) {
      reloadQueued = false;
      await reloadState();
    }
  }

  async function refreshNow() {
    if (!state.connected) return;
    try {
      await loadChronicles();
      await reloadState();
    } catch (e) {
      console.warn("ABNSoundtrack: refresh error", e);
    }
  }

  function scheduleChroniclesRefresh() {
    if (refreshTimer) return;
    refreshTimer = setTimeout(function () {
      refreshTimer = null;
      refreshNow();
    }, 400);
  }

  /** Reload the user's chronicles and bands now (e.g. the panel found no band). */
  function refreshChronicles() {
    return refreshNow();
  }

  /** Periodic / on-focus check: picks up lost access and new chronicles. */
  function onVisibility() {
    if (document.visibilityState === "visible" && state.connected) scheduleChroniclesRefresh();
  }

  function periodicRefresh() {
    afterStateChange();
    scheduleChroniclesRefresh();
  }

  function onChroniclesChanged() {
    if (state.connected) scheduleChroniclesRefresh();
  }

  function openRowsChannel() {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        reject(new Error("Realtime: tiempo de espera agotado"));
      }, SUBSCRIBE_TIMEOUT_MS);

      rowsChannel = ns.service.subscribeRows({
        onBand: function (payload) {
          dispatch("band", payload);
        },
        onLayer: function (payload) {
          dispatch("layer", payload);
        },
        onStatus: function (status) {
          if (status === "SUBSCRIBED") {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              rowsSubscribedOnce = true;
              resolve();
            } else if (rowsSubscribedOnce && state.connected) {
              // Reconnected: re-sync state and re-track presence.
              reloadState().catch(function (e) {
                console.warn("ABNSoundtrack: reload error", e);
              });
              Object.keys(presence).forEach(function (cid) {
                var p = presence[cid];
                if (p.payload && p.subscribed) ns.service.track(p.channel, p.payload);
              });
            }
          } else if (
            !settled &&
            (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED")
          ) {
            settled = true;
            clearTimeout(timer);
            reject(new Error("Realtime: " + status));
          }
        },
      });
    });
  }

  // ---- Narrator actions ---------------------------------------------------------

  function requireNarrator(chronicleId) {
    var band = state.bands[chronicleId];
    if (!band || band.role !== "narrator") {
      throw new Error("Solo los narradores pueden controlar la banda de sonido.");
    }
    return band;
  }

  function pauseAllLocal(band) {
    Object.keys(band.layers).forEach(function (id) {
      band.layers[id].paused = true;
    });
  }

  /** Turn the transmission on: players get the notice and can join. Nothing sounds by itself. */
  async function launchBand(chronicleId) {
    var band = requireNarrator(chronicleId);
    if (launchBusy[chronicleId]) return;
    launchBusy[chronicleId] = true;
    try {
      var wasLive = isAvailable(band);
      var row = await ns.service.launch(chronicleId);
      if (!wasLive) {
        // A one-shot error from the previous run must not reappear on this one.
        ns.engine.clearOnceErrors();
        pauseAllLocal(band);
      }
      applyBandRow(row);
      afterStateChange();
      if (!wasLive) {
        // Informational only; sent before any audio is loaded.
        try {
          await global.ABNNotifications?.controller?.pushNotification({
            chronicleId: chronicleId,
            type: "soundtrack",
            title: "🎵 Banda de sonido",
            body:
              "El Narrador comenzó una banda de sonido para la crónica " +
              band.name +
              ". Unite desde la barra lateral izquierda, abajo de todo.",
            icon: "music",
            metadata: { chronicleId: chronicleId },
          });
        } catch (e) {
          console.warn("ABNSoundtrack: notification error", e);
        }
      }
    } finally {
      launchBusy[chronicleId] = false;
    }
  }

  /** Turn the transmission off for everyone. What was chosen stays, paused. */
  async function endBand(chronicleId) {
    var band = requireNarrator(chronicleId);
    await ns.service.end(chronicleId);
    ns.engine.clearOnceErrors();
    band.live = false;
    pauseAllLocal(band);
    afterStateChange();
  }

  function setTransmission(chronicleId, on) {
    return on ? launchBand(chronicleId) : endBand(chronicleId);
  }

  function acceptRow(band, row) {
    // Realtime may already have replaced/removed this layer: do not resurrect it.
    if (row && !removedLayers[row.id]) upsertLayer(band, row, true);
    band.updatedAt = isAvailable(band) ? Date.now() : band.updatedAt;
    afterStateChange();
    return row;
  }

  /**
   * Choose a score for its channel. opts: { targetPlayerId (null = everyone),
   * paused (true = chosen but silent), loop (default true) }. It replaces
   * whatever that channel had for that destination.
   */
  async function play(chronicleId, scoreId, opts) {
    var band = requireNarrator(chronicleId);
    opts = opts || {};
    var row = await ns.service.play(
      chronicleId,
      scoreId,
      opts.targetPlayerId || null,
      opts.loop !== false,
      !!opts.paused,
    );
    return acceptRow(band, row);
  }

  function findLayerBand(layerId) {
    var found = null;
    Object.keys(state.bands).forEach(function (cid) {
      if (state.bands[cid].layers[layerId]) found = state.bands[cid];
    });
    return found;
  }

  async function updateLayer(layerId, patch) {
    var band = findLayerBand(layerId);
    if (!band) return null;
    requireNarrator(band.chronicleId);
    var row = await ns.service.updateLayer(layerId, patch);
    return acceptRow(band, row);
  }

  function setLayerPaused(layerId, paused) {
    return updateLayer(layerId, { paused: !!paused });
  }

  function setLayerLoop(layerId, loop) {
    return updateLayer(layerId, { loop: !!loop });
  }

  /** Remove a chosen sound (e.g. a player's own one: they go back to the general one). */
  async function stopLayer(layerId) {
    await ns.service.deleteLayer(layerId);
    removeLayerEverywhere(layerId);
    afterStateChange();
  }

  // ---- Preview (narrator only, this browser only) ---------------------------------

  function getPreviewId() {
    return previewId;
  }

  /** Audition a score without transmitting it. One at a time. Call from a click. */
  async function preview(score) {
    if (!score || !score.code) return;
    var id = score.id || "draft";
    previewId = id;
    notify();
    ns.engine.setVolume(state.volume);
    var res = await ns.engine.setPreview(score.code);
    if (previewId !== id) return; // another preview (or a stop) took over
    if (!res.ok) {
      previewId = null;
      notify();
      throw new Error(
        "No se pudo reproducir la escucha previa" + (res.error ? " (" + res.error + ")." : "."),
      );
    }
  }

  function stopPreview() {
    if (!previewId) return;
    previewId = null;
    ns.engine.setPreview("");
    notify();
  }

  /** Volume of a layer: applies locally right away, writes throttled. */
  function setLayerVolume(layerId, volume) {
    var v = Math.max(0, Math.min(1, Number(volume) || 0));
    Object.keys(state.bands).forEach(function (cid) {
      var l = state.bands[cid].layers[layerId];
      if (l) l.volume = v;
    });
    localVolumeUntil[layerId] = Date.now() + LOCAL_VOLUME_HOLD_MS;
    volumePending[layerId] = v;
    scheduleApply();
    if (volumeTimers[layerId]) return;
    volumeTimers[layerId] = setTimeout(function () {
      delete volumeTimers[layerId];
      var pending = volumePending[layerId];
      delete volumePending[layerId];
      localVolumeUntil[layerId] = Date.now() + LOCAL_VOLUME_HOLD_MS;
      ns.service.setLayerVolume(layerId, pending).catch(function (e) {
        console.warn("ABNSoundtrack: volume write error", e);
      });
    }, VOLUME_WRITE_MS);
  }

  // ---- Lifecycle ----------------------------------------------------------------

  function teardown() {
    epoch++;
    if (applyTimer) clearTimeout(applyTimer);
    if (trackTimer) clearTimeout(trackTimer);
    if (refreshTimer) clearTimeout(refreshTimer);
    if (staleTimer) clearInterval(staleTimer);
    applyTimer = trackTimer = refreshTimer = staleTimer = null;
    Object.keys(volumeTimers).forEach(function (id) {
      clearTimeout(volumeTimers[id]);
    });
    volumeTimers = {};
    volumePending = {};
    localVolumeUntil = {};
    playedOnce = {};
    pendingOnce = {};
    activeOnce = {};
    if (onceUiTimer) clearTimeout(onceUiTimer);
    onceUiTimer = null;
    previewId = null;
    removedLayers = {};
    if (visibilityHandler) document.removeEventListener("visibilitychange", visibilityHandler);
    visibilityHandler = null;
    if (engineUnsub) engineUnsub();
    engineUnsub = null;
    global.removeEventListener("abn-chronicles-changed", onChroniclesChanged);
    if (selectionHold) selectionHold = null;
    Object.keys(presence).forEach(function (cid) {
      ns.service.removeChannel(presence[cid].channel);
    });
    presence = {};
    if (rowsChannel) ns.service.removeChannel(rowsChannel);
    rowsChannel = null;
    rowsSubscribedOnce = false;
    loading = false;
    reloadQueued = false;
    eventBuffer = [];
    // Stopping never loads Strudel.
    ns.engine.setOnceListener(null);
    ns.engine.reset();
    state.bands = {};
    state.selectedId = null;
    state.joined = false;
    state.joining = false;
    state.loaded = false;
    state.audioWanted = false;
    state.connected = false;
    state.connecting = false;
    state.playerId = null;
  }

  async function connect() {
    if (state.connected || state.connecting) return;
    state.connecting = true;
    var myEpoch = epoch;
    var stale = function () {
      return epoch !== myEpoch;
    };
    // Resources opened after the teardown that made us stale would leak; clean
    // them up unless a newer connect() already owns the state.
    var bail = function () {
      if (!state.connected && !state.connecting) teardown();
    };
    try {
      var playerId = await global.ABNPlayer?.getId();
      if (stale()) return;
      if (!playerId) {
        state.connecting = false;
        return;
      }
      state.playerId = playerId;
      try {
        var vol = parseFloat(localStorage.getItem(LS_VOLUME));
        if (isFinite(vol)) state.volume = Math.max(0, Math.min(1, vol));
      } catch (_e) {}
      state.playerName = await ns.service.fetchPlayerName(playerId).catch(function () {
        return "";
      });
      if (stale()) return;

      await loadChronicles();
      if (stale()) return;
      state.connected = true; // channel callbacks check this flag
      engineUnsub = ns.engine.onChange(notify);
      ns.engine.setOnceListener(function (id) {
        delete activeOnce[id];
      });
      global.addEventListener("abn-chronicles-changed", onChroniclesChanged);
      await openRowsChannel();
      if (stale()) return bail();
      await reloadState();
      if (stale()) return bail();
      staleTimer = setInterval(periodicRefresh, PERIODIC_REFRESH_MS);
      visibilityHandler = onVisibility;
      document.addEventListener("visibilitychange", visibilityHandler);
      state.connecting = false;
      notify();
    } catch (e) {
      if (stale()) return;
      // Do not stay "connected" without data: reset so the next call retries.
      teardown();
      notify();
      throw e;
    }
  }

  function disconnect() {
    teardown();
    notify();
  }

  ns.controller = {
    connect: connect,
    disconnect: disconnect,
    onChange: onChange,
    getSnapshot: getSnapshot,
    getBandView: getBandView,
    getRole: getRole,
    getPlayerId: getPlayerId,
    getLayerErrors: getLayerErrors,
    getOnceErrors: getOnceErrors,
    refreshChronicles: refreshChronicles,
    getPresence: getPresence,
    isListening: isListening,
    observePresence: observePresence,
    selectBand: selectBand,
    join: join,
    pause: pause,
    toggleListen: toggleListen,
    setVolume: setVolume,
    launchBand: launchBand,
    endBand: endBand,
    setTransmission: setTransmission,
    play: play,
    setLayerPaused: setLayerPaused,
    setLayerLoop: setLayerLoop,
    stopLayer: stopLayer,
    preview: preview,
    stopPreview: stopPreview,
    getPreviewId: getPreviewId,
    setLayerVolume: setLayerVolume,
  };
})(window);
