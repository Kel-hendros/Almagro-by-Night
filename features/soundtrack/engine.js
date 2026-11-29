/**
 * Soundtrack engine - wraps Strudel (@strudel/web, AGPL-3.0).
 * Lazy-loaded: the script is only appended when the user joins a band or the
 * narrator launches one. One evaluation at a time; general + personal layers
 * are combined by presets.buildCode into a single stack().
 */
(function initSoundtrackEngine(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var STRUDEL_URL = "https://unpkg.com/@strudel/web@1.3.0";
  var SAMPLES = "github:tidalcycles/dirt-samples";
  var FADE_S = 0.25;

  var loadPromise = null;
  var volume = 0.8;
  var lastKey = null;
  var lastPieceId = null;
  var queue = Promise.resolve();

  function load() {
    if (loadPromise) return loadPromise;
    loadPromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = STRUDEL_URL;
      script.async = true;
      script.onload = function () {
        try {
          var res = global.initStrudel({
            prebake: function () {
              return global.samples(SAMPLES);
            },
          });
          Promise.resolve(res).then(function () {
            // The join click may be gone by now: make sure audio is running.
            try {
              global.getAudioContext().resume();
            } catch (_e) {}
            resolve();
          }, reject);
        } catch (e) {
          reject(e);
        }
      };
      script.onerror = function () {
        reject(new Error("No se pudo cargar Strudel"));
      };
      document.head.appendChild(script);
    }).catch(function (e) {
      loadPromise = null;
      throw e;
    });
    return loadPromise;
  }

  function getMasterGain() {
    try {
      var ctrl = global.getSuperdoughAudioController();
      return ctrl.output.destinationGain;
    } catch (_e) {
      return null;
    }
  }

  function applyVolume(fadeSeconds) {
    var node = getMasterGain();
    if (!node) return;
    var now = node.context.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(node.gain.value, now);
    node.gain.linearRampToValueAtTime(volume, now + (fadeSeconds || 0.05));
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Number(v) || 0));
    applyVolume(0.05);
  }

  function getVolume() {
    return volume;
  }

  function sleep(ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  }

  async function doApply(state) {
    await load();
    var code = state && state.playing ? ns.presets.buildCode(state) : null;
    if (code && lastKey === null) applyVolume(0.01);
    if (!code) {
      if (lastKey !== null) {
        var node = getMasterGain();
        if (node) {
          node.gain.cancelScheduledValues(node.context.currentTime);
          node.gain.setValueAtTime(node.gain.value, node.context.currentTime);
          node.gain.linearRampToValueAtTime(0, node.context.currentTime + FADE_S);
          await sleep(FADE_S * 1000);
        }
        global.hush();
        lastKey = null;
        lastPieceId = null;
      }
      return;
    }
    if (code === lastKey) return;

    var pieceChanged = lastPieceId !== null && lastPieceId !== state.preset;
    if (pieceChanged) {
      // Fade out the old piece to avoid an abrupt cut.
      var master = getMasterGain();
      if (master) {
        var t0 = master.context.currentTime;
        master.gain.cancelScheduledValues(t0);
        master.gain.setValueAtTime(master.gain.value, t0);
        master.gain.linearRampToValueAtTime(0, t0 + FADE_S);
        await sleep(FADE_S * 1000);
      }
    }
    var wasStopped = lastKey === null;
    await global.evaluate(code, true);
    lastKey = code;
    lastPieceId = state.preset;
    // evaluate may have rebuilt the audio controller: reapply master volume
    // (ramps back up after a fade-out).
    applyVolume(pieceChanged || wasStopped ? FADE_S : 0.05);
  }

  /**
   * Make the engine play the given state { preset, tension, layer, playing }.
   * Calls are serialized; stale intermediate states are skipped.
   */
  var pending = null;
  function apply(state) {
    pending = state;
    queue = queue.then(function () {
      var next = pending;
      pending = null;
      if (!next) return null;
      return doApply(next).catch(function (e) {
        console.warn("ABNSoundtrack.engine: apply error", e);
      });
    });
    return queue;
  }

  function stop() {
    return apply({ playing: false });
  }

  ns.engine = {
    load: load,
    apply: apply,
    stop: stop,
    setVolume: setVolume,
    getVolume: getVolume,
  };
})(window);
