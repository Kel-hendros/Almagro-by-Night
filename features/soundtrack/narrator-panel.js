/**
 * Soundtrack narrator panel - view mounted in Active Session.
 * The band itself lives in ABNSoundtrack.controller (global), so leaving the
 * page does not stop it; this panel is only the control surface.
 */
(function initSoundtrackNarratorPanel(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var TENSION_THROTTLE_MS = 100;

  var host = null;
  var chronicleId = null;
  var unsubscribe = null;
  var els = {};
  var playersSig = "";
  var tensionTimer = null;
  var pendingTension = null;

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pieceOptions(selected) {
    return ns.presets.PIECES.map(function (p) {
      return (
        '<option value="' + escapeHtml(p.id) + '"' +
        (p.id === selected ? " selected" : "") + ">" + escapeHtml(p.name) + "</option>"
      );
    }).join("");
  }

  function layerOptions(selected) {
    var none = '<option value=""' + (!selected ? " selected" : "") + ">Ninguna</option>";
    return (
      none +
      ns.presets.LAYERS.map(function (l) {
        return (
          '<option value="' + escapeHtml(l.id) + '"' +
          (l.id === selected ? " selected" : "") + ">" + escapeHtml(l.name) + "</option>"
        );
      }).join("")
    );
  }

  function pieceName(id) {
    var p = ns.presets.getPiece(id);
    return p ? p.name : "";
  }

  function mount(container, opts) {
    destroy();
    host = container;
    chronicleId = opts.chronicleId;
    if (!host) return;

    host.innerHTML =
      '<div class="as-panel-head">' +
      "<h2>Banda de sonido</h2>" +
      '<span class="soundtrack-dot" data-role="dot"></span>' +
      "</div>" +
      '<div class="soundtrack-np-actions">' +
      '<button type="button" class="btn btn--primary" data-role="toggle">' +
      "Lanzar banda de sonido</button></div>" +
      '<div class="soundtrack-np-controls hidden" data-role="controls">' +
      '<label class="soundtrack-np-field"><span>Pieza</span>' +
      '<select class="soundtrack-np-select" data-role="piece">' + pieceOptions("") + "</select></label>" +
      '<label class="soundtrack-np-field"><span>Tensión</span>' +
      '<input type="range" min="0" max="100" step="1" data-role="tension" aria-label="Tensión">' +
      '<span class="soundtrack-np-value" data-role="tension-value"></span></label>' +
      '<button type="button" class="btn btn--secondary" data-role="playpause">Parar música</button>' +
      '<div class="soundtrack-np-players" data-role="players"></div>' +
      "</div>";

    ["dot", "toggle", "controls", "piece", "tension", "tension-value", "playpause", "players"].forEach(
      function (r) {
        els[r] = host.querySelector('[data-role="' + r + '"]');
      },
    );

    els.toggle.addEventListener("click", function () {
      if (ns.controller.getNarratorState(chronicleId)) ns.controller.endBand(chronicleId);
      else ns.controller.launchBand(chronicleId);
    });
    els.piece.addEventListener("change", function () {
      ns.controller.setNarratorState(chronicleId, { preset: els.piece.value });
    });
    els.tension.addEventListener("input", function () {
      var v = Number(els.tension.value) / 100;
      els["tension-value"].textContent = els.tension.value;
      pendingTension = v;
      if (tensionTimer) return;
      tensionTimer = setTimeout(function () {
        tensionTimer = null;
        if (pendingTension === null) return;
        ns.controller.setNarratorState(chronicleId, { tension: pendingTension });
        pendingTension = null;
      }, TENSION_THROTTLE_MS);
    });
    els.playpause.addEventListener("click", function () {
      var cur = ns.controller.getNarratorState(chronicleId);
      ns.controller.setNarratorState(chronicleId, { playing: !(cur && cur.playing) });
    });
    els.players.addEventListener("change", function (e) {
      var sel = e.target.closest("[data-player]");
      if (!sel) return;
      ns.controller.setPersonalLayer(chronicleId, sel.dataset.player, sel.value);
    });

    unsubscribe = ns.controller.onChange(render);
    render();
  }

  function renderPlayers(players, narratorState) {
    var sig = JSON.stringify([
      players.map(function (p) {
        return [p.playerId, p.joined, p.volume, p.nowPlaying, p.personalLayer];
      }),
      narratorState.layers,
    ]);
    if (sig === playersSig) return;
    playersSig = sig;
    if (!players.length) {
      els.players.innerHTML = '<p class="muted">Ningún jugador conectado a la banda todavía.</p>';
      return;
    }
    els.players.innerHTML = players
      .map(function (p) {
        var layer = narratorState.layers[p.playerId] || "";
        return (
          '<div class="soundtrack-np-player">' +
          '<span class="soundtrack-dot ' + (p.joined ? "is-joined" : "is-alert") + '"></span>' +
          '<span class="soundtrack-np-player-name">' + escapeHtml(p.name || "Jugador") + "</span>" +
          '<span class="soundtrack-np-player-info">' +
          (p.joined
            ? (p.nowPlaying ? escapeHtml(pieceName(p.nowPlaying)) + " · " : "") +
              "vol " + Math.round((p.volume || 0) * 100)
            : "sin unirse") +
          "</span>" +
          '<select class="soundtrack-np-select" data-player="' + escapeHtml(p.playerId) +
          '" aria-label="Capa personal">' + layerOptions(layer) + "</select>" +
          "</div>"
        );
      })
      .join("");
  }

  function render() {
    if (!host || !els.toggle) return;
    var st = ns.controller.getNarratorState(chronicleId);
    var live = !!st;
    els.toggle.textContent = live ? "Terminar banda" : "Lanzar banda de sonido";
    els.toggle.classList.toggle("btn--danger", live);
    els.toggle.classList.toggle("btn--primary", !live);
    els.dot.className = "soundtrack-dot " + (live ? "is-joined" : "");
    els.controls.classList.toggle("hidden", !live);
    if (!live) {
      playersSig = "";
      return;
    }
    if (els.piece.value !== st.preset) els.piece.value = st.preset;
    if (global.document.activeElement !== els.tension) {
      els.tension.value = String(Math.round(st.tension * 100));
      els["tension-value"].textContent = els.tension.value;
    }
    els.playpause.textContent = st.playing ? "Parar música" : "Reproducir música";
    renderPlayers(ns.controller.getPlayers(chronicleId), st);
  }

  function destroy() {
    if (unsubscribe) unsubscribe();
    unsubscribe = null;
    if (tensionTimer) clearTimeout(tensionTimer);
    tensionTimer = null;
    pendingTension = null;
    if (host) host.innerHTML = "";
    host = null;
    chronicleId = null;
    els = {};
    playersSig = "";
  }

  ns.narratorPanel = {
    mount: mount,
    destroy: destroy,
  };
})(window);
