/**
 * Soundtrack narrator bar - floating bar mounted in Active Session (narrators
 * only). Everything shown comes from the database through
 * ABNSoundtrack.controller, so two narrators see the same thing. The band
 * itself lives in the global controller: leaving the page does not stop it;
 * this is only the surface.
 *
 * Closed: a compact bar (global play/pause, what everyone hears, listener
 * count, the music-note listen button, the same struck note + status dot as the
 * players' sidebar control). Open: it grows upward into a panel (playlist,
 * effects, yeites, volume) over a dimmed page. A column whose type has nothing
 * "en la partida" is not drawn: a line at the top says so instead. Per-player audio is NOT here: it lives in
 * the roster cards (roster-audio.js), which reads from this module through
 * getContext().
 */
(function initSoundtrackNarratorBar(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var SCORES_REFRESH_MS = 2000;
  var MENU_MARGIN = 8;

  var root = null; // the floating bar's own element (appended to document.body)
  var chronicleId = null;
  var scores = [];
  var scoresLoaded = false;
  var participantsLoaded = false;
  var participants = [];
  var unsubscribe = null;
  var releasePresence = null;
  var menuEl = null;
  var errorText = "";
  var busy = false;
  var renderPending = false;
  var dragging = false; // a pointer is down on a control: do not replace the nodes under it
  var releaseTimer = null;
  var lastHtml = null;
  var isOpen = false;
  var bandRefreshAsked = false;
  var unknownScoreAsked = {};
  var lastScoresFetch = 0;
  var scoresTimer = null;
  var requestedPlayers = {};
  var handlers = {};

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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
    if (!force && now - lastScoresFetch < SCORES_REFRESH_MS) {
      // Throttled: do not drop the request, fetch once more when the window ends.
      if (!scoresTimer && root) {
        scoresTimer = setTimeout(function () {
          scoresTimer = null;
          if (root) refreshScores(true);
        }, SCORES_REFRESH_MS - (now - lastScoresFetch) + 20);
      }
      return;
    }
    lastScoresFetch = now;
    var asked = chronicleId;
    try {
      var list = await ns.scoresRepo.load(asked);
      // Late answer for another chronicle (or after leaving the page): drop it.
      if (!root || asked !== chronicleId) return;
      scores = list;
      scoresLoaded = true;
    } catch (e) {
      console.warn("ABNSoundtrack: scores load error", e);
    }
    if (!root || asked !== chronicleId) return;
    render();
  }

  async function refreshParticipants() {
    var asked = chronicleId;
    try {
      var list = await ns.service.fetchParticipants(asked);
      if (!root || asked !== chronicleId) return;
      participants = list;
      participantsLoaded = true;
    } catch (e) {
      console.warn("ABNSoundtrack: participants load error", e);
    }
    if (!root || asked !== chronicleId) return;
    render();
  }

  /** Run a bar action. `lock` serializes slow, global actions (launch...). */
  async function run(fn, lock) {
    if (lock) {
      if (busy) return;
      busy = true;
    }
    errorText = "";
    try {
      await fn();
    } catch (e) {
      console.warn("ABNSoundtrack: bar action error", e);
      errorText = friendlyError(e);
    }
    if (lock) busy = false;
    render();
  }

  // ---- Rendering --------------------------------------------------------------

  /** Identity of the focused control, so it survives the innerHTML replace. */
  function focusKey() {
    var a = document.activeElement;
    if (!root || !a || !root.contains(a) || !a.dataset) return null;
    if (!a.dataset.action && !a.dataset.layer) return null;
    return {
      tag: a.tagName,
      action: a.dataset.action || "",
      score: a.dataset.score || "",
      layer: a.dataset.layer || "",
    };
  }

  function restoreFocus(key) {
    if (!key) return;
    var found = Array.prototype.slice
      .call(root.querySelectorAll("[data-action], [data-layer]"))
      .filter(function (el) {
        return (
          el.tagName === key.tag &&
          (el.dataset.action || "") === key.action &&
          (el.dataset.score || "") === key.score &&
          (el.dataset.layer || "") === key.layer
        );
      })[0];
    if (found && !found.disabled) found.focus({ preventScroll: true });
  }

  function slider(layer, label) {
    return (
      '<input type="range" class="sp-slider" min="0" max="100" step="1" data-layer="' +
      escapeHtml(layer.id) + '" value="' + Math.round(Number(layer.volume) * 100) +
      '" aria-label="Volumen de ' + escapeHtml(label) + '">'
    );
  }

  /**
   * Sounding for everyone with no playlist row or pad to turn it off: its score
   * is not "en la partida", changed type, or was deleted (score_id null).
   */
  function isOrphan(layer) {
    if (!scoresLoaded) return false;
    if (!layer.score_id) return true;
    var sc = scoreById(layer.score_id);
    return !sc || !sc.in_session || sc.type !== layer.type;
  }

  /** The players' sidebar note: struck when not listening, same status dot. */
  function listenButton(listening, snap, disabled) {
    var joiningHere = !!(snap.joining && snap.selectedId === chronicleId);
    var problem = listening && !!(snap.audioError || snap.suspended);
    var dot = problem || joiningHere ? "is-pending" : listening ? "is-joined" : "";
    var struck = !listening && !joiningHere;
    var label = listening ? "Dejar de escuchar" : "Unirse";
    return (
      '<button type="button" class="btn-icon sb-listen' + (listening ? " is-on" : "") + '" data-action="listen"' +
      ' aria-pressed="' + (listening ? "true" : "false") + '" aria-label="' + label + '" title="' + label + '"' +
      (disabled ? " disabled" : "") + ">" +
      '<i class="lucide soundtrack-icon' + (struck ? " is-struck" : "") + (problem || joiningHere ? " is-pending" : "") +
      '" aria-hidden="true">' + (ns.noteSvg || "") + '<i class="soundtrack-dot ' + dot + '"></i></i></button>'
    );
  }

  function volumeRow(layer, errors) {
    var name = layerName(layer);
    var err = errors[layer.id];
    var cls = layer.type === "yeite" ? " is-yeite" : "";
    return (
      '<div class="sb-volume-row' + cls + (err ? " has-error" : "") + '">' +
      '<span class="sb-volume-name">' + escapeHtml(name) + "</span>" +
      slider(layer, name) +
      (isOrphan(layer)
        ? '<button type="button" class="btn btn--secondary sb-remove" data-action="stop-layer" data-layer="' +
          escapeHtml(layer.id) + '" aria-label="Quitar ' + escapeHtml(name) + '"' + (busy ? " disabled" : "") +
          ">Quitar</button>"
        : "") +
      (err ? '<span class="sb-error-text">⚠ ' + escapeHtml(err) + "</span>" : "") +
      "</div>"
    );
  }

  function render() {
    if (!root) return;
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
    // Until the first bands + layers load finishes the band state is unknown:
    // a neutral loading bar, never the "no band" one.
    if (!snap.ready) {
      var loadingHtml =
        '<div class="sb-bar sb-bar--idle" role="status" aria-busy="true" aria-label="Banda de sonido">' +
        '<span class="sb-idle-label"><i data-lucide="music"></i>Banda de sonido</span>' +
        '<span class="sb-loading">Cargando…</span></div>';
      isOpen = false;
      root.classList.remove("is-open");
      if (lastHtml !== loadingHtml) {
        lastHtml = loadingHtml;
        root.innerHTML = loadingHtml;
        if (global.lucide) global.lucide.createIcons({ nodes: [root] });
      }
      return;
    }
    // A chronicle created / un-archived after login may not have a band yet.
    if (!view && !bandRefreshAsked) {
      bandRefreshAsked = true;
      ns.controller.refreshChronicles();
    }
    var live = !!(view && view.available);
    if (!live) isOpen = false;
    var listening = ns.controller.isListening(chronicleId);
    var layers = view ? view.layers : [];
    var errors = listening ? ns.controller.getLayerErrors() : {};
    var onceErrors = listening ? ns.controller.getOnceErrors() : {};
    checkUnknownScores(layers);
    var playing = view ? view.playing : true;
    var presence = ns.controller.getPresence(chronicleId);
    var disabled = !live || busy;
    var keep = focusKey();

    var reason = "";
    if (!view) reason = "Esta crónica no está disponible para la banda de sonido.";
    else if (snap.audioError && listening) reason = "Audio: " + snap.audioError;
    else if (listening && snap.suspended)
      reason = "El navegador bloqueó el audio. Dejá de escuchar y volvé a unirte con el botón de la nota para activarlo.";

    var generalMusic = layers.filter(function (l) {
      return l.type === "music" && !l.target_player_id;
    })[0];
    var loopsAll = layers.filter(function (l) {
      return l.type !== "music" && l.loop && !l.target_player_id;
    });
    var personalMusic = layers.filter(function (l) {
      return l.type === "music" && l.target_player_id;
    });
    var nowPlaying = (generalMusic ? [generalMusic] : []).concat(loopsAll);

    var playerList = players();
    var listeningCount = playerList.filter(function (p) {
      return presence.some(function (e) {
        return e && e.playerId === p.playerId && e.listening;
      });
    }).length;

    var html = "";
    if (reason || errorText) {
      html += '<div class="sb-notices">';
      if (reason) html += '<p class="sb-notice">' + escapeHtml(reason) + "</p>";
      if (errorText) html += '<p class="sb-notice sb-notice--error" role="alert">' + escapeHtml(errorText) + "</p>";
      html += "</div>";
    }

    if (!live) {
      html +=
        '<div class="sb-bar sb-bar--idle" role="region" aria-label="Banda de sonido">' +
        '<span class="sb-idle-label"><i data-lucide="music"></i>Banda de sonido</span>' +
        '<button type="button" class="btn btn--primary" data-action="launch"' +
        (busy || !view ? " disabled" : "") + ">Lanzar banda de sonido</button>" +
        '<button type="button" class="btn btn--secondary" data-action="repo">Partituras</button>' +
        "</div>";
    } else {
      if (isOpen) html += '<div class="sb-backdrop" data-action="close"></div>';
      html +=
        '<div class="sb-bar' + (isOpen ? " is-open" : "") + '" role="region" aria-label="Banda de sonido">';
      if (isOpen) html += renderPanel(generalMusic, personalMusic, loopsAll, nowPlaying, errors, onceErrors, disabled);

      var noScores = scoresLoaded && !scores.length && !layers.length;
      var musicLabel = noScores ? "Banda lanzada" : generalMusic ? layerName(generalMusic) : "Sin música";
      var subLabel = noScores ? "Todavía no hay partituras en esta crónica" : playing ? "Música para todos" : "En pausa";
      var countText = participantsLoaded && !playerList.length
        ? "Sin jugadores en la crónica"
        : listeningCount + " de " + playerList.length + " escuchando";
      html += '<div class="sb-controls">';
      if (!noScores) {
        html +=
          '<button type="button" class="sb-play" data-action="toggle-playing" aria-label="' +
          (playing ? "Pausar todo" : "Reanudar todo") + '"' + (busy ? " disabled" : "") +
          '><i data-lucide="' + (playing ? "pause" : "play") + '"></i></button>';
      }
      html +=
        '<div class="sb-now"><span class="sb-now-name">' + escapeHtml(musicLabel) +
        '</span><span class="sb-now-sub">' + escapeHtml(subLabel) +
        (isOpen && !noScores ? " · " + escapeHtml(countText) : "") + "</span></div>";
      if (!isOpen) {
        html += '<div class="sb-chips">';
        if (!noScores) {
          loopsAll.forEach(function (l) {
            html +=
              '<span class="sb-chip ' + (l.type === "yeite" ? "sb-chip--yeite" : "sb-chip--effect") + '">' +
              escapeHtml(layerName(l)) + "</span>";
          });
        }
        html += "</div>";
        if (noScores) {
          html += '<button type="button" class="btn btn--primary sb-btn" data-action="repo">Cargar partituras</button>';
        } else {
          html += '<span class="sb-count">' + escapeHtml(countText) + "</span>";
        }
      } else {
        html += '<span class="sb-spacer"></span>';
      }
      html += listenButton(listening, snap, busy);
      if (isOpen && !noScores) {
        html += '<button type="button" class="btn btn--secondary sb-btn" data-action="repo">Partituras</button>';
      }
      html +=
        '<button type="button" class="sb-toggle" data-action="toggle-open" aria-expanded="' +
        (isOpen ? "true" : "false") + '" aria-label="' + (isOpen ? "Cerrar controles" : "Abrir controles") +
        '"><i data-lucide="' + (isOpen ? "chevron-down" : "chevron-up") + '"></i></button>';
      html += "</div></div>";
    }

    root.classList.toggle("is-open", live && isOpen);
    // Identical markup: keep the nodes (a click in flight must not lose its target).
    if (html !== lastHtml) {
      lastHtml = html;
      root.innerHTML = html;
      if (global.lucide) global.lucide.createIcons({ nodes: [root] });
      restoreFocus(keep);
    }
    if (ns.rosterAudio) ns.rosterAudio.update();
  }

  var TYPE_LINES = {
    music: "Sin música",
    effect: "Sin efectos",
    yeite: "Sin yeites",
  };

  function renderPanel(generalMusic, personalMusic, loopsAll, nowPlaying, errors, onceErrors, disabled) {
    var html = '<div class="sb-panel"><div class="sb-top"><div class="sb-top-notes">';
    var music = sortedInSession("music");
    var effects = sortedInSession("effect");
    var yeites = sortedInSession("yeite");
    // Something still sounding keeps the full panel even with no scores left.
    var noScores = scoresLoaded && !scores.length && !nowPlaying.length && !personalMusic.length;

    if (noScores) {
      html +=
        '<p class="muted">Todavía no hay partituras en esta crónica.</p>' +
        '<button type="button" class="btn btn--primary" data-action="repo">Cargar partituras</button>';
    } else if (scoresLoaded) {
      [["music", music], ["effect", effects], ["yeite", yeites]].forEach(function (t) {
        if (t[1].length) return;
        html +=
          '<p class="sb-top-note">' + TYPE_LINES[t[0]] + ' en la partida · <button type="button" class="sb-link" ' +
          'data-action="repo">agregar desde Partituras</button></p>';
      });
    }
    html +=
      '</div><button type="button" class="sb-link sb-end" data-action="end"' + (busy ? " disabled" : "") +
      ">Terminar banda</button></div>";

    html += '<div class="sb-columns">';

    // Playlist
    if (music.length) {
      html += '<section class="sb-col sb-col--playlist"><h3 class="sb-col-title">Playlist</h3><ol class="sb-playlist">';
      music.forEach(function (s) {
        var on = !!(generalMusic && generalMusic.score_id === s.id);
        var only = personalMusic
          .filter(function (l) {
            return l.score_id === s.id;
          })
          .map(function (l) {
            var p = participants.filter(function (q) {
              return q.playerId === l.target_player_id;
            })[0];
            return p ? p.name : "jugador";
          });
        var sounding = on || only.length > 0;
        var err = on && errors[generalMusic.id];
        var note = on ? '<span class="sb-track-note">para todos</span>' : "";
        if (only.length) {
          note += '<span class="sb-track-note sb-track-note--warn">solo ' + escapeHtml(only.join(", ")) + "</span>";
        }
        html +=
          '<li class="sb-track' + (sounding ? " is-playing" : "") + (err ? " has-error" : "") + '">' +
          '<button type="button" class="sb-track-main" data-action="play-all" data-score="' +
          escapeHtml(s.id) + '" aria-pressed="' + (on ? "true" : "false") + '"' + (disabled ? " disabled" : "") + ">" +
          '<i data-lucide="' + (sounding ? "volume-2" : "play") + '"></i>' +
          '<span class="sb-track-name">' + escapeHtml(s.name) + "</span>" + note + "</button>" +
          '<button type="button" class="btn-icon" data-action="menu" data-score="' + escapeHtml(s.id) +
          '" aria-label="Mandar «' + escapeHtml(s.name) + '» a un jugador"' + (disabled ? " disabled" : "") +
          '><i data-lucide="more-horizontal"></i></button>' +
          (err ? '<span class="sb-error-text">⚠ ' + escapeHtml(err) + "</span>" : "") +
          "</li>";
      });
      html += "</ol></section>";
    }

    // Boards
    [
      { items: effects, title: "Efectos", cls: "effect" },
      { items: yeites, title: "Yeites", cls: "yeite" },
    ].forEach(function (board) {
      if (!board.items.length) return;
      html +=
        '<section class="sb-col sb-col--' + board.cls + '"><h3 class="sb-col-title sb-col-title--' +
        board.cls + '">' + board.title + '</h3><div class="sb-pads">';
      board.items.forEach(function (s) {
        var loopLayer = loopsAll.filter(function (l) {
          return l.score_id === s.id;
        })[0];
        var err = onceErrors[s.id] || (loopLayer && errors[loopLayer.id]) || "";
        html +=
          '<div class="sb-pad sb-pad--' + board.cls + (loopLayer ? " is-looping" : "") + '">' +
          '<button type="button" class="sb-pad-main" data-action="play-once" data-score="' +
          escapeHtml(s.id) + '"' + (disabled ? " disabled" : "") + ">" + escapeHtml(s.name) + "</button>" +
          '<button type="button" class="sb-pad-side' + (loopLayer ? " is-on" : "") +
          '" data-action="toggle-loop" data-score="' + escapeHtml(s.id) +
          '" aria-pressed="' + (loopLayer ? "true" : "false") + '" aria-label="Loop para todos: ' +
          escapeHtml(s.name) + '"' + (disabled ? " disabled" : "") + '><i data-lucide="repeat"></i></button>' +
          '<button type="button" class="sb-pad-side" data-action="menu" data-score="' + escapeHtml(s.id) +
          '" aria-label="Mandar «' + escapeHtml(s.name) + '» a un jugador"' + (disabled ? " disabled" : "") +
          '><i data-lucide="more-horizontal"></i></button>' +
          (err ? '<span class="sb-error-text">⚠ ' + escapeHtml(err) + "</span>" : "") +
          "</div>";
      });
      html += "</div></section>";
    });
    html += "</div>";

    // Volume (nothing to adjust, and no scores at all: do not draw the strip)
    if (noScores) return html + "</div>";
    html += '<div class="sb-volume"><span class="sb-col-title">Volumen</span><div class="sb-volume-list">';
    if (!nowPlaying.length) {
      html += '<span class="muted">Nada para todos por ahora.</span>';
    } else {
      nowPlaying.forEach(function (l) {
        html += volumeRow(l, errors);
      });
    }
    html += "</div></div></div>";
    return html;
  }

  /** A second narrator may have added scores this bar has not loaded yet. */
  function checkUnknownScores(layers) {
    var unknown = layers.some(function (l) {
      return l.score_id && !scoreById(l.score_id) && !unknownScoreAsked[l.score_id];
    });
    if (!unknown) return;
    // refreshScores never drops the request (it schedules a trailing fetch
    // when throttled), so marking the ids as asked here is safe.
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

  // ---- Open / close -----------------------------------------------------------------

  function setOpen(next) {
    if (isOpen === next) return;
    isOpen = next;
    closeMenu();
    render();
    // The old toggle was replaced by the render: keep keyboard focus on it.
    var toggle = root && root.querySelector('[data-action="toggle-open"]');
    if (toggle) toggle.focus({ preventScroll: true });
  }

  // ---- Events ------------------------------------------------------------------

  function onRootClick(e) {
    var btn = e.target.closest("[data-action]");
    if (!btn || !root.contains(btn) || btn.disabled) return;
    var action = btn.dataset.action;
    var scoreId = btn.dataset.score;
    var cid = chronicleId;
    if (action === "toggle-open") return setOpen(!isOpen);
    if (action === "close") return setOpen(false);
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
    if (action === "stop-layer") {
      var layerId = btn.dataset.layer;
      return run(function () { return ns.controller.stopLayer(layerId); }).then(function () {
        // The pressed button is gone: keep keyboard focus inside the bar.
        if (!root || root.contains(document.activeElement)) return;
        var next = root.querySelector(".sb-volume-list input, [data-action=\"toggle-open\"]");
        if (next) next.focus({ preventScroll: true });
      });
    }
    if (action === "listen") {
      return run(function () { return ns.controller.toggleListen(cid); }, true);
    }
    if (action === "repo") {
      if (isOpen) setOpen(false);
      return ns.scoresRepo.open(cid, {
        onChange: function (list) {
          scores = list;
          scoresLoaded = true;
          render();
        },
      });
    }
    if (action === "play-all") {
      // Click on what sounds for everyone turns it off; music that only some
      // player hears is not "on" for everyone, so it still plays for all.
      var vm = ns.controller.getBandView(cid);
      var general = vm
        ? vm.layers.filter(function (l) {
            return l.type === "music" && !l.target_player_id;
          })[0]
        : null;
      if (general && general.score_id === scoreId) {
        return run(function () { return ns.controller.stopLayer(general.id); });
      }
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
    if (action === "menu") {
      var score = scoreById(scoreId);
      if (score) {
        e.stopPropagation();
        openMenu(score, btn, null);
      }
    }
  }

  function onRootContext(e) {
    var item = e.target.closest(".sb-track-main, .sb-pad-main");
    if (!item || !root.contains(item) || item.disabled) return;
    var score = scoreById(item.dataset.score);
    if (!score) return;
    e.preventDefault();
    openMenu(score, null, { x: e.clientX, y: e.clientY });
  }

  function onRootInput(e) {
    var input = e.target.closest('input[type="range"][data-layer]');
    if (!input) return;
    ns.controller.setLayerVolume(input.dataset.layer, Number(input.value) / 100);
  }

  function onRootPointerDown(e) {
    // Any control under the pointer: re-rendering now would replace it between
    // pointerdown and click and the click would be lost.
    if (e.target.closest && e.target.closest('input[type="range"], button')) {
      dragging = true;
      clearTimeout(releaseTimer);
    }
  }

  function onDocPointerEnd() {
    if (!dragging) return;
    // One tick later, so the click that follows pointerup still finds its node.
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(function () {
      releaseTimer = null;
      dragging = false;
      if (renderPending && root) render();
    }, 0);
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
    if (e.key !== "Escape") return;
    if (menuEl) {
      closeMenu();
      return;
    }
    if (isOpen) setOpen(false);
  }

  function onVisibility() {
    if (document.visibilityState === "visible" && root) refreshScores(false);
  }

  // ---- Shared with the roster (roster-audio.js) -----------------------------------

  /** What the roster needs to describe each player's audio; null when not mounted. */
  function getContext() {
    if (!root) return null;
    return {
      chronicleId: chronicleId,
      layerName: layerName,
      players: players,
      run: run,
    };
  }

  // ---- Lifecycle ------------------------------------------------------------------

  function mount(opts) {
    destroy();
    // The page may have been left while it was still initializing: without its
    // roster there is nothing to attach to, so do not float over other screens.
    if (!document.getElementById("as-roster-list")) return;
    chronicleId = opts.chronicleId;
    document.body.classList.add("sb-bar-mounted");
    root = document.createElement("div");
    root.className = "sb-root";
    document.body.appendChild(root);

    handlers = {
      click: onRootClick,
      contextmenu: onRootContext,
      input: onRootInput,
      pointerdown: onRootPointerDown,
    };
    root.addEventListener("click", handlers.click);
    root.addEventListener("contextmenu", handlers.contextmenu);
    root.addEventListener("input", handlers.input);
    root.addEventListener("pointerdown", handlers.pointerdown);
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
    if (scoresTimer) clearTimeout(scoresTimer);
    scoresTimer = null;
    closeMenu();
    ns.scoresRepo && ns.scoresRepo.close();
    document.removeEventListener("pointerup", onDocPointerEnd, true);
    document.removeEventListener("pointercancel", onDocPointerEnd, true);
    document.removeEventListener("click", onDocClick, true);
    document.removeEventListener("keydown", onDocKey);
    document.removeEventListener("visibilitychange", onVisibility);
    if (root) {
      if (handlers.click) root.removeEventListener("click", handlers.click);
      if (handlers.contextmenu) root.removeEventListener("contextmenu", handlers.contextmenu);
      if (handlers.input) root.removeEventListener("input", handlers.input);
      if (handlers.pointerdown) root.removeEventListener("pointerdown", handlers.pointerdown);
      root.remove();
    }
    handlers = {};
    document.body.classList.remove("sb-bar-mounted");
    root = null;
    chronicleId = null;
    scores = [];
    scoresLoaded = false;
    participantsLoaded = false;
    participants = [];
    requestedPlayers = {};
    errorText = "";
    busy = false;
    renderPending = false;
    dragging = false;
    if (releaseTimer) clearTimeout(releaseTimer);
    releaseTimer = null;
    lastHtml = null;
    isOpen = false;
    bandRefreshAsked = false;
    unknownScoreAsked = {};
    lastScoresFetch = 0;
  }

  ns.narratorBar = {
    mount: mount,
    destroy: destroy,
    getContext: getContext,
  };
})(window);
