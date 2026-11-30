/**
 * Soundtrack sandbox - runs INSIDE the sandboxed iframe (sandbox="allow-scripts",
 * opaque origin). Strudel and every score (arbitrary JS written by a narrator)
 * live here and never touch the main page, its storage or its Supabase session.
 *
 * It talks to the page only through postMessage (see engine.js for the page
 * side). It accepts messages only from window.parent.
 *
 * Engine behaviour (unchanged from the in-page engine):
 * - Every layer (music, loop, one-shot) is evaluated on its own, so one broken
 *   score is skipped and reported without silencing the rest. Evaluation runs
 *   Strudel's own transpiler and executes the result, which lets us catch
 *   errors and intercept setcps()/setcpm() per layer.
 * - Each layer keeps its own written tempo: the global clock is fixed and a
 *   layer written at C cycles/second is sped up by C / CLOCK_CPS (.fast()).
 * - All layers are combined in a single stack(). Per-layer volume scales the
 *   `gain` of each hap, so the score's own dynamics are preserved.
 *
 * Protocol (every message carries abn: "soundtrack"):
 *   page -> sandbox  { abn, id, op, ...args }   ops: load, resume, setLoops,
 *                    playOnce, clearOnce, stop, setVolume, validate
 *   sandbox -> page  { abn, id, ok, data | error }          (response)
 *                    { abn, event: "hello" | "status" | "layers" |
 *                      "once-ended" | "once-failed", ... } (event)
 */
