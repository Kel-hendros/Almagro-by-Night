/**
 * Soundtrack roster audio - decorates the Active Session roster ("Personajes")
 * with the audio of each player: a status line (listens to what everyone
 * hears / no audio / hears something of their own) and, when the narrator sent
 * them something of their own, the same channel rows as the session card
 * (channel-row.js) in the "personal" look, each with a trash button that
 * removes it and takes the player back to what everyone hears.
 *
 * The roster is owned by features/active-session (view.renderRoster replaces
 * the list's innerHTML). This module never owns that markup: it adds an
 * `.sa-audio` block to each card carrying data-player-id and re-adds it after
 * every roster re-render (MutationObserver) and on every soundtrack change
 * (called by session-card.js). Players without a roster card get a minimal
 * card (name + audio). Data comes from ABNSoundtrack.sessionCard.getContext().
 */
(function initSoundtrackRosterAudio(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var list = null;
  var observer = null;
  var down = false;
  var pending = false;
  var timer = null;
  var handlers = {};

  function esc(s) {
    return ns.ui.escapeHtml(s);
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
    if (!list || !a || !list.contains(a) || !a.dataset || !a.dataset.stAction) return null;
    return JSON.stringify(a.dataset);
  }

  function restoreFocus(key) {
    if (!key) return;
    var all = list.querySelectorAll("[data-st-action]");
    for (var i = 0; i < all.length; i++) {
      if (JSON.stringify(all[i].dataset) === key) {
        all[i].focus({ preventScroll: true });
        return;
      }
    }
  }

  /** Markup of the audio block for one player. */
  function audioBlock(ctx, view, presence, playerId) {
    var live = !!view.available;
    var entry = presence.filter(function (e) {
      return e && e.playerId === playerId;
    })[0];
    var listening = live && !!(entry && entry.listening);
    var own = ns.icons.order
      .map(function (type) {
        return ctx.channelLayer(view, type, playerId);
      })
      .filter(Boolean);

    var html = "";
    if (live) {
      var text = !listening
        ? "Sin audio: no se unió"
        : own.length
          ? "Escucha algo propio"
          : "Escucha lo de todos";
      html +=
        '<div class="sa-line' + (own.length ? " is-own" : "") + '">' +
        '<span class="soundtrack-dot ' + (listening ? "is-joined" : "is-off") + '"></span>' +
        '<span class="sa-text">' + esc(text) + "</span></div>";
    }
    own.forEach(function (layer) {
      html += ns.channelRow.html({
        type: layer.type,
        layer: layer,
        name: ctx.layerName(layer),
        live: live,
        personal: true,
        removable: true,
      });
    });
    return { html: html, own: own.length > 0 };
  }

  function clearCard(card) {
    var old = card.querySelector(".sa-audio");
    if (old) old.remove();
    card.classList.remove("has-audio", "has-audio-own");
  }

  function decorate() {
    if (!list) return;
    var ctx = ns.sessionCard && ns.sessionCard.getContext();
    var view = ctx && ns.controller.getBandView(ctx.chronicleId);
    var keep = focusKey();

    if (observer) observer.disconnect();

    // Minimal cards are ours: drop and rebuild them every time.
    Array.prototype.slice.call(list.querySelectorAll(".sa-minimal")).forEach(function (n) {
      n.remove();
    });

    // Nothing to say: the band is off and nobody has anything of their own.
    var relevant = !!(view && (view.available || view.layers.some(function (l) {
      return !!l.target_player_id;
    })));
    if (!relevant) {
      list.classList.remove("has-minimal");
      cardsFor(list).forEach(clearCard);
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
        card.innerHTML = '<div class="as-card-body"><h3>' + esc(p.name) + "</h3></div>";
        list.appendChild(card);
      });
      // The "no characters" hint is meaningless next to the minimal cards.
      list.classList.toggle("has-minimal", minimal > 0);
      cardsFor(list).forEach(function (card) {
        var pid = card.dataset.playerId;
        // Narrators' own characters get no audio (they are not a listener target here).
        if (!isPlayer[pid]) return clearCard(card);
        var block = audioBlock(ctx, view, presence, pid);
        if (!block.html) return clearCard(card);
        var host = card.querySelector(".sa-audio");
        if (!host) {
          host = document.createElement("div");
          host.className = "sa-audio";
          card.appendChild(host);
        }
        if (host._html !== block.html) {
          host._html = block.html;
          host.innerHTML = block.html;
          if (global.lucide) global.lucide.createIcons({ nodes: [host] });
        }
        card.classList.add("has-audio");
        card.classList.toggle("has-audio-own", block.own);
      });
    }

    if (observer) {
      observer.takeRecords();
      observer.observe(list, { childList: true });
    }
    restoreFocus(keep);
  }

  /** Called by the session card after every render and by the observer after a roster re-render. */
  function update() {
    if (!list) return;
    // A pressed button must not lose its element between pointerdown and click.
    if (down) {
      pending = true;
      return;
    }
    pending = false;
    decorate();
  }

  function onClick(e) {
    var btn = e.target.closest("[data-st-action]");
    if (!btn || !list.contains(btn)) return;
    var ctx = ns.sessionCard && ns.sessionCard.getContext();
    if (!ctx) return;
    var p = ns.channelRow.handle(btn);
    if (p) {
      e.stopPropagation();
      ctx.run(function () {
        return p;
      });
    }
  }

  function onPointerDown(e) {
    if (e.target.closest && e.target.closest(".sa-audio button")) {
      down = true;
      clearTimeout(timer);
    }
  }

  function onPointerEnd() {
    if (!down) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      down = false;
      if (pending) update();
    }, 0);
  }

  function mount(listEl) {
    unmount();
    if (!listEl) return;
    list = listEl;
    handlers = { click: onClick, pointerdown: onPointerDown };
    list.addEventListener("click", handlers.click);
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
    clearTimeout(timer);
    document.removeEventListener("pointerup", onPointerEnd, true);
    document.removeEventListener("pointercancel", onPointerEnd, true);
    if (list) {
      list.classList.remove("has-minimal");
      if (handlers.click) list.removeEventListener("click", handlers.click);
      if (handlers.pointerdown) list.removeEventListener("pointerdown", handlers.pointerdown);
      Array.prototype.slice.call(list.querySelectorAll(".sa-minimal")).forEach(function (n) {
        n.remove();
      });
      cardsFor(list).forEach(clearCard);
    }
    handlers = {};
    list = null;
    down = false;
    pending = false;
  }

  ns.rosterAudio = {
    mount: mount,
    unmount: unmount,
    update: update,
  };
})(window);
