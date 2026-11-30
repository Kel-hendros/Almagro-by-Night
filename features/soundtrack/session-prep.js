/**
 * Soundtrack session prep window ("el controlador") - narrators only.
 * Opened by the gear of the session card. It only prepares the session:
 * nothing here is transmitted.
 *
 *   Three fixed columns (music / effects / yeites), each with its channel
 *   icon and a "+" that opens the scores window on that type.
 *   Every row: grip (drag to reorder; Alt + arrows with the keyboard),
 *   preview play (dashed: only this narrator hears it), name, the "sounding"
 *   bars when it is on in the transmission, and a trash button that takes it
 *   out of the session (it does not delete the score).
 *
 * Data (scores, band) comes from ABNSoundtrack.sessionCard.getContext().
 */
(function initSoundtrackSessionPrep(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  var overlay = null;
  var modal = null;
  var renderer = null;
  var drag = null; // { id, type }
  var busy = false;

  function esc(s) {
    return ns.ui.escapeHtml(s);
  }

  function context() {
    return ns.sessionCard && ns.sessionCard.getContext();
  }

  // ---- Rendering ----------------------------------------------------------------

  function soundingMark(view, score) {
    if (!view) return "";
    var general = false;
    var own = false;
    view.layers.forEach(function (l) {
      if (l.score_id !== score.id || !l.sounding) return;
      if (l.target_player_id) own = true;
      else general = true;
    });
    return general ? "all" : own ? "own" : "";
  }

  function buildColumn(ctx, view, type, previewId) {
    var t = ns.icons.types[type];
    var items = ctx.sortedInSession(type);
    var html =
      '<section class="st-prep-col" data-type="' + type + '" aria-label="' + esc(t.list) + '">' +
      '<div class="st-prep-col-head">' + ns.icons.forType(type) +
      '<h3 class="st-prep-col-title">' + esc(t.list) + " · " + items.length + "</h3>" +
      '<button type="button" class="btn-icon btn-icon--md" data-prep="add" data-type="' + type +
      '" aria-label="Agregar ' + esc(t.singular) + '" title="Agregar ' + esc(t.singular) + '">' +
      ns.icons.html("plus") + "</button></div>" +
      '<div class="st-prep-list" data-type="' + type + '">';
    if (!items.length) {
      html += '<p class="st-prep-empty">Todavía no hay ' + esc(t.plural.toLowerCase()) + ". Tocá + para agregar.</p>";
    }
    items.forEach(function (s) {
      var mark = soundingMark(view, s);
      var previewing = previewId === s.id;
      html +=
        '<div class="st-prep-item' + (mark === "all" ? " is-sounding" : mark === "own" ? " is-own" : "") +
        (previewing ? " is-previewing" : "") + '" draggable="true" data-id="' + esc(s.id) + '" data-type="' + type + '">' +
        '<button type="button" class="st-prep-grip" data-prep="grip" data-id="' + esc(s.id) +
        '" aria-label="Mover ' + esc(s.name) + ': arrastrá, o Alt + flecha arriba o abajo" title="Arrastrar para ordenar">' +
        ns.icons.html("grip-vertical") + "</button>" +
        '<button type="button" class="btn-icon btn-icon--md btn-icon--round btn-icon--dashed' + (previewing ? " is-on" : "") +
        '" data-prep="preview" data-id="' + esc(s.id) + '" aria-label="' +
        (previewing ? "Detener la escucha previa de " : "Escuchar ") + esc(s.name) + (previewing ? "" : ", solo para vos") +
        '" title="Escucha previa: solo la oís vos">' + ns.icons.html(previewing ? "square" : "play") + "</button>" +
        (mark ? ns.icons.eq() : "") +
        '<span class="st-prep-name" title="' + esc(s.name) + '">' + esc(s.name) + "</span>" +
        '<button type="button" class="btn-icon btn-icon--md btn-icon--plain" data-prep="remove" data-id="' + esc(s.id) +
        '" aria-label="Sacar ' + esc(s.name) + ' de la partida" title="Sacar de la partida">' +
        ns.icons.html("trash-2") + "</button></div>";
    });
    return html + "</div></section>";
  }

  function build() {
    var ctx = context();
    if (!ctx) return "";
    if (!ctx.scoresLoaded) return '<p class="muted">Cargando…</p>';
    var view = ns.controller.getBandView(ctx.chronicleId);
    var previewId = ns.controller.getPreviewId();
    return ns.icons.order
      .map(function (type) {
        return buildColumn(ctx, view, type, previewId);
      })
      .join("");
  }

  function update() {
    if (!overlay || !renderer) return;
    if (!context()) return close();
    if (drag) return; // never replace the rows under an ongoing drag
    renderer.render();
  }

  // ---- Actions --------------------------------------------------------------------

  function alertError(e) {
    console.warn("ABNSoundtrack: prep action error", e);
    return global.ABNShared.modal.alert(ns.ui.friendlyError(e), {
      title: "Banda de sonido",
      buttonLabel: "Entendido",
    });
  }

  /** Apply score changes ({ id: fields }) and hand the new list to the card. */
  async function patchScores(ctx, patches) {
    var ids = Object.keys(patches);
    if (!ids.length) return;
    var rows = [];
    for (var i = 0; i < ids.length; i++) {
      rows.push(await ns.service.updateScore(ids[i], patches[ids[i]]));
    }
    var now = context();
    if (!now || now.chronicleId !== ctx.chronicleId) return;
    var list = now.scores.map(function (s) {
      var fresh = rows.filter(function (r) {
        return r.id === s.id;
      })[0];
      return fresh || s;
    });
    now.setScores(list);
  }

  async function act(fn) {
    if (busy) return;
    busy = true;
    try {
      await fn();
    } catch (e) {
      await alertError(e);
      if (ns.sessionCard) ns.sessionCard.refreshScores(true);
    }
    busy = false;
    update();
  }

  /** Move a score to `index` inside its column and write the new order. */
  function reorder(id, index) {
    var ctx = context();
    if (!ctx) return;
    var score = ctx.scores.filter(function (s) {
      return s.id === id;
    })[0];
    if (!score) return;
    var group = ctx.sortedInSession(score.type);
    var from = group.findIndex(function (s) {
      return s.id === id;
    });
    if (from < 0) return;
    index = Math.max(0, Math.min(group.length - 1, index));
    if (index === from) return;
    group.splice(index, 0, group.splice(from, 1)[0]);
    var patches = {};
    group.forEach(function (s, k) {
      if (s.session_sort !== k) patches[s.id] = { session_sort: k };
    });
    // Show the new order at once; the writes follow.
    ctx.setScores(
      ctx.scores.map(function (s) {
        return patches[s.id] ? Object.assign({}, s, patches[s.id]) : s;
      }),
    );
    return act(function () {
      return patchScores(ctx, patches);
    });
  }

  function indexOfScore(ctx, id) {
    var score = ctx.scores.filter(function (s) {
      return s.id === id;
    })[0];
    if (!score) return -1;
    return ctx.sortedInSession(score.type).findIndex(function (s) {
      return s.id === id;
    });
  }

  function onClick(e) {
    var btn = e.target.closest("[data-prep]");
    if (!btn) return;
    var ctx = context();
    if (!ctx) return;
    var action = btn.dataset.prep;
    var id = btn.dataset.id;
    if (action === "close") return close();
    if (action === "add") {
      return ns.scoresRepo.open(ctx.chronicleId, {
        type: btn.dataset.type,
        onChange: function (list) {
          var now = context();
          if (now) now.setScores(list);
        },
      });
    }
    if (action === "remove") {
      if (ns.controller.getPreviewId() === id) ns.controller.stopPreview();
      var patch = {};
      patch[id] = { in_session: false };
      return act(function () {
        return patchScores(ctx, patch);
      });
    }
    if (action === "preview") {
      if (ns.controller.getPreviewId() === id) return ns.controller.stopPreview();
      var score = ctx.scores.filter(function (s) {
        return s.id === id;
      })[0];
      if (!score) return;
      // Called inside the click: the browser accepts starting audio here.
      return ns.controller.preview(score).catch(alertError);
    }
  }

  function onKeyDown(e) {
    if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    var item = e.target.closest && e.target.closest(".st-prep-item");
    var ctx = context();
    if (!item || !ctx) return;
    e.preventDefault();
    var at = indexOfScore(ctx, item.dataset.id);
    if (at < 0) return;
    reorder(item.dataset.id, at + (e.key === "ArrowUp" ? -1 : 1));
  }

  // ---- Drag to reorder (same column only) --------------------------------------------

  function clearDropMarks() {
    if (!overlay) return;
    Array.prototype.slice
      .call(overlay.querySelectorAll(".is-drop-before, .is-drop-after, .is-dragging"))
      .forEach(function (n) {
        n.classList.remove("is-drop-before", "is-drop-after", "is-dragging");
      });
  }

  function onDragStart(e) {
    var item = e.target.closest && e.target.closest(".st-prep-item");
    if (!item) return;
    drag = { id: item.dataset.id, type: item.dataset.type };
    item.classList.add("is-dragging");
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      try {
        e.dataTransfer.setData("text/plain", item.dataset.id);
      } catch (_e) {}
    }
  }

  function dropTarget(e) {
    if (!drag) return null;
    var item = e.target.closest && e.target.closest(".st-prep-item");
    if (!item || item.dataset.type !== drag.type || item.dataset.id === drag.id) return null;
    var r = item.getBoundingClientRect();
    return { item: item, after: e.clientY > r.top + r.height / 2 };
  }

  function onDragOver(e) {
    var target = dropTarget(e);
    if (!target) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    var cls = target.after ? "is-drop-after" : "is-drop-before";
    if (target.item.classList.contains(cls)) return;
    Array.prototype.slice
      .call(overlay.querySelectorAll(".is-drop-before, .is-drop-after"))
      .forEach(function (n) {
        n.classList.remove("is-drop-before", "is-drop-after");
      });
    target.item.classList.add(cls);
  }

  function onDrop(e) {
    var target = dropTarget(e);
    var ctx = context();
    var moving = drag;
    endDrag();
    if (!target || !ctx || !moving) return;
    e.preventDefault();
    var from = indexOfScore(ctx, moving.id);
    var to = indexOfScore(ctx, target.item.dataset.id);
    if (from < 0 || to < 0) return;
    if (target.after) to += 1;
    if (from < to) to -= 1; // the dragged row leaves a gap above the target
    reorder(moving.id, to);
  }

  function endDrag() {
    drag = null;
    clearDropMarks();
    update();
  }

  // ---- Open / close -------------------------------------------------------------------

  function open() {
    var ctx = context();
    if (!ctx) return;
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "app-modal-overlay st-prep-overlay";
    overlay.innerHTML =
      '<div class="app-modal st-prep" role="dialog" aria-modal="true" aria-labelledby="st-prep-title">' +
      '<div class="app-modal-header">' +
      '<h2 class="app-modal-title" id="st-prep-title">Preparar la partida</h2>' +
      '<button type="button" class="btn-modal-close" data-prep="close" aria-label="Cerrar">' +
      '<i data-lucide="x"></i></button></div>' +
      '<div class="st-prep-cols" data-role="cols"></div>' +
      '<div class="st-prep-foot"><span class="st-prep-hint">El play de cada fila es una escucha previa: solo la oís vos. ' +
      "Lo que suena para los jugadores se maneja desde la tarjeta.</span>" +
      '<button type="button" class="btn btn--primary" data-prep="close">Listo</button></div></div>';
    document.body.appendChild(overlay);
    if (global.lucide) global.lucide.createIcons({ nodes: [overlay] });
    var cols = overlay.querySelector('[data-role="cols"]');
    renderer = ns.ui.createRenderer(cols, build);
    overlay.addEventListener("click", onClick);
    overlay.addEventListener("keydown", onKeyDown);
    cols.addEventListener("dragstart", onDragStart);
    cols.addEventListener("dragover", onDragOver);
    cols.addEventListener("drop", onDrop);
    cols.addEventListener("dragend", endDrag);
    modal = global.ABNShared.modal.createController({ overlay: overlay, onClose: dispose });
    modal.open();
    renderer.render();
  }

  function dispose() {
    var m = modal;
    modal = null;
    if (m) m.destroy();
    if (renderer) renderer.destroy();
    renderer = null;
    if (overlay) overlay.remove();
    overlay = null;
    drag = null;
    busy = false;
    // The preview belongs to this window: leaving it ends it.
    if (ns.controller) ns.controller.stopPreview();
    if (ns.scoresRepo) ns.scoresRepo.close();
  }

  function close() {
    if (modal) modal.close();
    else dispose();
  }

  ns.sessionPrep = { open: open, close: close, update: update };
})(window);
