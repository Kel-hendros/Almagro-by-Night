/**
 * Soundtrack roster audio - decorates the Active Session roster ("Personajes")
 * with one audio line per player: whether they listen and what they hear.
 *
 * The roster is owned by features/active-session (view.renderRoster replaces
 * the list's innerHTML). This module never owns that markup: it adds an
 * `.sa-audio` block to each card carrying data-player-id and re-adds it after
 * every roster re-render (MutationObserver) and on every soundtrack change
 * (called by narrator-bar.js). Players without a roster card get a minimal
 * card (name + audio line). Data comes from ABNSoundtrack.narratorBar.
 */
(function initSoundtrackRosterAudio(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var list = null;
  var observer = null;
  var expanded = {}; // playerId -> true
  var dragging = false;
  var pending = false;
  var handlers = {};

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cardsFor(root) {
    return Array.prototype.slice
      .call(root.querySelectorAll(".as-card[data-player-id]"))
      .filter(function (c) {
        return !!c.dataset.playerId;
      });
  }

  function focusKey() {
    var a = document.activeElement;
    if (!list || !a || !list.contains(a) || !a.dataset) return null;
    if (!a.dataset.srAction) return null; // buttons and the personal volume sliders
    return {
      action: a.dataset.srAction,
      player: a.dataset.player || "",
      layer: a.dataset.layer || "",
    };
  }

  function restoreFocus(key) {
    if (!key) return;
    var el = Array.prototype.slice
      .call(list.querySelectorAll("[data-sr-action]"))
      .filter(function (n) {
        return (
          n.dataset.srAction === key.action &&
          (n.dataset.player || "") === key.player &&
          (n.dataset.layer || "") === key.layer
        );
      })[0];
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }

  function layerRow(ctx, layer) {
    var name = ctx.layerName(layer);
    return (
      '<div class="sa-layer">' +
      '<span class="sa-layer-name">' + escapeHtml(name) + "</span>" +
      '<span class="sa-layer-type">' +
      escapeHtml(layer.type === "music" ? "Música" : layer.type === "yeite" ? "Yeite" : "Efecto") +
      "</span>" +
      '<input type="range" class="sp-slider" min="0" max="100" step="1" data-sr-action="volume" data-layer="' +
      escapeHtml(layer.id) + '" value="' + Math.round(Number(layer.volume) * 100) +
      '" aria-label="Volumen de ' + escapeHtml(name) + '">' +
      '<button type="button" class="btn-icon" data-sr-action="stop-layer" data-layer="' +
      escapeHtml(layer.id) + '" aria-label="Detener ' + escapeHtml(name) +
      '"><i data-lucide="square"></i></button></div>'
    );
  }

  /** Markup of the audio block for one player, plus whether it hears something different. */
  function audioBlock(ctx, view, presence, playerId) {
    var layers = view.layers;
    var entry = presence.filter(function (e) {
      return e && e.playerId === playerId;
    })[0];
    var listening = !!(entry && entry.listening);
    var general = layers.filter(function (l) {
      return l.type === "music" && !l.target_player_id;
    })[0];
    var personalMusic = layers.filter(function (l) {
      return l.type === "music" && l.target_player_id === playerId;
    })[0];
    var personalLoops = layers.filter(function (l) {
      return l.type !== "music" && l.loop && l.target_player_id === playerId;
    });
    var different = !!(personalMusic || personalLoops.length);

    var text;
    var warn = different;
    if (!listening) {
      text = "Sin audio: no se unió";
      warn = false;
    } else if (personalMusic) {
      text = "Música distinta: " + ctx.layerName(personalMusic);
    } else {
      text = general ? ctx.layerName(general) : "Sin música";
    }
    if (listening || different) {
      personalLoops.forEach(function (l) {
        text += " + " + ctx.layerName(l) + " en loop";
      });
    }
    var open = !!expanded[playerId];
    var personal = (personalMusic ? [personalMusic] : []).concat(personalLoops);

    var html =
      '<div class="sa-audio-row">' +
      '<button type="button" class="sa-line' + (warn ? " is-warn" : "") +
      '" data-sr-action="toggle" data-player="' + escapeHtml(playerId) +
      '" aria-expanded="' + (open ? "true" : "false") + '">' +
      '<span class="soundtrack-dot ' + (listening ? "is-joined" : "is-off") + '"></span>' +
      '<i data-lucide="music"></i>' +
      '<span class="sa-text">' + escapeHtml(text) + "</span>" +
      '<i data-lucide="' + (open ? "chevron-up" : "chevron-down") + '"></i></button>';
    if (different) {
      html +=
        '<button type="button" class="btn btn--secondary sa-back" data-sr-action="back-to-all" data-player="' +
        escapeHtml(playerId) + '">Volver a la de todos</button>';
    }
    html += "</div>";
    if (open) {
      html += '<div class="sa-layers">';
      if (!personal.length) html += '<span class="muted">No tiene capas propias.</span>';
      personal.forEach(function (l) {
        html += layerRow(ctx, l);
      });
      html += "</div>";
    }
    return { html: html, different: different };
  }

  function decorate() {
    if (!list) return;
    var ctx = ns.narratorBar && ns.narratorBar.getContext();
    var view = ctx && ns.controller.getBandView(ctx.chronicleId);
    var live = !!(view && view.available);
    var keep = focusKey();

    if (observer) observer.disconnect();

    // Minimal cards are ours: drop and rebuild them every time.
    Array.prototype.slice.call(list.querySelectorAll(".sa-minimal")).forEach(function (n) {
      n.remove();
    });

    if (!live) {
      list.classList.remove("has-minimal");
      cardsFor(list).forEach(function (card) {
        var old = card.querySelector(".sa-audio");
        if (old) old.remove();
        card.classList.remove("has-audio", "has-audio-different");
      });
    } else {
      var presence = ns.controller.getPresence(ctx.chronicleId);
      var seen = {};
      var isPlayer = {};
      var minimal = 0;
      ctx.players().forEach(function (p) {
        isPlayer[p.playerId] = true;
      });
      cardsFor(list).forEach(function (card) {
        seen[card.dataset.playerId] = true;
      });
      ctx.players().forEach(function (p) {
        if (seen[p.playerId]) return;
        minimal++;
        var card = document.createElement("article");
        card.className = "as-card as-card--minimal sa-minimal";
        card.dataset.playerId = p.playerId;
        card.innerHTML =
          '<div class="as-card-body"><h3>' + escapeHtml(p.name) + "</h3></div>";
        list.appendChild(card);
      });
      // The "no characters" hint is meaningless next to the minimal cards.
      list.classList.toggle("has-minimal", minimal > 0);
      cardsFor(list).forEach(function (card) {
        var pid = card.dataset.playerId;
        if (!isPlayer[pid]) {
          // Narrators' own characters get no audio line (they are not a listener target here).
          var stale = card.querySelector(".sa-audio");
          if (stale) stale.remove();
          card.classList.remove("has-audio", "has-audio-different");
          return;
        }
        var block = audioBlock(ctx, view, presence, pid);
        var host = card.querySelector(".sa-audio");
        if (!host) {
          host = document.createElement("div");
          host.className = "sa-audio";
          card.appendChild(host);
        }
        host.innerHTML = block.html;
        card.classList.add("has-audio");
        card.classList.toggle("has-audio-different", block.different);
        if (global.lucide) global.lucide.createIcons({ nodes: [host] });
      });
    }

    if (observer) {
      observer.takeRecords();
      observer.observe(list, { childList: true });
    }
    restoreFocus(keep);
  }

  /** Called by the bar after every render and by the observer after a roster re-render. */
  function update() {
    if (!list) return;
    // A drag on a personal volume slider must not lose its element.
    if (dragging) {
      pending = true;
      return;
    }
    pending = false;
    decorate();
  }

  function onClick(e) {
    var btn = e.target.closest("[data-sr-action]");
    if (!btn || !list.contains(btn) || btn.disabled) return;
    var ctx = ns.narratorBar && ns.narratorBar.getContext();
    if (!ctx) return;
    var action = btn.dataset.srAction;
    var playerId = btn.dataset.player;
    if (action === "toggle") {
      expanded[playerId] = !expanded[playerId];
      update();
      return;
    }
    if (action === "stop-layer") {
      var layerId = btn.dataset.layer;
      return ctx.run(function () {
        return ns.controller.stopLayer(layerId);
      });
    }
    if (action === "back-to-all") {
      var cid = ctx.chronicleId;
      var view = ns.controller.getBandView(cid);
      var loops = view
        ? view.layers.filter(function (l) {
            return l.type !== "music" && l.loop && l.target_player_id === playerId;
          })
        : [];
      return ctx.run(async function () {
        await ns.controller.stopPersonalMusic(cid, playerId);
        for (var i = 0; i < loops.length; i++) await ns.controller.stopLayer(loops[i].id);
      });
    }
  }

  function onInput(e) {
    var input = e.target.closest('input[type="range"][data-layer]');
    if (!input || !list.contains(input)) return;
    ns.controller.setLayerVolume(input.dataset.layer, Number(input.value) / 100);
  }

  function onPointerDown(e) {
    if (e.target.closest && e.target.closest('input[type="range"]')) dragging = true;
  }

  function onPointerEnd() {
    if (!dragging) return;
    dragging = false;
    if (pending) update();
  }

  function mount(listEl) {
    unmount();
    if (!listEl) return;
    list = listEl;
    handlers = { click: onClick, input: onInput, pointerdown: onPointerDown };
    list.addEventListener("click", handlers.click);
    list.addEventListener("input", handlers.input);
    list.addEventListener("pointerdown", handlers.pointerdown);
    document.addEventListener("pointerup", onPointerEnd, true);
    document.addEventListener("pointercancel", onPointerEnd, true);
    observer = new MutationObserver(function () {
      update();
    });
    observer.observe(list, { childList: true });
    update();
  }

  function unmount() {
    if (observer) observer.disconnect();
    observer = null;
    document.removeEventListener("pointerup", onPointerEnd, true);
    document.removeEventListener("pointercancel", onPointerEnd, true);
    if (list) {
      list.classList.remove("has-minimal");
      if (handlers.click) list.removeEventListener("click", handlers.click);
      if (handlers.input) list.removeEventListener("input", handlers.input);
      if (handlers.pointerdown) list.removeEventListener("pointerdown", handlers.pointerdown);
      Array.prototype.slice.call(list.querySelectorAll(".sa-minimal")).forEach(function (n) {
        n.remove();
      });
      Array.prototype.slice.call(list.querySelectorAll(".sa-audio")).forEach(function (n) {
        n.remove();
      });
      Array.prototype.slice.call(list.querySelectorAll(".has-audio")).forEach(function (n) {
        n.classList.remove("has-audio", "has-audio-different");
      });
    }
    handlers = {};
    list = null;
    expanded = {};
    dragging = false;
    pending = false;
  }

  ns.rosterAudio = {
    mount: mount,
    unmount: unmount,
    update: update,
  };
})(window);
