/**
 * Soundtrack engine - wraps Strudel (@strudel/web@1.3.0, AGPL-3.0).
 *
 * - Lazy: the script is only appended when someone asks to hear something
 *   (load()). Stopping never loads Strudel.
 * - "Script loaded" and "init done" are separate promises, so a retry never
 *   adds a second <script> nor calls initStrudel twice.
 * - Every layer (music, loop, one-shot) is evaluated on its own, so one broken
 *   score is skipped and reported without silencing the rest. Evaluation does
 *   not use the global evaluate() (it swallows errors): it runs Strudel's own
 *   transpiler and executes the result, which lets us catch errors and
 *   intercept setcps()/setcpm() per layer.
 * - Each layer keeps its own written tempo: the global clock is fixed and a
 *   layer written at C cycles/second is sped up by C / CLOCK_CPS (.fast()).
 * - All layers are combined in a single stack(). Per-layer volume scales the
 *   `gain` of each hap, so the score's own dynamics are preserved.
 */
(function initSoundtrackEngine(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var STRUDEL_URL = "https://unpkg.com/@strudel/web@1.3.0";
  var SAMPLES = "github:tidalcycles/dirt-samples";
  var CLOCK_CPS = 0.5; // Strudel's default scheduler tempo; fixed for the session
  var DEFAULT_GAIN = 0.8; // superdough default gain when a hap has none
  var FADE_S = 0.25;
  var ONCE_TAIL_MS = 400;
  var MAX_ELAPSED_S = 6 * 3600;

  var scriptPromise = null;
  var initPromise = null;
  var repl = null;

  var status = { state: "idle", error: "", suspended: false };
  var statusListeners = [];

  var volume = 0.8;
  var wantedLoops = []; // [{id,type,code,volume,startedAt,fresh}]
  var wantedOnce = []; // [{id,code,volume,cycles}]
  var entries = {}; // id -> entry (evaluated layer)
  var errors = {}; // id -> message
  var lastMusicKey = "";
  var rebuildQueue = Promise.resolve();
  var rebuildPending = false;
  var onceListener = null;

  // ---- Status -----------------------------------------------------------

  function emit() {
    statusListeners.slice().forEach(function (cb) {
      try {
        cb();
      } catch (e) {
        console.warn("ABNSoundtrack.engine: listener error", e);
      }
    });
  }

  function setStatus(patch) {
    var changed = false;
    Object.keys(patch).forEach(function (k) {
      if (status[k] !== patch[k]) {
        status[k] = patch[k];
        changed = true;
      }
    });
    if (changed) emit();
  }

  function onChange(cb) {
    statusListeners.push(cb);
    return function () {
      statusListeners = statusListeners.filter(function (l) {
        return l !== cb;
      });
    };
  }

  function getStatus() {
    return { state: status.state, error: status.error, suspended: status.suspended };
  }

  function getErrors() {
    return Object.assign({}, errors);
  }

  function checkSuspended() {
    var suspended = false;
    try {
      if (repl && typeof global.getAudioContext === "function") {
        suspended = global.getAudioContext().state !== "running";
      }
    } catch (_e) {}
    setStatus({ suspended: suspended });
    return suspended;
  }

  // ---- Loading ----------------------------------------------------------

  function loadScript() {
    if (global.strudel && typeof global.initStrudel === "function") {
      return Promise.resolve();
    }
    if (scriptPromise) return scriptPromise;
    scriptPromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = STRUDEL_URL;
      script.async = true;
      script.onload = function () {
        if (typeof global.initStrudel === "function") resolve();
        else {
          script.remove();
          reject(new Error("Strudel cargó pero no expone initStrudel"));
        }
      };
      script.onerror = function () {
        script.remove();
        reject(new Error("No se pudo descargar Strudel"));
      };
      document.head.appendChild(script);
    }).catch(function (e) {
      scriptPromise = null; // a retry appends a fresh <script>
      throw e;
    });
    return scriptPromise;
  }

  function load() {
    if (initPromise) return initPromise;
    setStatus({ state: "loading", error: "" });
    initPromise = loadScript()
      .then(function () {
        return global.initStrudel({
          prebake: function () {
            // Missing samples must not break synth-only scores.
            return Promise.resolve(global.samples(SAMPLES)).catch(function (e) {
              console.warn("ABNSoundtrack.engine: samples error", e);
            });
          },
        });
      })
      .then(async function (r) {
        repl = r;
        // Fixed global clock. Layers carry their own tempo through .fast().
        try {
          repl.setCps(CLOCK_CPS);
        } catch (_e) {}
        // One evaluation registers Strudel's repl helpers (e.g. .cpm()).
        try {
          await global.evaluate("silence", false);
        } catch (_e) {}
        try {
          repl.setCps(CLOCK_CPS);
        } catch (_e) {}
        setStatus({ state: "ready", error: "" });
        try {
          await global.getAudioContext().resume();
        } catch (_e) {}
        checkSuspended();
        applyVolume(0.01);
      })
      .catch(function (e) {
        initPromise = null; // allow a retry (script promise already handled)
        repl = null;
        setStatus({
          state: "error",
          error: (e && e.message) || "No se pudo iniciar el audio",
        });
        throw e;
      });
    return initPromise;
  }

  /** Try to resume a suspended AudioContext (call from a user gesture). */
  async function resume() {
    try {
      if (repl) await global.getAudioContext().resume();
    } catch (_e) {}
    return !checkSuspended();
  }

  // ---- Master volume ----------------------------------------------------

  function getMasterGain() {
    try {
      var getter =
        global.getSuperdoughAudioController ||
        (global.strudel && global.strudel.getSuperdoughAudioController);
      return getter().output.destinationGain;
    } catch (_e) {
      return null;
    }
  }

  function rampMaster(target, seconds) {
    var node = getMasterGain();
    if (!node) return;
    var now = node.context.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(node.gain.value, now);
    node.gain.linearRampToValueAtTime(target, now + Math.max(0.005, seconds || 0.05));
  }

  function applyVolume(fadeSeconds) {
    rampMaster(volume, fadeSeconds);
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (repl) applyVolume(0.05);
  }

  function getVolume() {
    return volume;
  }

  function sleep(ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  }

  // ---- Per-layer evaluation ----------------------------------------------

  function patternOf(value) {
    return value && value._Pattern ? value.__pure : value;
  }

  /**
   * Evaluate one score. Returns { pattern, cps } or throws. `cps` is the tempo
   * the score asked for with setcps()/setcpm() (null = Strudel default).
   */
  async function evalScore(code) {
    var strudel = global.strudel;
    if (!strudel || typeof strudel.transpiler !== "function") {
      throw new Error("Strudel no está listo");
    }
    var captured = { cps: null };
    function capture(divisor) {
      return function (v) {
        var n = Number(patternOf(v));
        if (isFinite(n) && n > 0) captured.cps = n / divisor;
        return global.silence;
      };
    }
    var overrides = {
      setcps: capture(1),
      setCps: capture(1),
      setcpm: capture(60),
      setCpm: capture(60),
    };
    var saved = {};
    var names = Object.keys(overrides);
    names.forEach(function (n) {
      saved[n] = Object.getOwnPropertyDescriptor(global, n);
      global[n] = overrides[n];
    });
    var pattern;
    try {
      var out = strudel.transpiler(code, { id: "abn-soundtrack" });
      var run = Function('"use strict";return ((async ()=>{' + out.output + "})())");
      pattern = await run();
    } finally {
      names.forEach(function (n) {
        if (saved[n]) Object.defineProperty(global, n, saved[n]);
        else delete global[n];
      });
    }
    if (!strudel.isPattern(pattern)) {
      throw new Error("La partitura no termina en un patrón");
    }
    return { pattern: pattern, cps: captured.cps };
  }

  // ---- Stack building ---------------------------------------------------

  function schedulerNow() {
    // Global cycle at which new layers can start (next unqueried point).
    try {
      var sch = repl.scheduler;
      return sch.started ? sch.lastEnd : 0;
    } catch (_e) {
      return 0;
    }
  }

  function withVolume(pattern, vol) {
    if (vol >= 0.999) return pattern;
    return pattern.withValue(function (v) {
      if (!v || typeof v !== "object") return v;
      var g = typeof v.gain === "number" ? v.gain : DEFAULT_GAIN;
      return Object.assign({}, v, { gain: g * vol });
    });
  }

  function layerPattern(entry) {
    var p = withVolume(entry.base, entry.volume);
    if (entry.once) {
      var from = entry.startCycle;
      var to = entry.endCycle;
      p = p.filterHaps(function (h) {
        if (!h.whole) return false;
        var b = h.whole.begin.valueOf();
        return b >= from - 1e-6 && b < to - 1e-6;
      });
    }
    return p;
  }

  async function ensureEntry(spec, once) {
    var existing = entries[spec.id];
    if (existing && existing.code === spec.code) {
      existing.volume = spec.volume;
      return existing;
    }
    try {
      var res = await evalScore(spec.code);
      var ratio = (res.cps || CLOCK_CPS) / CLOCK_CPS;
      var startCycle = schedulerNow();
      var elapsed = 0;
      if (!once && !spec.fresh && spec.startedAt) {
        elapsed = Math.min(MAX_ELAPSED_S, Math.max(0, (Date.now() - spec.startedAt) / 1000));
      }
      // Position in layer time at global cycle t: (t - origin) * ratio.
      var origin = startCycle - elapsed * CLOCK_CPS;
      var base = res.pattern.fast(ratio).late(origin);
      var entry = {
        id: spec.id,
        code: spec.code,
        type: spec.type,
        volume: spec.volume,
        base: base,
        once: !!once,
        startCycle: startCycle,
        endCycle: once ? startCycle + (spec.cycles || 1) / ratio : Infinity,
        cps: res.cps || CLOCK_CPS,
      };
      entries[spec.id] = entry;
      delete errors[spec.id];
      return entry;
    } catch (e) {
      console.warn("ABNSoundtrack.engine: score error", e);
      errors[spec.id] = (e && e.message) || "Error en la partitura";
      delete entries[spec.id];
      return null;
    }
  }

  async function doRebuild() {
    rebuildPending = false;
    var loops = wantedLoops.slice();
    var once = wantedOnce.slice();
    var wantedIds = {};
    loops.concat(once).forEach(function (l) {
      wantedIds[l.id] = true;
    });
    Object.keys(entries).forEach(function (id) {
      if (!wantedIds[id]) delete entries[id];
    });
    Object.keys(errors).forEach(function (id) {
      if (!wantedIds[id]) delete errors[id];
    });

    if (!loops.length && !once.length) {
      await silence();
      return;
    }
    if (!repl) return;

    var musicKey = loops
      .filter(function (l) {
        return l.type === "music";
      })
      .map(function (l) {
        return l.id;
      })
      .join(",");
    var musicChanged = lastMusicKey !== "" && musicKey !== lastMusicKey;
    var wasRunning = false;
    try {
      wasRunning = !!repl.scheduler.started;
    } catch (_e) {}
    if (musicChanged && wasRunning) {
      rampMaster(0, FADE_S);
      await sleep(FADE_S * 1000);
    }

    var active = [];
    for (var i = 0; i < loops.length; i++) {
      var e1 = await ensureEntry(loops[i], false);
      if (e1) active.push(e1);
    }
    for (var j = 0; j < once.length; j++) {
      var e2 = await ensureEntry(once[j], true);
      if (e2) active.push(e2);
    }
    emit(); // layer errors may have changed

    if (!active.length) {
      await silence();
      return;
    }
    var stackFn = global.stack;
    var pattern = stackFn.apply(null, active.map(layerPattern));
    await repl.setPattern(pattern, true);
    lastMusicKey = musicKey;
    applyVolume(musicChanged ? FADE_S : 0.05);
    checkSuspended();
  }

  async function silence() {
    if (!repl) return;
    var running = false;
    try {
      running = !!repl.scheduler.started;
    } catch (_e) {}
    if (running) {
      var node = getMasterGain();
      if (node) {
        rampMaster(0, FADE_S);
        await sleep(FADE_S * 1000);
      }
      try {
        repl.stop();
      } catch (_e) {}
    }
    entries = {}; // the clock restarts at cycle 0: cached start cycles are stale
    lastMusicKey = "";
    applyVolume(0.01);
  }

  function rebuild() {
    if (rebuildPending) return rebuildQueue;
    rebuildPending = true;
    rebuildQueue = rebuildQueue.then(function () {
      return doRebuild().catch(function (e) {
        console.warn("ABNSoundtrack.engine: rebuild error", e);
      });
    });
    return rebuildQueue;
  }

  // ---- Public API -------------------------------------------------------

  /**
   * Set the looping layers that must sound (music + loops).
   * Items: { id, type, code, volume (0..1), startedAt (ms), fresh }.
   * An empty list silences loops. Never loads Strudel when there is nothing
   * to play and it was not loaded yet.
   */
  function setLoops(list) {
    wantedLoops = (list || []).map(function (l) {
      return {
        id: l.id,
        type: l.type,
        code: l.code,
        volume: l.volume == null ? 1 : Math.max(0, Math.min(1, Number(l.volume))),
        startedAt: l.startedAt || 0,
        fresh: !!l.fresh,
      };
    });
    if (!repl) {
      if (!wantedLoops.length && !wantedOnce.length) return Promise.resolve();
      return load().then(rebuild, function () {});
    }
    return rebuild();
  }

  /** Play a one-shot layer once: { id, code, volume, cycles }. */
  function playOnce(item) {
    if (!repl) return Promise.resolve();
    var spec = {
      id: item.id,
      code: item.code,
      volume: item.volume == null ? 1 : Math.max(0, Math.min(1, Number(item.volume))),
      cycles: Number(item.cycles) > 0 ? Number(item.cycles) : 1,
    };
    wantedOnce = wantedOnce.filter(function (o) {
      return o.id !== spec.id;
    });
    wantedOnce.push(spec);
    var p = rebuild();
    // Duration: cycles at the score's own tempo. cps is known after eval.
    p.then(function () {
      var entry = entries[spec.id];
      var seconds = entry ? spec.cycles / entry.cps : spec.cycles / CLOCK_CPS;
      setTimeout(function () {
        wantedOnce = wantedOnce.filter(function (o) {
          return o.id !== spec.id;
        });
        delete entries[spec.id];
        delete errors[spec.id];
        rebuild();
        if (typeof onceListener === "function") onceListener(spec.id);
      }, seconds * 1000 + ONCE_TAIL_MS);
    });
    return p;
  }

  /** Drop pending one-shots (used when pausing). */
  function clearOnce() {
    if (!wantedOnce.length) return;
    wantedOnce = [];
  }

  function setOnceListener(cb) {
    onceListener = cb;
  }

  /** Stop everything. Never loads Strudel. */
  function stop() {
    wantedLoops = [];
    wantedOnce = [];
    if (!repl) return Promise.resolve();
    return rebuild();
  }

  ns.engine = {
    load: load,
    resume: resume,
    onChange: onChange,
    getStatus: getStatus,
    getErrors: getErrors,
    setLoops: setLoops,
    playOnce: playOnce,
    clearOnce: clearOnce,
    setOnceListener: setOnceListener,
    stop: stop,
    setVolume: setVolume,
    getVolume: getVolume,
  };
})(window);
