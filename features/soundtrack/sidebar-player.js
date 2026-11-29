/**
 * Soundtrack sidebar player - menu item + popover for every logged-in user.
 * States: no band (greyed, tooltip) / band live not joined (red blinking dot)
 * / joined (green dot). Only the band's chronicle name is shown, never score
 * names. Rendering is incremental so the volume slider keeps focus.
 *
 * Joining = listening: a small speaker button (shared with the narrator bar
 * through ns.listenButton) turns it on and off. Players never play/pause the
 * band; only the narrator does.
 */
(function initSoundtrackSidebarPlayer(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var TOOLTIP =
    "Cuando tu Narrador comience una banda de sonido, verás los controles acá.";
  var SOURCE_URL = "https://github.com/Kel-hendros/Almagro-by-Night";
  var MARGIN = 8;

  var popoverEl = null;
  var open = false;
  var listOpen = false;
  var unsubscribe = null;
  var els = {};
  var retryHint = false;
  var docClickHandler = null;
  var docKeyHandler = null;
  var resizeHandler = null;

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /**
   * The speaker button shared by the narrator bar and this popover: the same
   * markup and wording everywhere. Both icons are in the markup and the
   * `is-on` class picks one, so the button can be updated without re-rendering.
   */
  var listenButton = {
    html: function (listening, disabled, role) {
      var label = listening ? "Dejar de escuchar" : "Unirse";
      return (
        '<button type="button" class="btn-icon soundtrack-listen' + (listening ? " is-on" : "") + '"' +
        ' data-action="listen"' + (role ? ' data-role="' + role + '"' : "") +
        ' aria-pressed="' + (listening ? "true" : "false") + '" aria-label="' + label +
        '" title="' + label + '"' + (disabled ? " disabled" : "") + ">" +
        '<span class="soundtrack-listen-on"><i data-lucide="volume-2"></i></span>' +
        '<span class="soundtrack-listen-off"><i data-lucide="volume-x"></i></span></button>'
      );
    },
    apply: function (el, listening, disabled) {
      var label = listening ? "Dejar de escuchar" : "Unirse";
      el.classList.toggle("is-on", !!listening);
      el.setAttribute("aria-pressed", listening ? "true" : "false");
      el.setAttribute("aria-label", label);
      el.title = label;
      el.disabled = !!disabled;
    },
  };

  function ensurePopover() {
    if (popoverEl) return;
    popoverEl = document.createElement("div");
    popoverEl.className = "soundtrack-popover hidden";
    popoverEl.innerHTML =
      '<div class="soundtrack-popover-head">' +
      '<span class="soundtrack-dot" data-role="dot"></span>' +
      '<span class="soundtrack-source" data-role="source"></span>' +
      '<button type="button" class="soundtrack-band-count hidden" data-role="count"></button>' +
      "</div>" +
      '<div class="soundtrack-band-list hidden" data-role="list"></div>' +
      '<div class="soundtrack-controls">' +
      listenButton.html(false, false, "join") +
      '<label class="soundtrack-volume"><i data-lucide="volume-2"></i>' +
      '<input type="range" min="0" max="100" step="1" data-role="volume" aria-label="Volumen"></label>' +
      "</div>" +
      '<button type="button" class="btn btn--secondary soundtrack-activate hidden" data-role="activate">Activar audio</button>' +
      '<p class="soundtrack-message hidden" data-role="message" role="status"></p>' +
      '<div class="soundtrack-popover-foot">' +
      '<a href="' + SOURCE_URL + '" target="_blank" rel="noopener noreferrer">Código fuente</a>' +
      "</div>";
    document.body.appendChild(popoverEl);
    ["dot", "source", "count", "list", "join", "activate", "volume", "message"].forEach(
      function (r) {
        els[r] = popoverEl.querySelector('[data-role="' + r + '"]');
      },
    );

    els.join.addEventListener("click", function () {
      // toggleListen runs join() (engine.prime() included) synchronously, so the
      // audio unlock stays inside this click.
      ns.controller.toggleListen(ns.controller.getSnapshot().selectedId);
    });
    els.activate.addEventListener("click", function () {
      // Audio blocked by the browser: retry inside this click (user gesture).
      ns.engine.resume().then(function (running) {
        retryHint = !running;
        render(ns.controller.getSnapshot());
      });
    });
    els.volume.addEventListener("input", function () {
      ns.controller.setVolume(Number(els.volume.value) / 100);
    });
    els.count.addEventListener("click", function () {
      listOpen = !listOpen;
      els.list.classList.toggle("hidden", !listOpen);
      position();
    });
    els.list.addEventListener("click", function (e) {
      var item = e.target.closest("[data-chronicle]");
      if (!item) return;
      listOpen = false;
      els.list.classList.add("hidden");
      ns.controller.selectBand(item.dataset.chronicle);
      position();
    });

    docClickHandler = function (e) {
      if (!open) return;
      if (e.target.closest(".soundtrack-popover") || e.target.closest("#menu-soundtrack")) return;
      closePopover();
    };
    docKeyHandler = function (e) {
      if (open && e.key === "Escape") closePopover();
    };
    resizeHandler = function () {
      if (open) position();
    };
    document.addEventListener("click", docClickHandler);
    document.addEventListener("keydown", docKeyHandler);
    global.addEventListener("resize", resizeHandler);
    if (global.lucide) global.lucide.createIcons({ nodes: [popoverEl] });
  }

  /** Place the popover next to the menu item's real position, on screen. */
  function position() {
    var item = document.getElementById("menu-soundtrack");
    if (!popoverEl || !item) return;
    var r = item.getBoundingClientRect();
    var w = popoverEl.offsetWidth;
    var h = popoverEl.offsetHeight;
    var vw = global.innerWidth;
    var vh = global.innerHeight;
    var left = r.right + MARGIN;
    if (left + w > vw - MARGIN) left = vw - MARGIN - w;
    left = Math.max(MARGIN, left);
    var top = r.bottom - h;
    if (top < MARGIN) top = MARGIN;
    if (top + h > vh - MARGIN) top = Math.max(MARGIN, vh - MARGIN - h);
    popoverEl.style.setProperty("--soundtrack-left", Math.round(left) + "px");
    popoverEl.style.setProperty("--soundtrack-top", Math.round(top) + "px");
  }

  function render(snap) {
    if (!snap.suspended) retryHint = false;
    // Fallback: if the browser still blocks audio, show the sandbox's own
    // "Activar audio" button (a click inside that frame is always accepted).
    if (ns.engine) ns.engine.setFrameVisible(snap.suspended && open);
    var li = document.getElementById("menu-soundtrack");
    if (!li) return;
    var hasBand = snap.bands.length > 0 && !!snap.selectedId;
    var dotClass = !hasBand ? "" : snap.joined ? "is-joined" : "is-alert";

    li.classList.toggle("is-disabled", !hasBand);
    li.title = hasBand ? "" : TOOLTIP;
    var menuDot = li.querySelector(".soundtrack-dot");
    if (menuDot) menuDot.className = "soundtrack-dot " + dotClass;
    var menuCount = li.querySelector(".soundtrack-count");
    if (menuCount) menuCount.textContent = snap.bands.length > 1 ? "(" + snap.bands.length + ")" : "";

    if (!hasBand && open) closePopover();
    if (!popoverEl) return;

    var sel = snap.bands.filter(function (b) {
      return b.chronicleId === snap.selectedId;
    })[0];
    els.dot.className = "soundtrack-dot " + dotClass;
    els.source.textContent = sel ? sel.name : "";

    var multi = snap.bands.length > 1;
    els.count.classList.toggle("hidden", !multi);
    els.count.textContent = multi ? "(" + snap.bands.length + ")" : "";
    if (!multi) {
      listOpen = false;
      els.list.classList.add("hidden");
    }
    els.list.innerHTML = snap.bands
      .map(function (b) {
        return (
          '<button type="button" class="soundtrack-band-item' +
          (b.chronicleId === snap.selectedId ? " is-active" : "") +
          '" data-chronicle="' + escapeHtml(b.chronicleId) + '">' +
          escapeHtml(b.name) + "</button>"
        );
      })
      .join("");

    listenButton.apply(els.join, snap.joined, !!snap.joining);
    els.activate.classList.toggle("hidden", !(snap.joined && snap.suspended));
    var vol = String(Math.round(snap.volume * 100));
    if (els.volume.value !== vol && global.document.activeElement !== els.volume) {
      els.volume.value = vol;
    }

    var msg = "";
    if (snap.audioError) {
      msg = "No se pudo cargar el audio (" + snap.audioError + "). Tocá el parlante para reintentar.";
    } else if (snap.suspended) {
      msg = retryHint
        ? "Tocá de nuevo para activar el audio. Si sigue bloqueado, usá el botón «Activar audio» de abajo a la izquierda."
        : "El navegador bloqueó el audio. Tocá «Activar audio» para escuchar.";
    }
    els.message.textContent = msg;
    els.message.classList.toggle("hidden", !msg);
    if (open) position();
  }

  function openPopover() {
    var snap = ns.controller.getSnapshot();
    if (!snap.bands.length) return;
    ensurePopover();
    open = true;
    popoverEl.classList.remove("hidden");
    render(ns.controller.getSnapshot());
    position();
  }

  function closePopover() {
    open = false;
    listOpen = false;
    if (popoverEl) popoverEl.classList.add("hidden");
    if (ns.engine) ns.engine.setFrameVisible(false);
  }

  function togglePopover() {
    if (open) closePopover();
    else openPopover();
  }

  function init() {
    if (unsubscribe) return;
    unsubscribe = ns.controller.onChange(render);
    render(ns.controller.getSnapshot());
  }

  function destroy() {
    if (unsubscribe) unsubscribe();
    unsubscribe = null;
    closePopover();
    if (docClickHandler) document.removeEventListener("click", docClickHandler);
    if (docKeyHandler) document.removeEventListener("keydown", docKeyHandler);
    if (resizeHandler) global.removeEventListener("resize", resizeHandler);
    docClickHandler = docKeyHandler = resizeHandler = null;
    if (popoverEl) popoverEl.remove();
    popoverEl = null;
    retryHint = false;
    if (ns.engine) ns.engine.setFrameVisible(false);
    els = {};
  }

  ns.listenButton = listenButton;
  ns.sidebarPlayer = {
    init: init,
    destroy: destroy,
    togglePopover: togglePopover,
  };
})(window);