(function initSoundtrackSandbox(global) {
  // Refuse to work unless isolated: this file is a public static page. Run
  // directly, or framed without the sandbox attribute, it would execute scores
  // on the app's real origin. Only an opaque-origin frame (origin "null") that
  // has a parent is the engine's iframe.
  if (global.origin !== "null" || global.parent === global) return;

  var TAG = "soundtrack";
  var STRUDEL_URL = "https://unpkg.com/@strudel/web@1.3.0";
  var SAMPLES = "github:tidalcycles/dirt-samples";
  var CLOCK_CPS = 0.5; // Strudel's default scheduler tempo; fixed for the session
  var DEFAULT_GAIN = 0.8; // superdough default gain when a hap has none
  var FADE_S = 0.25;
  var ONCE_TAIL_MS = 400;
  var MAX_ELAPSED_S = 6 * 3600;
  var MAX_TEXT = 300;
  var EVAL_TIMEOUT_MS = 5000; // a score that never finishes counts as an error

  var scriptPromise = null;
  var initPromise = null;
  var repl = null;

  var status = { state: "idle", error: "", suspended: false };
  var volume = 0.8;
  var wantedLoops = []; // [{id,type,code,volume,startedAt,fresh}]
  var wantedOnce = []; // [{id,scoreId,code,volume,cycles}]
  var wantedPreview = null; // {id,type,code,volume}: a narrator's private audition
  var PREVIEW_ID = "__preview";
  var onceTimers = {}; // id -> timer
  var entries = {}; // id -> entry (evaluated layer)
  var errors = {}; // id -> message
  var lastMusicKey = "";
  var queue = Promise.resolve();
  var rebuildPending = false;
  var resumeButton = document.getElementById("resume");

  // ---- Messaging --------------------------------------------------------

  function post(msg) {
    msg.abn = TAG;
    try {
      global.parent.postMessage(msg, "*"); // opaque origin: "*" is the only target
    } catch (_e) {}
  }

  function cut(s) {
    return String(s == null ? "" : s).slice(0, MAX_TEXT);
  }

  function setStatus(patch) {
    var changed = false;
    Object.keys(patch).forEach(function (k) {
      if (status[k] !== patch[k]) {
        status[k] = patch[k];
        changed = true;
      }
    });
    if (resumeButton) resumeButton.hidden = !status.suspended || status.state !== "ready";
    if (changed) {
      post({
        event: "status",
        state: status.state,
        error: cut(status.error),
        suspended: !!status.suspended,
      });
    }
  }

  function postLayers() {
    var out = {};
    Object.keys(errors).forEach(function (id) {
      out[id] = cut(errors[id]);
    });
    post({ event: "layers", errors: out });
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
        // initStrudel resolves after its prebake (samples) finished.
        return global.initStrudel({
          prebake: function () {
            // Missing samples must not break synth-only scores.
            return Promise.resolve(global.samples(SAMPLES)).catch(function () {});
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
        try {
          var ctx = global.getAudioContext();
          ctx.onstatechange = checkSuspended;
          // Never await: without a user gesture the promise stays pending
          // forever and would block the init.
          ctx.resume().catch(function () {});
        } catch (_e) {}
        setStatus({ state: "ready", error: "" });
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

  /** Try to resume a suspended AudioContext. */
  async function resume() {
    if (initPromise) {
      try {
        await initPromise;
      } catch (_e) {}
    }
    try {
      // resume() stays pending while the browser blocks audio: do not wait for it.
      if (repl) await Promise.race([global.getAudioContext().resume(), sleep(1000)]);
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

  function sleep(ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  }

  // ---- Per-layer evaluation ---------------------------------------------

  function patternOf(value) {
    return value && value._Pattern ? value.__pure : value;
  }

  /**
   * Evaluate one score. Returns { pattern, cps } or throws. `cps` is the tempo
   * the score asked for with setcps()/setcpm() (null = Strudel default).
   * Always called through the queue: it swaps globals while it runs.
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
      var timer = null;
      var timeout = new Promise(function (_resolve, reject) {
        timer = setTimeout(function () {
          reject(new Error("La partitura tardó demasiado en evaluarse"));
        }, EVAL_TIMEOUT_MS);
      });
      try {
        pattern = await Promise.race([run(), timeout]);
      } finally {
        clearTimeout(timer);
      }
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

  /** Test-evaluate a score without playing it (upload validation). */
  async function validate(code) {
    await load();
    try {
      await evalScore(String(code));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: cut((e && e.message) || e) };
    }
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
      errors[spec.id] = (e && e.message) || "Error en la partitura";
      delete entries[spec.id];
      return null;
    }
  }

  async function doRebuild() {
    rebuildPending = false;
    var loops = wantedLoops.slice();
    if (wantedPreview) loops.push(wantedPreview);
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
      postLayers();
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
    var faded = false;
    if (musicChanged && wasRunning) {
      rampMaster(0, FADE_S);
      faded = true;
      await sleep(FADE_S * 1000);
    }

    // The master gain must come back even if evaluation or setPattern throws.
    try {
      var active = [];
      for (var i = 0; i < loops.length; i++) {
        var e1 = await ensureEntry(loops[i], false);
        if (e1) active.push(e1);
      }
      for (var j = 0; j < once.length; j++) {
        var e2 = await ensureEntry(once[j], true);
        if (e2) active.push(e2);
      }
      postLayers(); // layer errors may have changed

      if (!active.length) {
        await silence();
        return;
      }
      var pattern = global.stack.apply(null, active.map(layerPattern));
      await repl.setPattern(pattern, true);
      lastMusicKey = musicKey;
      checkSuspended();
    } finally {
      applyVolume(faded ? FADE_S : 0.05);
    }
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

  function enqueue(fn) {
    var run = queue.then(fn);
    queue = run.catch(function () {});
    return run;
  }

  function rebuild() {
    if (rebuildPending) return queue;
    rebuildPending = true;
    return enqueue(function () {
      return doRebuild().catch(function (e) {
        console.warn("ABNSoundtrack.sandbox: rebuild error", e);
      });
    });
  }

  // ---- Operations -------------------------------------------------------

  function clampVol(v) {
    return v == null ? 1 : Math.max(0, Math.min(1, Number(v) || 0));
  }

  function setLoops(list) {
    wantedLoops = (Array.isArray(list) ? list : []).map(function (l) {
      return {
        id: String(l.id),
        type: String(l.type),
        code: String(l.code),
        volume: clampVol(l.volume),
        startedAt: Number(l.startedAt) || 0,
        fresh: !!l.fresh,
      };
    });
    if (!repl) {
      if (!wantedLoops.length && !wantedOnce.length && !wantedPreview) return Promise.resolve();
      return load().then(rebuild, function () {});
    }
    return rebuild();
  }

  /**
   * Audition one score, independent of the band: it survives stop() and is
   * only heard in this browser. Empty code ends it. Resolves { ok, error }.
   */
  function setPreview(code) {
    if (code == null || code === "") {
      if (!wantedPreview) return Promise.resolve({ ok: true });
      wantedPreview = null;
      return (repl ? rebuild() : Promise.resolve()).then(function () {
        return { ok: true };
      });
    }
    wantedPreview = { id: PREVIEW_ID, type: "preview", code: String(code), volume: 1, startedAt: 0, fresh: true };
    delete entries[PREVIEW_ID]; // always from the top
    return (repl ? rebuild() : load().then(rebuild)).then(function () {
      if (errors[PREVIEW_ID]) {
        var message = cut(errors[PREVIEW_ID]);
        wantedPreview = null;
        return rebuild().then(function () {
          return { ok: false, error: message };
        });
      }
      return { ok: true };
    });
  }

  /** Cut one one-shot that is still sounding (it was paused or replaced). */
  function cutOnce(id) {
    id = String(id);
    if (!wantedOnce.some(function (o) { return o.id === id; })) return Promise.resolve();
    dropOnce(id);
    return repl ? rebuild() : Promise.resolve();
  }

  function dropOnce(id) {
    if (onceTimers[id]) clearTimeout(onceTimers[id]);
    delete onceTimers[id];
    wantedOnce = wantedOnce.filter(function (o) {
      return o.id !== id;
    });
    delete entries[id];
    delete errors[id];
  }

  /** Play a one-shot layer once: { id, scoreId, code, volume, cycles }. */
  function playOnce(item) {
    if (!repl) return Promise.resolve();
    var spec = {
      id: String(item.id),
      scoreId: item.scoreId ? String(item.scoreId) : null,
      code: String(item.code),
      volume: clampVol(item.volume),
      cycles: Number(item.cycles) > 0 ? Number(item.cycles) : 1,
    };
    dropOnce(spec.id);
    wantedOnce.push(spec);
    return rebuild().then(function () {
      if (!wantedOnce.some(function (o) { return o.id === spec.id; })) return; // cut meanwhile
      var entry = entries[spec.id];
      if (errors[spec.id]) {
        post({ event: "once-failed", id: spec.id, scoreId: spec.scoreId, message: cut(errors[spec.id]) });
      }
      var seconds = entry ? spec.cycles / entry.cps : spec.cycles / CLOCK_CPS;
      onceTimers[spec.id] = setTimeout(function () {
        dropOnce(spec.id);
        rebuild();
        post({ event: "once-ended", id: spec.id });
      }, seconds * 1000 + ONCE_TAIL_MS);
    });
  }

  /** Cut one-shots that are still sounding (pause, silence). */
  function clearOnce() {
    if (!wantedOnce.length) return Promise.resolve();
    Object.keys(onceTimers).forEach(function (id) {
      clearTimeout(onceTimers[id]);
    });
    onceTimers = {};
    wantedOnce.forEach(function (o) {
      delete entries[o.id];
      delete errors[o.id];
    });
    wantedOnce = [];
    return repl ? rebuild() : Promise.resolve();
  }

  function stop() {
    wantedLoops = [];
    Object.keys(onceTimers).forEach(function (id) {
      clearTimeout(onceTimers[id]);
    });
    onceTimers = {};
    wantedOnce = [];
    if (!repl) return Promise.resolve();
    return rebuild();
  }

  // ---- Message handling -------------------------------------------------

  function handle(msg) {
    switch (msg.op) {
      case "load":
        if (msg.volume != null) volume = clampVol(msg.volume);
        return load().then(function () {
          // The page may have reset its own "loading" flag: tell it the real state.
          post({
            event: "status",
            state: status.state,
            error: cut(status.error),
            suspended: !!status.suspended,
          });
          return null;
        });
      case "resume":
        return resume().then(function (running) {
          return { running: running };
        });
      case "setLoops":
        return setLoops(msg.list);
      case "playOnce":
        return playOnce(msg.item || {});
      case "cutOnce":
        return cutOnce(msg.onceId);
      case "setPreview":
        return setPreview(msg.code);
      case "clearOnce":
        return clearOnce();
      case "stop":
        return stop();
      case "setVolume":
        setVolume(msg.volume);
        return Promise.resolve();
      case "validate":
        return enqueue(function () {
          return validate(msg.code);
        });
      default:
        return Promise.reject(new Error("Operación desconocida"));
    }
  }

  global.addEventListener("message", function (event) {
    if (event.source !== global.parent) return;
    var msg = event.data;
    if (!msg || typeof msg !== "object" || msg.abn !== TAG || typeof msg.op !== "string") return;
    var id = msg.id;
    var result;
    try {
      result = handle(msg);
    } catch (e) {
      result = Promise.reject(e);
    }
    Promise.resolve(result).then(
      function (data) {
        post({ id: id, ok: true, data: data == null ? null : data });
      },
      function (e) {
        post({ id: id, ok: false, error: cut((e && e.message) || e) });
      },
    );
  });

  if (resumeButton) {
    resumeButton.addEventListener("click", function () {
      resume();
    });
  }

  post({ event: "hello" });
})(window);
