/**
 * Soundtrack session card - the "Banda de sonido" panel of Active Session
 * (narrators only). This is where the session is conducted:
 *
 *   header: transmission switch (the only thing that starts/ends the band:
 *           on = players get the notice and can join, nothing sounds by
 *           itself), gear (opens the prep window), note (the narrator listens).
 *   body:   one row per channel (music / effect / yeite) with what everyone
 *           hears. The channel icon opens the channel picker: the scores of
 *           that type that are "en la partida", to play now, leave chosen
 *           (paused) or send to one player.
 *
 * There is no global pause: every sound is started and paused on its own.
 * Everything shown comes from the database through ABNSoundtrack.controller,
 * so two narrators see the same thing. The band lives in the global
 * controller: leaving the page does not stop it; this is only the surface.
 *
 * It also owns the session data the other narrator surfaces read through
 * getContext(): roster-audio.js (per-player rows) and session-prep.js.
 */
(function initSoundtrackSessionCard(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var SCORES_REFRESH_MS = 2000;
  var MARGIN = 8;

  var host = null;
  var renderer = null;
  var chronicleId = null;
  var scores = [];
  var scoresLoaded = false;
  var participants = [];
  var unsubscribe = null;
  var releasePresence = null;
  var errorText = "";
  var busy = false;
  var lastScoresFetch = 0;
  var scoresTimer = null;
  var requestedPlayers = {};
  var unknownScoreAsked = {};
  var dataAsked = false;

  // Channel picker (popover)
  var pickEl = null;
  var pickRenderer = null;
  var pickType = null;
  var pickSearch = "";
  var pickExpanded = null; // score id whose "Solo para…" list is open

  function esc(s) {
    return ns.ui.escapeHtml(s);
  }

  // ---- Data -------------------------------------------------------------------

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
    if (s) return s.name;
    return scoresLoaded ? "(partitura borrada)" : "…";
  }

  function players() {
    return participants.filter(function (p) {
      return p.role !== "narrator";
    });
  }

  function bandView() {
    return ns.controller.getBandView(chronicleId);
  }

  /** The sound of one channel for one destination (null = everyone). */
  function channelLayer(view, type, playerId) {
    if (!view) return null;
    return (
      view.layers.filter(function (l) {
        return l.type === type && (l.target_player_id || null) === (playerId || null);
      })[0] || null
    );
  }

  async function refreshScores(force) {
    var now = Date.now();
    if (!force && now - lastScoresFetch < SCORES_REFRESH_MS) {
      // Throttled: do not drop the request, fetch once more when the window ends.
      if (!scoresTimer && host) {
        scoresTimer = setTimeout(function () {
          scoresTimer = null;
          if (host) refreshScores(true);
        }, SCORES_REFRESH_MS - (now - lastScoresFetch) + 20);
      }
      return;
    }
    lastScoresFetch = now;
    var asked = chronicleId;
    try {
      var list = await ns.scoresRepo.load(asked);
      // Late answer for another chronicle (or after leaving the page): drop it.
      if (!host || asked !== chronicleId) return;
      scores = list;
      scoresLoaded = true;
    } catch (e) {
      console.warn("ABNSoundtrack: scores load error", e);
    }
    if (!host || asked !== chronicleId) return;
    renderAll();
  }

  /** Another surface (prep window, scores window) changed the scores. */
  function setScores(list) {
    scores = list;
    scoresLoaded = true;
    renderAll();
  }

  async function refreshParticipants() {
    var asked = chronicleId;
    try {
      var list = await ns.service.fetchParticipants(asked);
      if (!host || asked !== chronicleId) return;
      participants = list;
    } catch (e) {
      console.warn("ABNSoundtrack: participants load error", e);
    }
    if (!host || asked !== chronicleId) return;
    renderAll();
  }

  /** A listener we do not know yet (someone joined the chronicle): reload names. */
  function checkUnknownPlayers() {
    var fresh = false;
    ns.controller.getPresence(chronicleId).forEach(function (e) {
      if (!e || !e.playerId || requestedPlayers[e.playerId]) return;
      var known = participants.some(function (p) {
        return p.playerId === e.playerId;
      });
      if (!known) {
        requestedPlayers[e.playerId] = true;
        fresh = true;
      }
    });
    if (fresh) refreshParticipants();
  }

  /** A sound whose score we have not loaded (another narrator just added it). */
  function checkUnknownScores(view) {
    if (!scoresLoaded || !view) return;
    var ask = false;
    view.layers.forEach(function (l) {
      if (!l.score_id || scoreById(l.score_id) || unknownScoreAsked[l.score_id]) return;
      unknownScoreAsked[l.score_id] = true;
      ask = true;
    });
    if (ask) refreshScores(false);
  }

  /** Run a narrator action. `lock` serializes slow, global ones (the switch). */
  async function run(fn, lock) {
    if (lock) {
      if (busy) return;
      busy = true;
    }
    errorText = "";
    try {
      await fn();
    } catch (e) {
      console.warn("ABNSoundtrack: action error", e);
      errorText = ns.ui.friendlyError(e);
    }
    if (lock) busy = false;
    renderAll();
  }

  // ---- Card -------------------------------------------------------------------

  function listenButton(view, snap) {
    var live = !!(view && view.available);
    var listening = ns.controller.isListening(chronicleId);
    var joiningHere = snap.joining && snap.selectedId === chronicleId;
    var problem = listening && !!(snap.audioError || snap.suspended);
    var struck = !listening && !joiningHere;
    var dot = "";
    if (live) dot = problem || joiningHere ? "is-pending" : "is-joined";
    var label = !live
      ? "Escuchar: prendé la transmisión primero"
      : listening
        ? "Dejar de escuchar"
        : "Escuchar la banda";
    return (
      '<button type="button" class="btn-icon btn-icon--lg st-card-listen" data-st-action="listen"' +
      (live ? "" : ' aria-disabled="true"') + ' aria-label="' + label + '" title="' + label + '">' +
      '<i class="lucide soundtrack-icon' + (struck ? " is-struck" : "") + '" aria-hidden="true">' +
      ns.noteSvg + '<i class="soundtrack-dot ' + dot + '"></i></i></button>'
    );
  }

  function buildCard() {
    var snap = ns.controller.getSnapshot();
    var view = bandView();
    var ready = snap.ready && scoresLoaded;
    var live = !!(view && view.available);
    var hasSession = scores.some(function (s) {
      return s.in_session;
    });
    var hasChosen = !!(view && view.layers.length);
    var empty = ready && !hasSession && !hasChosen;
    var switchOff = !ready || (empty && !live);

    var html =
      '<div class="as-panel-head st-card-head"><h2>Banda de sonido</h2><div class="st-card-tools">' +
      '<button type="button" role="switch" class="app-switch app-switch--success" data-st-action="transmission"' +
      ' aria-checked="' + (live ? "true" : "false") + '"' +
      (switchOff || busy ? ' aria-disabled="true"' : "") +
      ' aria-label="Transmisión" title="' +
      (live ? "Transmisión prendida: tocar para terminarla" : "Transmisión apagada: tocar para empezarla") +
      '"><span class="app-switch-knob"></span></button>';
    if (ready && !empty) {
      html +=
        '<button type="button" class="btn-icon btn-icon--lg" data-st-action="prep" aria-label="Preparar la partida" title="Preparar la partida">' +
        ns.icons.html("settings") + "</button>";
    }
    html += listenButton(view, snap) + "</div></div>";

    if (!ready) {
      return html + '<p class="st-card-note">Cargando…</p>';
    }
    if (empty) {
      return (
        html +
        '<p class="st-card-note is-warn">Todavía no hay nada en la partida.</p>' +
        '<button type="button" class="btn btn--primary st-card-cta" data-st-action="prep">Preparar la partida</button>'
      );
    }

    html += '<div class="st-rows">';
    ns.icons.order.forEach(function (type) {
      var layer = channelLayer(view, type, null);
      html += ns.channelRow.html({
        type: type,
        layer: layer,
        name: layer ? layerName(layer) : "",
        live: live,
        iconButton: true,
      });
    });
    html += "</div>";
    if (snap.audioError && ns.controller.isListening(chronicleId)) {
      html += '<p class="app-msg error st-card-msg">No se pudo cargar el audio en este navegador.</p>';
    }
    if (errorText) html += '<p class="app-msg error st-card-msg" role="alert">' + esc(errorText) + "</p>";
    return html;
  }

  function isNarrator() {
    return ns.controller.getRole(chronicleId) === "narrator";
  }

  function renderAll() {
    if (!host) return;
    // The role is only known once the controller has loaded the chronicles.
    var narrator = isNarrator();
    host.classList.toggle("hidden", !narrator);
    if (narrator && !dataAsked) {
      dataAsked = true;
      releasePresence = ns.controller.observePresence(chronicleId);
      refreshScores(true);
      refreshParticipants();
    }
    if (!narrator) {
      closePick();
      if (ns.rosterAudio) ns.rosterAudio.update();
      return;
    }
    var view = bandView();
    checkUnknownScores(view);
    renderer.render();
    if (pickRenderer) pickRenderer.render();
    if (ns.rosterAudio) ns.rosterAudio.update();
    if (ns.sessionPrep) ns.sessionPrep.update();
  }

  // ---- Channel picker -----------------------------------------------------------

  function pickItemButtons(scoreId, playerId, name, live) {
    var who = playerId ? ' data-player="' + esc(playerId) + '"' : "";
    return (
      '<button type="button" class="btn-icon btn-icon--md btn-icon--round" data-pick="play" data-score="' +
      esc(scoreId) + '"' + who + (live ? "" : ' aria-disabled="true" title="Prendé la transmisión para que suene"') +
      ' aria-label="Reproducir ' + esc(name) + '">' + ns.icons.html("play") + "</button>" +
      '<button type="button" class="btn-icon btn-icon--md" data-pick="add" data-score="' + esc(scoreId) + '"' + who +
      ' aria-label="Dejar elegido en pausa: ' + esc(name) + '" title="Dejar elegido, en pausa">' +
      ns.icons.html("plus") + "</button>"
    );
  }

  function buildPickList() {
    var view = bandView();
    var live = !!(view && view.available);
    var t = ns.icons.types[pickType];
    var q = pickSearch.trim().toLowerCase();
    var all = sortedInSession(pickType);
    var list = all.filter(function (s) {
      return !q || s.name.toLowerCase().indexOf(q) >= 0;
    });
    if (!all.length) {
      return (
        '<p class="st-pick-empty">No hay ' + esc(t.plural.toLowerCase()) + " en la partida.</p>" +
        '<button type="button" class="btn btn--secondary" data-pick="prep">Preparar la partida</button>'
      );
    }
    if (!list.length) return '<p class="st-pick-empty">Nada coincide con la búsqueda.</p>';

    var general = channelLayer(view, pickType, null);
    var html = "";
    list.forEach(function (s) {
      var current = !!(general && general.score_id === s.id);
      var open = pickExpanded === s.id;
      html +=
        '<div class="st-pick-item' + (current ? " is-current" : "") + '">' +
        (current && general.sounding ? ns.icons.eq() : "") +
        '<span class="st-pick-name" title="' + esc(s.name) + '">' + esc(s.name) + "</span>" +
        pickItemButtons(s.id, null, s.name, live) +
        '<button type="button" class="btn-icon btn-icon--md' + (open ? " is-on" : "") +
        '" data-pick="players" data-score="' + esc(s.id) + '" aria-expanded="' + (open ? "true" : "false") +
        '" aria-label="Solo para un jugador: ' + esc(s.name) + '" title="Solo para un jugador">' +
        ns.icons.html("user") + "</button></div>";
      if (!open) return;
      html += '<div class="st-pick-players"><span class="st-pick-label">Solo para…</span>';
      var ps = players();
      if (!ps.length) html += '<span class="st-pick-empty">No hay jugadores en la crónica.</span>';
      ps.forEach(function (p) {
        var own = channelLayer(view, pickType, p.playerId);
        var has = !!(own && own.score_id === s.id);
        html +=
          '<div class="st-pick-player' + (has ? " is-current" : "") + '">' +
          (has && own.sounding ? ns.icons.eq() : "") +
          '<span class="st-pick-name">' + esc(p.name) + "</span>" +
          pickItemButtons(s.id, p.playerId, s.name + " para " + p.name, live) + "</div>";
      });
      html += "</div>";
    });
    return html;
  }

  function positionPick() {
    if (!pickEl || !host) return;
    var anchor = host.querySelector('[data-st-action="open-channel"][data-type="' + pickType + '"]');
    if (!anchor) return closePick();
    var r = anchor.getBoundingClientRect();
    var w = pickEl.offsetWidth;
    var h = pickEl.offsetHeight;
    // Opens to the left of the icon, over the characters column.
    var left = r.left - w - MARGIN;
    if (left < MARGIN) left = Math.min(r.right + MARGIN, global.innerWidth - MARGIN - w);
    var top = Math.min(r.top, global.innerHeight - MARGIN - h);
    pickEl.style.setProperty("--popover-left", Math.max(MARGIN, Math.round(left)) + "px");
    pickEl.style.setProperty("--popover-top", Math.max(MARGIN, Math.round(top)) + "px");
  }

  function openPick(type) {
    if (pickEl && pickType === type) return closePick(true);
    closePick();
    pickType = type;
    pickSearch = "";
    pickExpanded = null;
    var t = ns.icons.types[type];
    pickEl = document.createElement("div");
    pickEl.className = "app-popover st-pick";
    pickEl.setAttribute("role", "dialog");
    pickEl.setAttribute("aria-label", t.plural + " de la partida");
    pickEl.innerHTML =
      '<div class="st-pick-head">' + ns.icons.forType(type) +
      '<input type="search" class="app-input st-pick-search" placeholder="Buscar ' + esc(t.singular) +
      '…" aria-label="Buscar ' + esc(t.singular) + '"></div><div class="st-pick-list"></div>';
    document.body.appendChild(pickEl);
    var listEl = pickEl.querySelector(".st-pick-list");
    pickRenderer = ns.ui.createRenderer(listEl, buildPickList);
    pickRenderer.render();
    pickEl.addEventListener("click", onPickClick);
    pickEl.querySelector(".st-pick-search").addEventListener("input", function (e) {
      pickSearch = e.target.value;
      pickRenderer.render();
      positionPick();
    });
    positionPick();
    pickEl.querySelector(".st-pick-search").focus({ preventScroll: true });
  }

  function closePick(restoreFocus) {
    if (!pickEl) return;
    var type = pickType;
    if (pickRenderer) pickRenderer.destroy();
    pickRenderer = null;
    pickEl.remove();
    pickEl = null;
    pickType = null;
    if (restoreFocus && host) {
      var anchor = host.querySelector('[data-st-action="open-channel"][data-type="' + type + '"]');
      if (anchor) anchor.focus({ preventScroll: true });
    }
  }

  function onPickClick(e) {
    var btn = e.target.closest("[data-pick]");
    if (!btn || btn.getAttribute("aria-disabled") === "true") return;
    var action = btn.dataset.pick;
    var scoreId = btn.dataset.score;
    var playerId = btn.dataset.player || null;
    var cid = chronicleId;
    if (action === "prep") {
      closePick();
      return openPrep();
    }
    if (action === "players") {
      pickExpanded = pickExpanded === scoreId ? null : scoreId;
      pickRenderer.render();
      positionPick();
      return;
    }
    // Both replace whatever that channel had for that destination.
    run(function () {
      return ns.controller.play(cid, scoreId, { targetPlayerId: playerId, paused: action === "add" });
    });
  }

  // ---- Events -------------------------------------------------------------------

  function openPrep(type) {
    closePick();
    if (ns.sessionPrep) ns.sessionPrep.open({ type: type || null });
  }

  function onHostClick(e) {
    var btn = e.target.closest("[data-st-action]");
    if (!btn || !host.contains(btn)) return;
    if (btn.getAttribute("aria-disabled") === "true") return;
    var action = btn.dataset.stAction;
    var cid = chronicleId;
    if (action === "transmission") {
      var view = bandView();
      var on = !(view && view.available);
      if (on) {
        return run(function () {
          return ns.controller.setTransmission(cid, true);
        }, true);
      }
      return global.ABNShared.modal
        .confirm("¿Terminar la transmisión? Se corta para todos.", { confirmLabel: "Terminar" })
        .then(function (ok) {
          if (!ok) return;
          return run(function () {
            return ns.controller.setTransmission(cid, false);
          }, true);
        });
    }
    if (action === "prep") return openPrep();
    if (action === "listen") {
      return run(function () {
        return ns.controller.toggleListen(cid);
      }, true);
    }
    if (action === "open-channel") {
      e.stopPropagation();
      return openPick(btn.dataset.type);
    }
    var p = ns.channelRow.handle(btn);
    if (p) {
      run(function () {
        return p;
      });
    }
  }

  function onDocClick(e) {
    if (!pickEl) return;
    if (e.target.closest(".st-pick") || e.target.closest('[data-st-action="open-channel"]')) return;
    // A dialog on top (confirm, prep window) is not "outside".
    if (e.target.closest(".app-modal-overlay")) return;
    closePick();
  }

  function onDocKey(e) {
    if (e.key === "Escape" && pickEl) {
      e.stopPropagation();
      closePick(true);
    }
  }

  function onResize() {
    if (pickEl) positionPick();
  }

  function onVisibility() {
    if (document.visibilityState === "visible" && host) refreshScores(false);
  }

  // ---- Shared with the other narrator surfaces --------------------------------------

  /** null when not mounted (not a narrator, or not in Active Session). */
  function getContext() {
    if (!host || !isNarrator()) return null;
    return {
      chronicleId: chronicleId,
      scores: scores,
      scoresLoaded: scoresLoaded,
      sortedInSession: sortedInSession,
      layerName: layerName,
      players: players,
      channelLayer: channelLayer,
      setScores: setScores,
      run: run,
    };
  }

  // ---- Lifecycle ------------------------------------------------------------------

  function mount(opts) {
    destroy();
    var el = opts && opts.host;
    if (!el || !opts.chronicleId) return;
    host = el;
    chronicleId = opts.chronicleId;
    renderer = ns.ui.createRenderer(host, buildCard);
    host.addEventListener("click", onHostClick);
    document.addEventListener("click", onDocClick, true);
    document.addEventListener("keydown", onDocKey, true);
    document.addEventListener("visibilitychange", onVisibility);
    global.addEventListener("resize", onResize);
    unsubscribe = ns.controller.onChange(function () {
      if (dataAsked) checkUnknownPlayers();
      renderAll();
    });
    renderAll();
  }

  function destroy() {
    if (unsubscribe) unsubscribe();
    unsubscribe = null;
    if (releasePresence) releasePresence();
    releasePresence = null;
    if (scoresTimer) clearTimeout(scoresTimer);
    scoresTimer = null;
    closePick();
    if (ns.sessionPrep) ns.sessionPrep.close();
    if (ns.scoresRepo) ns.scoresRepo.close();
    if (ns.controller) ns.controller.stopPreview();
    document.removeEventListener("click", onDocClick, true);
    document.removeEventListener("keydown", onDocKey, true);
    document.removeEventListener("visibilitychange", onVisibility);
    global.removeEventListener("resize", onResize);
    if (renderer) renderer.destroy();
    renderer = null;
    if (host) {
      host.removeEventListener("click", onHostClick);
      host.innerHTML = "";
      host.classList.add("hidden");
    }
    host = null;
    chronicleId = null;
    scores = [];
    scoresLoaded = false;
    participants = [];
    requestedPlayers = {};
    unknownScoreAsked = {};
    errorText = "";
    busy = false;
    lastScoresFetch = 0;
    dataAsked = false;
  }

  ns.sessionCard = {
    mount: mount,
    destroy: destroy,
    getContext: getContext,
    refreshScores: refreshScores,
  };
})(window);
