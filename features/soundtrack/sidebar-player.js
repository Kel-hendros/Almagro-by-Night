/**
 * Soundtrack sidebar player - one music-note item + popup for every logged-in user.
 * The note is struck through when you are not connected and shows a dot: red
 * blinking (band live, not connected), amber (connecting / audio problem), green
 * (connected), none (no band). Expanded it also shows the chronicle name;
 * collapsed only the icon. The popup has the status, one switch per live band
 * (one connected at a time), the local volume (disabled while not connected),
 * "Activar audio" when the browser blocks audio, and the source link. It opens
 * by itself when something goes wrong. Only chronicle names are shown, never
 * score names. Rendering is incremental so controls keep focus.
 *
 * Connecting = listening. Players never play/pause the band; only the narrator
 * does. ns.listenButton (speaker button) is only used by the narrator bar.
 */
(function initSoundtrackSidebarPlayer(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var NOTE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle>' +
    '<path class="soundtrack-strike" d="M3 3l18 18"></path></svg>';
  var TOOLTIP =
    "Cuando tu Narrador comience una banda de sonido, verás los controles acá.";
  var SOURCE_URL = "https://github.com/Kel-hendros/Almagro-by-Night";
  var MARGIN = 8;

  var popoverEl = null;
  var open = false;
  var lastProblem = "";
  var listKey = null;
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
    popoverEl.setAttribute("role", "dialog");
    popoverEl.setAttribute("aria-label", "Banda de sonido");
    popoverEl.innerHTML =
      '<div class="soundtrack-status">' +
      '<i class="soundtrack-icon soundtrack-icon--large" aria-hidden="true" data-role="icon">' + NOTE_SVG +
      '<i class="soundtrack-dot" data-role="dot"></i></i>' +
      '<span class="soundtrack-status-text" data-role="status" role="status"></span></div>' +
      '<div class="soundtrack-bands">' +
      '<span class="soundtrack-section-label">Bandas activas</span>' +
      '<div class="soundtrack-band-list" data-role="list"></div></div>' +
      '<div class="soundtrack-controls" data-role="controls">' +
      '<label class="soundtrack-volume"><i data-lucide="volume-2"></i>' +
      '<input type="range" min="0" max="100" step="1" data-role="volume" aria-label="Volumen"></label>' +
      '<span class="soundtrack-volume-value" data-role="volumeValue"></span></div>' +
      '<button type="button" class="btn btn--secondary soundtrack-activate hidden" data-role="activate">Activar audio</button>' +
      '<p class="soundtrack-message hidden" data-role="message"></p>' +
      '<div class="soundtrack-popover-foot">' +
      '<a href="' + SOURCE_URL + '" target="_blank" rel="noopener noreferrer">Código fuente</a>' +
      "</div>";
    document.body.appendChild(popoverEl);
    ["icon", "dot", "status", "list", "controls", "activate", "volume", "volumeValue", "message"].forEach(
      function (r) {
        els[r] = popoverEl.querySelector('[data-role="' + r + '"]');
      },
    );

    els.list.addEventListener("click", function (e) {
      var sw = e.target.closest("[data-chronicle]");
      if (!sw || sw.disabled) return;
      // toggleListen runs join()/selectBand() (engine.prime() included)
      // synchronously, so the audio unlock stays inside this click.
      retryHint = false;
      ns.controller.toggleListen(sw.dataset.chronicle);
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

  /** Place the popup next to the menu item's real position, on screen. */
  function position() {
    var item = document.getElementById("menu-soundtrack");
    if (!popoverEl || !item) return;
    var r = item.getBoundingClientRect();
    var w = popoverEl.offsetWidth;
    var h = popoverEl.offsetHeight;
    var vw = global.innerWidth;
    var vh = global.innerHeight;
    var left;
    var top;
    if (global.matchMedia && global.matchMedia("(max-width: 980px)").matches) {
      // Narrow layout: the item sits in a bottom row, so open above it.
      left = r.left + r.width / 2 - w / 2;
      top = r.top - h - MARGIN;
    } else {
      left = r.right + MARGIN;
      top = r.bottom - h;
    }
    if (left + w > vw - MARGIN) left = vw - MARGIN - w;
    left = Math.max(MARGIN, left);
    if (top + h > vh - MARGIN) top = vh - MARGIN - h;
    top = Math.max(MARGIN, top);
    popoverEl.style.setProperty("--soundtrack-left", Math.round(left) + "px");
    popoverEl.style.setProperty("--soundtrack-top", Math.round(top) + "px");
  }

  /** Connection state shown by the icon and the dot. */
  function describe(snap, hasBand) {
    var problem = !!(snap.audioError || snap.suspended);
    var kind;
    var text;
    if (!hasBand) {
      kind = "none";
      text = "No hay banda";
    } else if (snap.audioError) {
      kind = "problem";
      text = "No se pudo conectar";
    } else if (snap.suspended) {
      kind = "problem";
      text = "El navegador bloqueó el audio";
    } else if (snap.joining) {
      kind = "pending";
      text = "Conectando…";
    } else if (snap.joined) {
      kind = "joined";
      text = "Conectado";
    } else {
      kind = "alert";
      text = "No estás conectado";
    }
    return {
      kind: kind,
      text: text,
      problem: problem,
      struck: !snap.joined && !snap.joining,
      dot: { none: "", alert: "is-alert", pending: "is-pending", problem: "is-pending", joined: "is-joined" }[kind],
    };
  }

  function bandsKey(snap) {
    return snap.bands
      .map(function (b) {
        return b.chronicleId + "\u0001" + b.name;
      })
      .join("\u0002");
  }

  function renderBandList(snap, connectedOn) {
    var key = bandsKey(snap);
    if (key !== listKey) {
      listKey = key;
      els.list.innerHTML = snap.bands
        .map(function (b) {
          return (
            '<div class="soundtrack-band-row"><span class="soundtrack-band-name">' + escapeHtml(b.name) +
            '</span><button type="button" role="switch" class="soundtrack-switch" data-chronicle="' +
            escapeHtml(b.chronicleId) + '" aria-checked="false" aria-label="Conectarse a ' +
            escapeHtml(b.name) + '"><span class="soundtrack-switch-knob"></span></button></div>'
          );
        })
        .join("");
    }
    els.list.querySelectorAll("[data-chronicle]").forEach(function (sw) {
      var on = connectedOn && sw.dataset.chronicle === snap.selectedId;
      sw.setAttribute("aria-checked", on ? "true" : "false");
      sw.disabled = !!snap.joining;
      sw.closest(".soundtrack-band-row").classList.toggle("is-on", on);
    });
  }

  function render(snap) {
    if (!snap.suspended) retryHint = false;
    var li = document.getElementById("menu-soundtrack");
    var hasBand = snap.bands.length > 0 && !!snap.selectedId;
    var info = describe(snap, hasBand);

    // Something went wrong: open the popup by itself, once per problem.
    var problemKey = hasBand && info.problem ? (snap.audioError ? "e:" + snap.audioError : "s") : "";
    var autoOpen = !!problemKey && problemKey !== lastProblem && !open;
    lastProblem = problemKey;

    // Fallback: if the browser still blocks audio, show the sandbox's own
    // "Activar audio" button (a click inside that frame is always accepted).
    if (ns.engine) ns.engine.setFrameVisible(snap.suspended && (open || autoOpen));
    if (!li) return;

    var sel = snap.bands.filter(function (b) {
      return b.chronicleId === snap.selectedId;
    })[0];
    var label = "Banda";
    if (hasBand) {
      label = snap.joined || snap.joining || snap.bands.length === 1
        ? (sel ? sel.name : "Banda")
        : snap.bands.length + " bandas";
    }

    li.classList.toggle("is-disabled", !hasBand);
    li.classList.toggle("is-struck", info.struck);
    li.classList.toggle("is-pending", info.kind === "pending" || info.kind === "problem");
    li.title = hasBand ? "" : TOOLTIP;
    var menuDot = li.querySelector(".soundtrack-dot");
    if (menuDot) menuDot.className = "soundtrack-dot " + info.dot;
    var labelEl = li.querySelector(".soundtrack-label");
    if (labelEl) labelEl.textContent = label;
    var link = li.querySelector("#soundtrack-toggle");
    if (link) {
      link.setAttribute(
        "aria-label",
        hasBand ? "Banda de sonido: " + info.text + (label ? " (" + label + ")" : "") : "Banda de sonido: no hay banda",
      );
      link.setAttribute("aria-expanded", open ? "true" : "false");
    }

    if (!hasBand && open) closePopover();
    if (autoOpen) {
      openPopover();
      return;
    }
    if (!popoverEl) return;

    els.icon.classList.toggle("is-struck", info.struck);
    els.icon.classList.toggle("is-pending", info.kind === "pending" || info.kind === "problem");
    els.dot.className = "soundtrack-dot " + info.dot;
    els.status.textContent = info.text;
    renderBandList(snap, snap.joined || snap.joining);

    els.activate.classList.toggle("hidden", !(snap.joined && snap.suspended));
    els.controls.classList.toggle("is-disabled", !snap.joined);
    els.volume.disabled = !snap.joined;
    var vol = String(Math.round(snap.volume * 100));
    if (els.volume.value !== vol && global.document.activeElement !== els.volume) {
      els.volume.value = vol;
    }
    els.volumeValue.textContent = vol;

    var msg = "";
    if (snap.audioError) {
      msg = "No se pudo cargar el audio (" + snap.audioError + "). Volvé a prender el switch para reintentar.";
    } else if (snap.suspended && retryHint) {
      msg = "Tocá de nuevo para activar el audio. Si sigue bloqueado, usá el botón «Activar audio» de abajo a la izquierda.";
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
    if (popoverEl) popoverEl.classList.add("hidden");
    if (ns.engine) ns.engine.setFrameVisible(false);
    var link = document.getElementById("soundtrack-toggle");
    if (link) link.setAttribute("aria-expanded", "false");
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
    lastProblem = "";
    listKey = null;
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
