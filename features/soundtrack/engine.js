/**
 * Soundtrack engine - page side. A thin client of the sandboxed iframe where
 * Strudel (@strudel/web@1.3.0, AGPL-3.0) and every score run.
 *
 * Why a sandbox: a score is arbitrary JavaScript written by any narrator. It
 * is never evaluated in this page. The iframe has sandbox="allow-scripts"
 * (no allow-same-origin): opaque origin, no access to this page, its storage
 * or its Supabase session. All the engine logic lives in sandbox.js.
 *
 * - Lazy: the iframe is only created when someone asks to hear something
 *   (prime/load/setLoops with layers/validate). Stopping never creates it.
 * - Messages: the page only accepts messages whose event.source is the
 *   iframe's contentWindow, and treats everything in them as untrusted data
 *   (shapes validated, strings only ever shown through textContent/escaping).
 * - The controller-facing API is the one the in-page engine had, plus
 *   prime(), validate(), getOnceErrors() and setFrameVisible().
 */
(function initSoundtrackEngine(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var TAG = "soundtrack";
  // Bump the version here, in sandbox.html and in index.html when soundtrack files change.
  var SANDBOX_URL = "features/soundtrack/sandbox.html?v=20261201a";
  // The sandbox page is tiny (Strudel and samples load later, under LOAD_TIMEOUT_MS):
  // its handshake is near-instant, so a missing one means the frame is blocked.
  // Fail after 8 s instead of leaving the user 20 s without an answer.
  var HELLO_TIMEOUT_MS = 8000;
  var LOAD_TIMEOUT_MS = 60000;
  var VALIDATE_TIMEOUT_MS = 20000;
  var MAX_TEXT = 300;
  var STATES = { idle: 1, loading: 1, ready: 1, error: 1 };

  var frame = null;
  var ready = false;
  var readyPromise = null;
  var helloTimer = null;
  var listening = false;
  var loadPromise = null;
  var MAX_ONCE_ERRORS = 100;
  var pending = Object.create(null); // id -> { resolve, reject, timer }

  var status = { state: "idle", error: "", suspended: false };
  var statusListeners = [];
  var volume = 0.8;
  var layerErrors = Object.create(null); // layer id -> message
  var onceErrors = Object.create(null); // score id -> message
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
    return Object.assign({}, layerErrors);
  }

  function getOnceErrors() {
    return Object.assign({}, onceErrors);
  }

  /** Unpredictable request id: a hostile score cannot guess it to forge answers. */
  function newId() {
    var bytes = new Uint32Array(3);
    global.crypto.getRandomValues(bytes);
    return "m" + Array.prototype.join.call(bytes, "-");
  }

  // ---- Sandbox iframe ---------------------------------------------------

  function text(v) {
    return typeof v === "string" ? v.slice(0, MAX_TEXT) : "";
  }

  function failPending(error) {
    Object.keys(pending).forEach(function (id) {
      var p = pending[id];
      clearTimeout(p.timer);
      delete pending[id];
      p.reject(error);
    });
  }

  function onMessage(event) {
    if (!frame || event.source !== frame.contentWindow) return;
    var msg = event.data;
    if (!msg || typeof msg !== "object" || msg.abn !== TAG) return;

    if (typeof msg.event === "string") {
      handleEvent(msg);
      return;
    }
    if (typeof msg.id !== "string" || !Object.prototype.hasOwnProperty.call(pending, msg.id)) return;
    var p = pending[msg.id];
    delete pending[msg.id];
    clearTimeout(p.timer);
    if (msg.ok === true) p.resolve(msg.data);
    else p.reject(new Error(text(msg.error) || "Error del motor de audio"));
  }

  function handleEvent(msg) {
    if (msg.event === "hello") {
      if (!ready && frame) {
        ready = true;
        clearTimeout(helloTimer);
        if (frame._resolveReady) frame._resolveReady();
      }
    } else if (msg.event === "status") {
      setStatus({
        state: STATES[msg.state] ? msg.state : "error",
        error: text(msg.error),
        suspended: msg.suspended === true,
      });
    } else if (msg.event === "layers") {
      var next = Object.create(null);
      var src = msg.errors && typeof msg.errors === "object" ? msg.errors : {};
      Object.keys(src).forEach(function (id) {
        if (typeof src[id] === "string") next[id] = text(src[id]);
      });
      layerErrors = next;
      emit();
    } else if (msg.event === "once-ended") {
      if (typeof msg.id === "string" && typeof onceListener === "function") onceListener(msg.id);
    } else if (msg.event === "once-failed") {
      if (typeof msg.scoreId === "string" && msg.scoreId) {
        if (
          !Object.prototype.hasOwnProperty.call(onceErrors, msg.scoreId) &&
          Object.keys(onceErrors).length >= MAX_ONCE_ERRORS
        ) {
          delete onceErrors[Object.keys(onceErrors)[0]];
        }
        onceErrors[msg.scoreId] = text(msg.message) || "Error en la partitura";
        emit();
      }
    }
  }

  function destroyFrame() {
    clearTimeout(helloTimer);
    failPending(new Error("El motor de audio se reinició"));
    if (listening) global.removeEventListener("message", onMessage);
    listening = false;
    if (frame) frame.remove();
    frame = null;
    ready = false;
    readyPromise = null;
    loadPromise = null;
  }

  function ensureFrame() {
    if (frame) return readyPromise;
    var f = document.createElement("iframe");
    f.className = "soundtrack-sandbox";
    f.setAttribute("sandbox", "allow-scripts"); // never add allow-same-origin
    f.setAttribute("allow", "autoplay");
    f.setAttribute("title", "Motor de audio de la banda de sonido");
    f.setAttribute("aria-hidden", "true");
    f.tabIndex = -1;
    frame = f;
    ready = false;
    readyPromise = new Promise(function (resolve, reject) {
      f._resolveReady = resolve;
      helloTimer = setTimeout(function () {
        if (frame !== f || ready) return;
        var err = new Error("No se pudo iniciar el motor de audio");
        destroyFrame();
        setStatus({ state: "error", error: err.message });
        reject(err);
      }, HELLO_TIMEOUT_MS);
    });
    readyPromise.catch(function () {});
    global.addEventListener("message", onMessage);
    listening = true;
    f.src = SANDBOX_URL;
    document.body.appendChild(f);
    return readyPromise;
  }

  function postNow(id, op, args) {
    var msg = Object.assign({}, args || {}, { abn: TAG, id: id, op: op });
    frame.contentWindow.postMessage(msg, "*"); // opaque origin: "*" is the only target
  }

  /**
   * Send an operation. When the frame is ready the message is posted
   * synchronously (so it is still inside the user's click); otherwise it waits
   * for the sandbox handshake.
   */
  function send(op, args, timeoutMs) {
    var wait = ensureFrame();
    var id = newId();
    return new Promise(function (resolve, reject) {
      var p = { resolve: resolve, reject: reject, timer: null };
      pending[id] = p;
      if (timeoutMs) {
        p.timer = setTimeout(function () {
          delete pending[id];
          reject(new Error("El motor de audio no respondió"));
        }, timeoutMs);
      }
      var go = function () {
        if (pending[id]) postNow(id, op, args);
      };
      if (ready) go();
      else wait.then(go, function (e) {
        if (pending[id]) {
          delete pending[id];
          clearTimeout(p.timer);
          reject(e);
        }
      });
    });
  }

  // ---- Public API -------------------------------------------------------

  /**
   * Create the sandbox (if needed) and queue a resume. Call it synchronously
   * from the user's click, before any await, so the unlock reaches the audio
   * context as early as possible.
   */
  function prime() {
    send("resume").catch(function () {});
  }

  function load() {
    if (loadPromise) return loadPromise;
    setStatus({ state: "loading", error: "" });
    var mine = (loadPromise = send("load", { volume: volume }, LOAD_TIMEOUT_MS)
      .then(function () {
        return null;
      })
      .catch(function (e) {
        if (loadPromise !== mine) throw e; // frame was reset meanwhile: not an error state
        loadPromise = null; // the sandbox allows a retry
        setStatus({ state: "error", error: text(e && e.message) || "No se pudo iniciar el audio" });
        throw e;
      }));
    return loadPromise;
  }

  /** Ask the sandbox to resume its AudioContext. Resolves true when running. */
  function resume() {
    if (!frame) return Promise.resolve(false);
    return send("resume")
      .then(function (data) {
        return !!(data && data.running);
      })
      .catch(function () {
        return false;
      });
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (frame && ready) send("setVolume", { volume: volume }).catch(function () {});
  }

  function getVolume() {
    return volume;
  }

  /**
   * Set the looping layers that must sound (music + loops).
   * Items: { id, type, code, volume (0..1), startedAt (ms), fresh }.
   * An empty list silences loops. Never creates the sandbox when there is
   * nothing to play and it does not exist yet.
   */
  function setLoops(list) {
    var items = (list || []).map(function (l) {
      return {
        id: l.id,
        type: l.type,
        code: l.code,
        volume: l.volume == null ? 1 : Math.max(0, Math.min(1, Number(l.volume))),
        startedAt: l.startedAt || 0,
        fresh: !!l.fresh,
      };
    });
    if (!frame && !items.length) return Promise.resolve();
    if (!loadPromise) load().catch(function () {});
    return send("setLoops", { list: items }).catch(function (e) {
      console.warn("ABNSoundtrack.engine: setLoops error", e);
    });
  }

  /** Play a one-shot layer once: { id, scoreId, code, volume, cycles }. */
  function playOnce(item) {
    if (!frame || !ready) return Promise.resolve();
    if (item.scoreId) {
      delete onceErrors[item.scoreId];
    }
    return send("playOnce", {
      item: {
        id: item.id,
        scoreId: item.scoreId || null,
        code: item.code,
        volume: item.volume,
        cycles: item.cycles,
      },
    }).catch(function () {});
  }

  /** Cut one-shots still sounding (band paused, or the player stops listening). */
  function clearOnce() {
    if (!frame) return Promise.resolve();
    return send("clearOnce").catch(function () {});
  }

  /** Cut one one-shot that is still sounding (it was paused or replaced). */
  function cutOnce(id) {
    if (!frame) return Promise.resolve();
    return send("cutOnce", { onceId: String(id) }).catch(function () {});
  }

  /**
   * Audition a score in this browser only, independent of any band. Call it
   * from the user's click. Resolves { ok } or { ok: false, error }.
   */
  function setPreview(code) {
    if (!code) {
      if (!frame) return Promise.resolve({ ok: true });
      return send("setPreview", { code: "" }).then(
        function () { return { ok: true }; },
        function () { return { ok: true }; },
      );
    }
    prime();
    if (!loadPromise) load().catch(function () {});
    return send("setPreview", { code: String(code) }, LOAD_TIMEOUT_MS).then(
      function (data) {
        if (data && data.ok === false) return { ok: false, error: text(data.error) };
        return { ok: true };
      },
      function (e) {
        return { ok: false, error: text(e && e.message) };
      },
    );
  }

  /** Forget one-shot errors (a band was ended or relaunched). */
  function clearOnceErrors() {
    if (!Object.keys(onceErrors).length) return;
    onceErrors = Object.create(null);
    emit();
  }

  function setOnceListener(cb) {
    onceListener = cb;
  }

  /**
   * Throw the sandbox away (a score may have left listeners, timers or audio
   * contexts behind). The next play creates a fresh one. Never creates it.
   */
  function reset() {
    destroyFrame();
    layerErrors = Object.create(null);
    onceErrors = Object.create(null);
    setStatus({ state: "idle", error: "", suspended: false });
    emit();
  }

  /** Stop everything. Never creates the sandbox. */
  function stop() {
    onceErrors = Object.create(null);
    if (!frame) return Promise.resolve();
    return send("stop").catch(function () {});
  }

  /**
   * Test-evaluate a score inside the sandbox (never in this page).
   * Resolves { ok: true } or { ok: false, error, unavailable }.
   */
  function validate(code) {
    return send("validate", { code: String(code) }, VALIDATE_TIMEOUT_MS)
      .then(function (data) {
        if (data && data.ok === true) return { ok: true };
        return { ok: false, error: text(data && data.error) };
      })
      .catch(function (e) {
        return { ok: false, unavailable: true, error: text(e && e.message) };
      });
  }

  /** Show the sandbox frame (it holds a fallback "Activar audio" button). */
  function setFrameVisible(visible) {
    if (!frame) return;
    frame.classList.toggle("soundtrack-sandbox--visible", !!visible);
    frame.setAttribute("aria-hidden", visible ? "false" : "true");
    frame.tabIndex = visible ? 0 : -1;
  }

  ns.engine = {
    prime: prime,
    load: load,
    resume: resume,
    onChange: onChange,
    getStatus: getStatus,
    getErrors: getErrors,
    getOnceErrors: getOnceErrors,
    setLoops: setLoops,
    playOnce: playOnce,
    clearOnce: clearOnce,
    cutOnce: cutOnce,
    setPreview: setPreview,
    clearOnceErrors: clearOnceErrors,
    setOnceListener: setOnceListener,
    stop: stop,
    reset: reset,
    setVolume: setVolume,
    getVolume: getVolume,
    validate: validate,
    setFrameVisible: setFrameVisible,
  };
})(window);
