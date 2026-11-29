/**
 * Soundtrack sidebar player - menu item + popover for every logged-in user.
 * States: no band (greyed, tooltip) / band live not joined (red blinking dot)
 * / joined (green dot). Rendering is incremental so the volume slider keeps
 * focus while dragging.
 */
(function initSoundtrackSidebarPlayer(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var TOOLTIP =
    "Cuando tu Narrador comience una banda de sonido, verás los controles acá.";

  var popoverEl = null;
  var open = false;
  var listOpen = false;
  var unsubscribe = null;
  var els = {};

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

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
      '<button type="button" class="btn btn--primary soundtrack-join" data-role="join">' +
      '<i data-lucide="play"></i><span data-role="join-label">Unirse</span></button>' +
      '<label class="soundtrack-volume"><i data-lucide="volume-2"></i>' +
      '<input type="range" min="0" max="100" step="1" data-role="volume" aria-label="Volumen"></label>' +
      "</div>";
    document.body.appendChild(popoverEl);
    ["dot", "source", "count", "list", "join", "join-label", "volume"].forEach(function (r) {
      els[r] = popoverEl.querySelector('[data-role="' + r + '"]');
    });

    els.join.addEventListener("click", function () {
      var snap = ns.controller.getSnapshot();
      if (snap.joined) ns.controller.pause();
      else ns.controller.join();
    });
    els.volume.addEventListener("input", function () {
      ns.controller.setVolume(Number(els.volume.value) / 100);
    });
    els.count.addEventListener("click", function () {
      listOpen = !listOpen;
      els.list.classList.toggle("hidden", !listOpen);
    });
    els.list.addEventListener("click", function (e) {
      var item = e.target.closest("[data-chronicle]");
      if (!item) return;
      listOpen = false;
      els.list.classList.add("hidden");
      ns.controller.selectBand(item.dataset.chronicle);
    });

    document.addEventListener("click", function (e) {
      if (!open) return;
      if (e.target.closest(".soundtrack-popover") || e.target.closest("#menu-soundtrack")) return;
      closePopover();
    });
    document.addEventListener("keydown", function (e) {
      if (open && e.key === "Escape") closePopover();
    });
    if (global.lucide) global.lucide.createIcons({ nodes: [popoverEl] });
  }

  function render(snap) {
    var li = document.getElementById("menu-soundtrack");
    if (!li) return;
    var hasBand = snap.bands.length > 0 && snap.selectedId;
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

    els["join-label"].textContent = snap.joined ? "Pausar" : "Unirse";
    var icon = els.join.querySelector("svg, i");
    if (icon) {
      var fresh = document.createElement("i");
      fresh.setAttribute("data-lucide", snap.joined ? "pause" : "play");
      icon.replaceWith(fresh);
      if (global.lucide) global.lucide.createIcons({ nodes: [els.join] });
    }
    var vol = String(Math.round(snap.volume * 100));
    if (els.volume.value !== vol && global.document.activeElement !== els.volume) {
      els.volume.value = vol;
    }
  }

  function openPopover() {
    var snap = ns.controller.getSnapshot();
    if (!snap.bands.length) return;
    ensurePopover();
    open = true;
    popoverEl.classList.remove("hidden");
    render(ns.controller.getSnapshot());
  }

  function closePopover() {
    open = false;
    listOpen = false;
    if (popoverEl) popoverEl.classList.add("hidden");
  }

  function togglePopover() {
    if (open) closePopover();
    else openPopover();
  }

  function openForChronicle(chronicleId) {
    if (chronicleId) ns.controller.selectBand(chronicleId);
    openPopover();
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
  }

  ns.sidebarPlayer = {
    init: init,
    destroy: destroy,
    togglePopover: togglePopover,
    openForChronicle: openForChronicle,
  };
})(window);
