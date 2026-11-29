/**
 * Soundtrack narrator panel - view mounted in Active Session (narrators only).
 * Everything shown comes from the database through ABNSoundtrack.controller,
 * so two narrators see the same thing. The band itself lives in the global
 * controller: leaving the page does not stop it; this is only the surface.
 */
(function initSoundtrackNarratorPanel(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var SCORES_REFRESH_MS = 2000;
  var MENU_MARGIN = 8;

  var host = null;
  var chronicleId = null;
  var scores = [];
  var participants = [];
  var unsubscribe = null;
  var releasePresence = null;
  var menuEl = null;
  var errorText = "";
  var busy = false;
  var renderPending = false;
  var dragging = false;
  var bandRefreshAsked = false;
  var unknownScoreAsked = {};
  var lastScoresFetch = 0;
  var requestedPlayers = {};
  var handlers = {};

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function tagsLib() {
    return global.ABNShared && global.ABNShared.tags;
  }

  function sortedInSession(type) {
    return scores
      .filter(function (s) {
        return s.in_session && s.type === type;
      })
      .sort(function (a, b) {
        return (
          (a.session_sort || 0) - (b.session_sort || 0) ||
          String(a.created_at).localeCompare(String(b.created_at))
        );
      });
  }

  function scoreById(id) {
    return (
      scores.filter(function (s) {
        return s.id === id;
      })[0] || null
    );
  }

  function layerName(layer) {
    var s = layer.score_id ? scoreById(layer.score_id) : null;
    return s ? s.name : "(partitura borrada)";
  }

  function players() {
    return participants.filter(function (p) {
      return p.role !== "narrator";
    });
  }

  function friendlyError(e) {
    var msg = (e && e.message) || String(e || "");
    if (msg.indexOf("soundtrack_not_live") >= 0) return "La banda no está en vivo.";
    if (msg.indexOf("score_not_found") >= 0) return "La partitura ya no existe en el repositorio.";
    if (msg.indexOf("target_not_participant") >= 0) return "Ese jugador ya no participa de la crónica.";
    if (msg.indexOf("not_authorized") >= 0) return "No tenés permiso para controlar la banda.";
    return "No se pudo completar la acción: " + msg;
  }

  // ---- Data -------------------------------------------------------------------

  async function refreshScores(force) {
    var now = Date.now();
    if (!force && now - lastScoresFetch < SCORES_REFRESH_MS) return;
    lastScoresFetch = now;
    try {
      scores = await ns.scoresRepo.load(chronicleId);
    } catch (e) {
      console.warn("ABNSoundtrack: scores load error", e);
    }
    render();
  }

  async function refreshParticipants() {
    try {
      participants = await ns.service.fetchParticipants(chronicleId);
    } catch (e) {
      console.warn("ABNSoundtrack: participants load error", e);
    }
    render();
  }

  /** Run a panel action. `lock` serializes slow, global actions (launch...). */
  async function run(fn, lock) {
    if (lock) {
      if (busy) return;
      busy = true;
    }
    errorText = "";
    try {
      await fn();
    } catch (e) {
      console.warn("ABNSoundtrack: panel action error", e);
      errorText = friendlyError(e);
    }
    if (lock) busy = false;
    render(true);
  }

  // ---- Rendering --------------------------------------------------------------

  /** Layer id of the volume slider that has focus (keyboard use), if any. */
  function focusedSliderLayer() {
    var a = document.activeElement;
    if (host && a && host.contains(a) && a.matches && a.matches('input[type="range"][data-layer]')) {
      return a.dataset.layer;
    }
    return null;
  }

  function itemTags(s) {
    var lib = tagsLib();
    return (s.tags || [])
      .map(function (t) {
        return '<span class="abn-tag">' + escapeHtml(lib ? lib.formatLabel(t) : t) + "</span>";
      })
      .join("");
  }

  function slider(layer, label) {
    return (
      '<input type="range" class="sp-slider" min="0" max="100" step="1" data-layer="' +
      escapeHtml(layer.id) + '" value="' + Math.round(Number(layer.volume) * 100) +
      '" aria-label="Volumen de ' + escapeHtml(label) + '">'
    );
  }

  function layerRow(layer, errors) {
    var name = layerName(layer);
    var err = errors[layer.id];
    return (
      '<div class="sp-layer' + (err ? " has-error" : "") + '">' +
      '<span class="sp-layer-name">' + escapeHtml(name) + "</span>" +
      '<span class="sp-layer-type">' + escapeHtml(layer.type === "music" ? "Música" : layer.type === "yeite" ? "Yeite" : "Efecto") + "</span>" +
      slider(layer, name) +
      '<button type="button" class="btn-icon" data-action="stop-layer" data-layer="' +
      escapeHtml(layer.id) + '" aria-label="Detener ' + escapeHtml(name) + '"><i data-lucide="square"></i></button>' +
      (err ? '<span class="sp-layer-error" title="' + escapeHtml(err) + '">⚠ ' + escapeHtml(err) + "</span>" : "") +
      "</div>"
    );
  }

  function render(force) {
    if (!host) return;
    // Only an active drag blocks re-rendering (it would replace the slider
    // under the pointer); the render is applied when the drag ends.
    if (dragging) {
      renderPending = true;
      return;
    }
    renderPending = false;
    ensurePresence();

    var view = ns.controller.getBandView(chronicleId);
    var snap = ns.controller.getSnapshot();
    // A chronicle created / un-archived after login may not have a band yet.
    if (snap.connected && !view && !bandRefreshAsked) {
      bandRefreshAsked = true;
      ns.controller.refreshChronicles();
    }
    var live = !!(view && view.available);
    var listening = ns.controller.isListening(chronicleId);
    var layers = view ? view.layers : [];
    var errors = listening ? ns.controller.getLayerErrors() : {};
    var onceErrors = listening ? ns.controller.getOnceErrors() : {};
    checkUnknownScores(layers);
    var playing = view ? view.playing : true;
    var presence = ns.controller.getPresence(chronicleId);
    var disabled = !live || busy;

    var reason = "";
    if (!snap.connected) reason = "Conectando con la banda de sonido…";
    else if (!view) reason = "Esta crónica no está disponible para la banda de sonido.";
    else if (snap.audioError && listening) reason = "Audio: " + snap.audioError;
    else if (listening && snap.suspended)
      reason = "El navegador bloqueó el audio. Tocá «Escuchar» en la barra lateral para activarlo.";
    var statusLine = live ? (playing ? "En vivo" : "En vivo · en pausa") : "Sin banda";

    var generalMusic = layers.filter(function (l) {
      return l.type === "music" && !l.target_player_id;
    })[0];
    var loopsAll = layers.filter(function (l) {
      return l.type !== "music" && l.loop && !l.target_player_id;
    });
    var nowPlaying = (generalMusic ? [generalMusic] : []).concat(loopsAll);

    var html = "";
    html +=
      '<div class="as-panel-head"><h2>Banda de sonido</h2>' +
      '<span class="sp-status">' + escapeHtml(statusLine) + "</span>" +
      '<span class="soundtrack-dot' + (live ? " is-joined" : "") + '"></span></div>';

    html += '<div class="sp-actions">';
    if (live) {
      html += '<button type="button" class="btn btn--danger" data-action="end"' +
        (busy ? " disabled" : "") + ">Terminar banda</button>";
    } else {
      html += '<button type="button" class="btn btn--primary" data-action="launch"' +
        (busy || !view || !snap.connected ? " disabled" : "") + ">Lanzar banda</button>";
    }
    html +=
      '<button type="button" class="btn btn--secondary" data-action="toggle-playing"' +
      (disabled ? " disabled" : "") + ">" + (playing ? "Pausa global" : "Reanudar") + "</button>" +
      '<button type="button" class="btn btn--secondary" data-action="silence"' +
      (disabled ? " disabled" : "") + ">Silencio</button>" +
      '<button type="button" class="btn btn--secondary" data-action="listen"' +
      (!live ? " disabled" : "") + ">" + (listening ? "Dejar de escuchar" : "Escuchar") + "</button>" +
      '<button type="button" class="btn btn--ghost" data-action="repo">Partituras</button>' +
      "</div>";
    if (reason) html += '<p class="sp-reason">' + escapeHtml(reason) + "</p>";
    if (errorText) html += '<p class="sp-error" role="alert">' + escapeHtml(errorText) + "</p>";

    // Playlist
    var music = sortedInSession("music");
    html += '<section class="sp-section"><h3>Playlist</h3>';
    if (!music.length) {
      html += '<p class="muted">No hay música en la partida. Marcala desde «Partituras».</p>';
    } else {
      html += '<ol class="sp-playlist">';
      music.forEach(function (s) {
        var on = !!(generalMusic && generalMusic.score_id === s.id);
        html +=
          '<li class="sp-track' + (on ? " is-playing" : "") + '" data-score="' + escapeHtml(s.id) + '">' +
          '<button type="button" class="sp-track-main" data-action="play-all" data-score="' +
          escapeHtml(s.id) + '"' + (disabled ? " disabled" : "") + ">" +
          '<i data-lucide="' + (on ? "volume-2" : "play") + '"></i>' +
          '<span class="sp-track-name">' + escapeHtml(s.name) + "</span>" +
          '<span class="sp-track-tags">' + itemTags(s) + "</span></button>" +
          '<button type="button" class="btn-icon" data-action="menu" data-score="' + escapeHtml(s.id) +
          '" aria-label="Reproducir para un jugador"' + (disabled ? " disabled" : "") +
          '><i data-lucide="more-horizontal"></i></button></li>';
      });
      html += "</ol>";
    }
    html += "</section>";

    // Boards
    [
      { type: "effect", title: "Efectos" },
      { type: "yeite", title: "Yeites" },
    ].forEach(function (board) {
      var items = sortedInSession(board.type);
      html += '<section class="sp-section"><h3>' + board.title + "</h3>";
      if (!items.length) {
        html += '<p class="muted">Nada en la partida. Marcalos desde «Partituras».</p>';
      } else {
        html += '<div class="sp-pads">';
        items.forEach(function (s) {
          var loopLayer = loopsAll.filter(function (l) {
            return l.score_id === s.id;
          })[0];
          html +=
            '<div class="sp-pad' + (loopLayer ? " is-looping" : "") + '">' +
            '<button type="button" class="sp-pad-main" data-action="play-once" data-score="' +
            escapeHtml(s.id) + '"' + (disabled ? " disabled" : "") + ">" + escapeHtml(s.name) + "</button>" +
            '<button type="button" class="btn-icon' + (loopLayer ? " active" : "") +
            '" data-action="toggle-loop" data-score="' + escapeHtml(s.id) +
            '" aria-pressed="' + (loopLayer ? "true" : "false") + '" aria-label="Loop para todos"' +
            (disabled ? " disabled" : "") + '><i data-lucide="repeat"></i></button>' +
            '<button type="button" class="btn-icon" data-action="menu" data-score="' + escapeHtml(s.id) +
            '" aria-label="Para un jugador"' + (disabled ? " disabled" : "") +
            '><i data-lucide="more-horizontal"></i></button>' +
            (onceErrors[s.id] ? '<span class="sp-pad-error">⚠ ' + escapeHtml(onceErrors[s.id]) + "</span>" : "") +
            "</div>";
        });
        html += "</div>";
      }
      html += "</section>";
    });

    // Now playing
    html += '<section class="sp-section"><h3>Sonando ahora</h3>';
    if (!live || !nowPlaying.length) {
      html += '<p class="muted">Nada para todos por ahora.</p>';
    } else {
      nowPlaying.forEach(function (l) {
        html += layerRow(l, errors);
      });
    }
    html += "</section>";

    // Players
    html += '<section class="sp-section"><h3>Jugadores</h3>';
    var list = players();
    if (!list.length) {
      html += '<p class="muted">La crónica todavía no tiene jugadores.</p>';
    } else {
      list.forEach(function (p) {
        var entry = presence.filter(function (e) {
          return e && e.playerId === p.playerId;
        })[0];
        var isListening = !!(entry && entry.listening);
        var personalMusic = layers.filter(function (l) {
          return l.type === "music" && l.target_player_id === p.playerId;
        })[0];
        var personalLoops = layers.filter(function (l) {
          return l.type !== "music" && l.loop && l.target_player_id === p.playerId;
        });
        html +=
          '<div class="sp-player">' +
          '<div class="sp-player-head">' +
          '<span class="soundtrack-dot ' + (isListening ? "is-joined" : "is-idle") + '"></span>' +
          '<span class="sp-player-name">' + escapeHtml(p.name) + "</span>" +
          '<span class="sp-player-info">' +
          (isListening
            ? "escuchando · vol " + Math.round((Number(entry.volume) || 0) * 100)
            : "no escucha") +
          "</span></div>";
        if (personalMusic) {
          html +=
            '<div class="sp-player-music is-different"><span>Música distinta: <strong>' +
            escapeHtml(layerName(personalMusic)) + "</strong></span>" +
            '<button type="button" class="btn btn--secondary" data-action="back-to-all" data-player="' +
            escapeHtml(p.playerId) + '"' + (busy ? " disabled" : "") +
            ">Volver a la música de todos</button></div>";
        } else {
          html +=
            '<div class="sp-player-music"><span>Música de todos: <strong>' +
            escapeHtml(generalMusic ? layerName(generalMusic) : "ninguna") + "</strong></span></div>";
        }
        personalLoops.forEach(function (l) {
          html += layerRow(l, errors);
        });
        html += "</div>";
      });
    }
    html += "</section>";

    var keepFocus = focusedSliderLayer();
    host.innerHTML = html;
    if (global.lucide) global.lucide.createIcons({ nodes: [host] });
    if (keepFocus) {
      var again = host.querySelector('input[type="range"][data-layer="' + cssEscape(keepFocus) + '"]');
      if (again) again.focus({ preventScroll: true });
    }
  }

  function cssEscape(v) {
    return global.CSS && global.CSS.escape ? global.CSS.escape(v) : String(v).replace(/"/g, '\\"');
  }

  /** A second narrator may have added scores this panel has not loaded yet. */
  function checkUnknownScores(layers) {
    var unknown = layers.some(function (l) {
      return l.score_id && !scoreById(l.score_id) && !unknownScoreAsked[l.score_id];
    });
    if (!unknown) return;
    layers.forEach(function (l) {
      if (l.score_id && !scoreById(l.score_id)) unknownScoreAsked[l.score_id] = true;
    });
    refreshScores(false);
  }

  // ---- Presence ---------------------------------------------------------------

  function ensurePresence() {
    if (releasePresence) return;
    if (!ns.controller.getSnapshot().connected) return;
    releasePresence = ns.controller.observePresence(chronicleId);
  }

  /** Players who appear in presence but not in our roster (joined later). */
  function checkUnknownPlayers() {
    var fresh = false;
    ns.controller.getPresence(chronicleId).forEach(function (e) {
      if (!e || !e.playerId || requestedPlayers[e.playerId]) return;
      if (
        !participants.some(function (p) {
          return p.playerId === e.playerId;
        })
      ) {
        requestedPlayers[e.playerId] = true;
        fresh = true;
      }
    });
    if (fresh) refreshParticipants();
  }

  // ---- Menus (play for one player) ---------------------------------------------

  function closeMenu() {
    if (menuEl) menuEl.remove();
    menuEl = null;
  }

  function openMenu(score, anchor, point) {
    closeMenu();
    var list = players();
    var isMusic = score.type === "music";
    var html = '<div class="sp-menu" role="menu">';
    function playersButtons(action) {
      if (!list.length) return '<p class="muted sp-menu-empty">No hay jugadores.</p>';
      return list
        .map(function (p) {
          return (
            '<button type="button" class="sp-menu-item" role="menuitem" data-menu-action="' + action +
            '" data-player="' + escapeHtml(p.playerId) + '">' + escapeHtml(p.name) + "</button>"
          );
        })
        .join("");
    }
    if (isMusic) {
      html += '<div class="sp-menu-title">Reproducir para…</div>' + playersButtons("music-for");
    } else {
      html +=
        '<div class="sp-menu-title">Una vez para…</div>' + playersButtons("once-for") +
        '<div class="sp-menu-title">Loop para…</div>' + playersButtons("loop-for");
    }
    html += "</div>";
    var wrap = document.createElement("div");
    wrap.innerHTML = html;
    menuEl = wrap.firstChild;
    menuEl.dataset.score = score.id;
    document.body.appendChild(menuEl);

    var r = anchor ? anchor.getBoundingClientRect() : null;
    var x = point ? point.x : r.left;
    var y = point ? point.y : r.bottom + 4;
    var w = menuEl.offsetWidth;
    var h = menuEl.offsetHeight;
    if (x + w > global.innerWidth - MENU_MARGIN) x = global.innerWidth - MENU_MARGIN - w;
    if (y + h > global.innerHeight - MENU_MARGIN) y = global.innerHeight - MENU_MARGIN - h;
    menuEl.style.setProperty("--sp-menu-left", Math.max(MENU_MARGIN, Math.round(x)) + "px");
    menuEl.style.setProperty("--sp-menu-top", Math.max(MENU_MARGIN, Math.round(y)) + "px");
    var first = menuEl.querySelector("button");
    if (first) first.focus();
  }

  // ---- Events ------------------------------------------------------------------

  function onHostClick(e) {
    var btn = e.target.closest("[data-action]");
    if (!btn || !host.contains(btn) || btn.disabled) return;
    var action = btn.dataset.action;
    var scoreId = btn.dataset.score;
    var cid = chronicleId;
    if (action === "launch") return run(function () { return ns.controller.launchBand(cid); }, true);
    if (action === "end") {
      return global.ABNShared.modal
        .confirm("¿Terminar la banda de sonido? Se detiene para todos.", {
          confirmLabel: "Terminar",
        })
        .then(function (ok) {
          if (ok) return run(function () { return ns.controller.endBand(cid); }, true);
        });
    }
    if (action === "toggle-playing") {
      var view = ns.controller.getBandView(cid);
      return run(function () { return ns.controller.setPlaying(cid, !(view && view.playing)); }, true);
    }
    if (action === "silence") return run(function () { return ns.controller.silenceMusic(cid); }, true);
    if (action === "listen") {
      return run(function () { return ns.controller.toggleListen(cid); }, true);
    }
    if (action === "repo") {
      return ns.scoresRepo.open(cid, {
        onChange: function (list) {
          scores = list;
          render();
        },
      });
    }
    if (action === "play-all") {
      return run(function () { return ns.controller.play(cid, scoreId, { targetPlayerId: null }); });
    }
    if (action === "play-once") {
      return run(function () {
        return ns.controller.play(cid, scoreId, { targetPlayerId: null, loop: false });
      });
    }
    if (action === "toggle-loop") {
      var v = ns.controller.getBandView(cid);
      var existing = v
        ? v.layers.filter(function (l) {
            return l.score_id === scoreId && l.loop && !l.target_player_id && l.type !== "music";
          })[0]
        : null;
      return run(function () {
        return existing
          ? ns.controller.stopLayer(existing.id)
          : ns.controller.play(cid, scoreId, { targetPlayerId: null, loop: true });
      });
    }
    if (action === "stop-layer") {
      var layerId = btn.dataset.layer;
      return run(function () { return ns.controller.stopLayer(layerId); });
    }
    if (action === "back-to-all") {
      var pid = btn.dataset.player;
      return run(function () { return ns.controller.stopPersonalMusic(cid, pid); });
    }
    if (action === "menu") {
      var score = scoreById(scoreId);
      if (score) {
        e.stopPropagation();
        openMenu(score, btn, null);
      }
    }
  }

  function onHostContext(e) {
    var item = e.target.closest(".sp-track-main, .sp-pad-main");
    if (!item || !host.contains(item) || item.disabled) return;
    var score = scoreById(item.dataset.score);
    if (!score) return;
    e.preventDefault();
    openMenu(score, null, { x: e.clientX, y: e.clientY });
  }

  function onHostInput(e) {
    var input = e.target.closest('input[type="range"][data-layer]');
    if (!input) return;
    ns.controller.setLayerVolume(input.dataset.layer, Number(input.value) / 100);
  }

  function onHostPointerDown(e) {
    if (e.target.closest && e.target.closest('input[type="range"]')) dragging = true;
  }

  function onDocPointerEnd() {
    if (!dragging) return;
    dragging = false;
    if (renderPending && host) render();
  }

  function onDocClick(e) {
    if (!menuEl) return;
    var item = e.target.closest(".sp-menu-item");
    if (item && menuEl.contains(item)) {
      var scoreId = menuEl.dataset.score;
      var playerId = item.dataset.player;
      var action = item.dataset.menuAction;
      closeMenu();
      run(function () {
        if (action === "music-for") {
          return ns.controller.play(chronicleId, scoreId, { targetPlayerId: playerId });
        }
        return ns.controller.play(chronicleId, scoreId, {
          targetPlayerId: playerId,
          loop: action === "loop-for",
        });
      });
      return;
    }
    if (!e.target.closest(".sp-menu")) closeMenu();
  }

  function onDocKey(e) {
    if (e.key === "Escape" && menuEl) closeMenu();
  }

  function onVisibility() {
    if (document.visibilityState === "visible" && host) refreshScores(false);
  }

  // ---- Lifecycle ------------------------------------------------------------------

  function mount(container, opts) {
    destroy();
    host = container;
    chronicleId = opts.chronicleId;
    if (!host) return;
    host.classList.add("as-soundtrack");

    handlers = {
      click: onHostClick,
      contextmenu: onHostContext,
      input: onHostInput,
      pointerdown: onHostPointerDown,
    };
    host.addEventListener("click", handlers.click);
    host.addEventListener("contextmenu", handlers.contextmenu);
    host.addEventListener("input", handlers.input);
    host.addEventListener("pointerdown", handlers.pointerdown);
    document.addEventListener("pointerup", onDocPointerEnd, true);
    document.addEventListener("pointercancel", onDocPointerEnd, true);
    document.addEventListener("click", onDocClick, true);
    document.addEventListener("keydown", onDocKey);
    document.addEventListener("visibilitychange", onVisibility);

    unsubscribe = ns.controller.onChange(function () {
      checkUnknownPlayers();
      render();
    });
    render();
    refreshScores(true);
    refreshParticipants();
  }

  function destroy() {
    if (unsubscribe) unsubscribe();
    unsubscribe = null;
    if (releasePresence) releasePresence();
    releasePresence = null;
    closeMenu();
    ns.scoresRepo && ns.scoresRepo.close();
    document.removeEventListener("pointerup", onDocPointerEnd, true);
    document.removeEventListener("pointercancel", onDocPointerEnd, true);
    document.removeEventListener("click", onDocClick, true);
    document.removeEventListener("keydown", onDocKey);
    document.removeEventListener("visibilitychange", onVisibility);
    if (host) {
      if (handlers.click) host.removeEventListener("click", handlers.click);
      if (handlers.contextmenu) host.removeEventListener("contextmenu", handlers.contextmenu);
      if (handlers.input) host.removeEventListener("input", handlers.input);
      if (handlers.pointerdown) host.removeEventListener("pointerdown", handlers.pointerdown);
      host.innerHTML = "";
    }
    handlers = {};
    host = null;
    chronicleId = null;
    scores = [];
    participants = [];
    requestedPlayers = {};
    errorText = "";
    busy = false;
    renderPending = false;
    dragging = false;
    bandRefreshAsked = false;
    unknownScoreAsked = {};
  }

  ns.narratorPanel = {
    mount: mount,
    destroy: destroy,
  };
})(window);
