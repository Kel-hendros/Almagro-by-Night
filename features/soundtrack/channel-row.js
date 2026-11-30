/**
 * Soundtrack channel row + small UI helpers shared by the narrator surfaces
 * (session card, roster lines, channel picker, prep window).
 *
 * A channel row is one sound of one channel (music / effect / yeite):
 *   [channel icon] [sounding bars] name [once|loop] [play|pause] [volume] [remove]
 * The same markup is used for what everyone hears (session card) and for what
 * only one player hears (roster card, `personal`).
 *
 * Actions are plain data attributes (data-st-action + data-layer...), handled
 * by channelRow.handle() from each surface's delegated click listener.
 */
(function initSoundtrackChannelRow(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var VOLUME_STEPS = 5;

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function friendlyError(e) {
    var msg = (e && e.message) || String(e || "");
    if (msg.indexOf("soundtrack_not_live") >= 0) return "Prendé la transmisión para que suene.";
    if (msg.indexOf("score_not_found") >= 0) return "Esa partitura ya no existe.";
    if (msg.indexOf("layer_not_found") >= 0) return "Ese sonido ya no está elegido.";
    if (msg.indexOf("target_not_participant") >= 0) return "Ese jugador ya no participa de la crónica.";
    if (msg.indexOf("not_authorized") >= 0) return "No tenés permiso para controlar la banda.";
    if (msg.indexOf("No se pudo") === 0) return msg; // already written for the user
    return "No se pudo completar la acción: " + msg;
  }

  /**
   * innerHTML renderer that does not fight the user: skips identical markup,
   * waits while a control is pressed (replacing it would lose the click) and
   * keeps keyboard focus on the same control across re-renders.
   */
  function createRenderer(root, build) {
    var last = null;
    var down = false;
    var pending = false;
    var timer = null;

    function focusKey() {
      var a = document.activeElement;
      if (!a || !root.contains(a) || !a.dataset) return null;
      return a.tagName + JSON.stringify(a.dataset);
    }

    function restoreFocus(key) {
      if (!key) return;
      var all = root.querySelectorAll("button, input, [tabindex]");
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.tagName + JSON.stringify(el.dataset) === key) {
          if (!el.disabled) el.focus({ preventScroll: true });
          return;
        }
      }
    }

    function render() {
      if (down) {
        pending = true;
        return;
      }
      pending = false;
      var html = build();
      if (html === last) return;
      var key = focusKey();
      last = html;
      root.innerHTML = html;
      if (global.lucide) global.lucide.createIcons({ nodes: [root] });
      restoreFocus(key);
    }

    function onDown(e) {
      if (e.target.closest && e.target.closest("button")) {
        down = true;
        clearTimeout(timer);
      }
    }

    function onUp() {
      if (!down) return;
      clearTimeout(timer);
      // One tick later, so the click that follows pointerup still finds its node.
      timer = setTimeout(function () {
        down = false;
        if (pending) render();
      }, 0);
    }

    root.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onUp, true);

    return {
      render: render,
      destroy: function () {
        clearTimeout(timer);
        root.removeEventListener("pointerdown", onDown);
        document.removeEventListener("pointerup", onUp, true);
        document.removeEventListener("pointercancel", onUp, true);
      },
    };
  }

  function volumeLevel(layer) {
    return Math.max(0, Math.min(VOLUME_STEPS, Math.round(Number(layer.volume) * VOLUME_STEPS)));
  }

  /**
   * opts: { type, layer (or null), name, live, iconButton, personal, removable }.
   * layer.sounding comes from controller.getBandView().
   */
  function html(opts) {
    var icons = ns.icons;
    var t = icons.types[opts.type] || icons.types.music;
    var layer = opts.layer;
    var sounding = !!(layer && layer.sounding);
    var cls =
      "st-row" +
      (opts.personal ? " is-personal" : "") +
      (sounding ? " is-sounding" : "") +
      (layer ? "" : " is-empty");
    var out = '<div class="' + cls + '">';

    if (opts.iconButton) {
      out +=
        '<button type="button" class="btn-icon btn-icon--lg st-row-icon" data-st-action="open-channel" data-type="' +
        escapeHtml(opts.type) + '" aria-haspopup="dialog" aria-label="Elegir ' + escapeHtml(t.singular) +
        '" title="Elegir ' + escapeHtml(t.singular) + '">' + icons.forType(opts.type) + "</button>";
    } else {
      out += '<span class="st-row-icon st-row-icon--static">' + icons.forType(opts.type) + "</span>";
    }

    if (!layer) {
      return out + '<span class="st-row-name">Nada elegido</span></div>';
    }

    var name = escapeHtml(opts.name);
    var id = escapeHtml(layer.id);
    var loop = layer.loop !== false;
    if (sounding) out += icons.eq("st-row-eq");
    out += '<span class="st-row-name" title="' + name + '">' + name + "</span>";

    out +=
      '<button type="button" class="btn-icon btn-icon--md st-row-mode" data-st-action="toggle-loop" data-layer="' + id +
      '" data-loop="' + (loop ? "1" : "0") + '" aria-label="' +
      (loop ? "En loop: tocar para que suene una vez" : "Una vez: tocar para que suene en loop") +
      '" title="' + (loop ? "En loop" : "Una vez") + '">' +
      icons.html(loop ? "infinity" : "arrow-right-to-line") + "</button>";

    var canPlay = !!opts.live;
    out +=
      '<button type="button" class="btn-icon btn-icon--md btn-icon--round st-row-play" data-st-action="' +
      (sounding ? "pause" : "play") + '" data-layer="' + id + '"' +
      (sounding || canPlay ? "" : ' aria-disabled="true" title="Prendé la transmisión para que suene"') +
      ' aria-label="' + (sounding ? "Pausar " : "Reproducir ") + name + '">' +
      icons.html(sounding ? "pause" : "play") + "</button>";

    var level = volumeLevel(layer);
    out += '<div class="st-vol" role="group" aria-label="Volumen de ' + name + '">';
    for (var i = 1; i <= VOLUME_STEPS; i++) {
      out +=
        '<button type="button" class="st-vol-step' + (i <= level ? " is-on" : "") +
        '" data-st-action="volume" data-layer="' + id + '" data-level="' + i +
        '" aria-label="Volumen ' + i + " de " + VOLUME_STEPS + '"' +
        (i === level ? ' aria-current="true"' : "") + "></button>";
    }
    out += "</div>";

    if (opts.removable) {
      out +=
        '<button type="button" class="btn-icon btn-icon--md btn-icon--plain st-row-remove" data-st-action="remove" data-layer="' +
        id + '" aria-label="Quitar ' + name + ' y volver a lo de todos" title="Quitar">' +
        icons.html("trash-2") + "</button>";
    }
    return out + "</div>";
  }

  /**
   * Run the action of a row button. Returns a promise, or null when the
   * button is not a row action (the surface handles it).
   */
  function handle(btn) {
    var action = btn.dataset.stAction;
    var layerId = btn.dataset.layer;
    if (!layerId) return null;
    if (btn.getAttribute("aria-disabled") === "true") return Promise.resolve();
    var c = ns.controller;
    if (action === "play") return c.setLayerPaused(layerId, false);
    if (action === "pause") return c.setLayerPaused(layerId, true);
    if (action === "toggle-loop") return c.setLayerLoop(layerId, btn.dataset.loop !== "1");
    if (action === "remove") return c.stopLayer(layerId);
    if (action === "volume") {
      c.setLayerVolume(layerId, Number(btn.dataset.level) / VOLUME_STEPS);
      return Promise.resolve();
    }
    return null;
  }

  ns.ui = { escapeHtml: escapeHtml, friendlyError: friendlyError, createRenderer: createRenderer };
  ns.channelRow = { html: html, handle: handle };
})(window);
