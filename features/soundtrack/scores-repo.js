/**
 * Soundtrack scores repository - narrators only.
 * Modal to load (upload a text file or paste code), edit and delete scores,
 * filter them (search, type, tags) and mark which ones are "in the session"
 * (they become the playlist and the effects / yeites boards).
 */
(function initSoundtrackScoresRepo(global) {
  var ns = (global.ABNSoundtrack = global.ABNSoundtrack || {});

  // A file of up to MAX_CODE_CHARS bytes never holds more characters than the
  // code limit, so the two limits agree.
  var MAX_CODE_CHARS = 100000;
  var MAX_FILE_BYTES = MAX_CODE_CHARS;
  var INVALID_SCORE = "Archivo no válido. Debe ser código Strudel.";
  var ALLOWED_EXT = ["txt", "js", "strudel"];
  var TYPE_LABELS = { music: "Música", effect: "Efecto", yeite: "Yeite" };

  var overlay = null;
  var keyHandler = null;
  var ctx = null; // { chronicleId, scores, onChange, search, type, tag, view, editing, formTags, composerOpen, busy }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function tagsApi() {
    return global.ABNShared && global.ABNShared.tags;
  }

  function sortScores(list) {
    return list.slice().sort(function (a, b) {
      return (
        (a.session_sort || 0) - (b.session_sort || 0) ||
        String(a.created_at).localeCompare(String(b.created_at))
      );
    });
  }

  function emitChange() {
    if (ctx && ctx.onChange) ctx.onChange(ctx.scores.slice());
  }

  function alertMsg(message) {
    if (global.ABNShared && global.ABNShared.modal) {
      return global.ABNShared.modal.alert(message, { title: "Partituras", buttonLabel: "Entendido" });
    }
    global.alert(message);
    return Promise.resolve();
  }

  // ---- Data ------------------------------------------------------------------

  async function load(chronicleId) {
    return sortScores(await ns.service.fetchScores(chronicleId));
  }

  /** Replace a score in the context `c` (ignored if the modal was closed meanwhile). */
  function replaceScore(c, row) {
    if (ctx !== c || !c) return;
    var i = ctx.scores.findIndex(function (s) {
      return s.id === row.id;
    });
    if (i >= 0) ctx.scores[i] = row;
    else ctx.scores.push(row);
    ctx.scores = sortScores(ctx.scores);
  }

  async function toggleInSession(score) {
    var c = ctx;
    var turningOn = !score.in_session;
    var fields = { in_session: turningOn };
    if (turningOn) {
      var max = -1;
      ctx.scores.forEach(function (s) {
        if (s.in_session && s.type === score.type) max = Math.max(max, s.session_sort || 0);
      });
      fields.session_sort = max + 1;
    }
    replaceScore(c, await ns.service.updateScore(score.id, fields));
  }

  async function move(score, delta) {
    var c = ctx;
    var group = sortScores(
      ctx.scores.filter(function (s) {
        return s.in_session && s.type === score.type;
      }),
    );
    var i = group.findIndex(function (s) {
      return s.id === score.id;
    });
    var j = i + delta;
    if (i < 0 || j < 0 || j >= group.length) return;
    var tmp = group[i];
    group[i] = group[j];
    group[j] = tmp;
    for (var k = 0; k < group.length; k++) {
      if (group[k].session_sort !== k) {
        replaceScore(c, await ns.service.updateScore(group[k].id, { session_sort: k }));
      }
    }
  }

  async function removeScore(score) {
    var c = ctx;
    var ok = await global.ABNShared.modal.confirm(
      "¿Borrar la partitura «" + score.name + "»? No cambia lo que ya está sonando.",
      { confirmLabel: "Borrar" },
    );
    if (!ok || ctx !== c) return;
    await ns.service.deleteScore(score.id);
    if (ctx !== c) return;
    ctx.scores = ctx.scores.filter(function (s) {
      return s.id !== score.id;
    });
  }

  // ---- Rendering ----------------------------------------------------------------

  function filteredScores() {
    var tagsLib = tagsApi();
    var q = ctx.search.trim().toLowerCase();
    return ctx.scores.filter(function (s) {
      if (ctx.type && s.type !== ctx.type) return false;
      if (q && s.name.toLowerCase().indexOf(q) < 0) {
        var inTags = (s.tags || []).some(function (t) {
          return String(t).toLowerCase().indexOf(q) >= 0;
        });
        if (!inTags) return false;
      }
      if (ctx.tag) {
        var keys = (s.tags || []).map(function (t) {
          return tagsLib ? tagsLib.createTagKey(t) : String(t).toLowerCase();
        });
        if (keys.indexOf(ctx.tag) < 0) return false;
      }
      return true;
    });
  }

  function renderShell() {
    overlay.innerHTML =
      '<div class="app-modal sc-repo" role="dialog" aria-modal="true" aria-label="Partituras">' +
      '<div class="app-modal-header">' +
      '<h2 class="app-modal-title" data-role="title">Partituras</h2>' +
      '<button type="button" class="btn-modal-close" data-action="close" aria-label="Cerrar">' +
      '<i data-lucide="x"></i></button>' +
      "</div>" +
      '<div class="sc-repo-body" data-role="body"></div>' +
      "</div>";
    if (global.lucide) global.lucide.createIcons({ nodes: [overlay] });
  }

  function renderList() {
    var body = overlay.querySelector('[data-role="body"]');
    overlay.querySelector('[data-role="title"]').textContent = "Partituras";
    body.innerHTML =
      '<div class="sc-toolbar">' +
      '<input type="search" class="sc-input" data-role="search" placeholder="Buscar…" ' +
      'aria-label="Buscar partituras" value="' + escapeHtml(ctx.search) + '">' +
      '<select class="sc-input" data-role="type" aria-label="Filtrar por tipo">' +
      '<option value="">Todos los tipos</option>' +
      Object.keys(TYPE_LABELS)
        .map(function (t) {
          return (
            '<option value="' + t + '"' + (ctx.type === t ? " selected" : "") + ">" +
            TYPE_LABELS[t] + "</option>"
          );
        })
        .join("") +
      "</select>" +
      '<button type="button" class="btn btn--primary" data-action="new" aria-label="Cargar partitura">' +
      '<i data-lucide="plus"></i><span>Cargar partitura</span></button>' +
      "</div>" +
      '<div class="sc-tags" data-role="tags"></div>' +
      '<div class="sc-list" data-role="list"></div>';

    var tagsLib = tagsApi();
    if (tagsLib) {
      var stats = tagsLib.collectStats(ctx.scores, {
        getTags: function (s) {
          return s.tags;
        },
        selectedTag: ctx.tag,
      });
      tagsLib.renderFilterBar({
        container: body.querySelector('[data-role="tags"]'),
        stats: stats,
        selectedTag: ctx.tag,
        onToggle: function (key) {
          ctx.tag = ctx.tag === key ? null : key;
          renderList();
        },
      });
    }
    renderItems();
    if (global.lucide) global.lucide.createIcons({ nodes: [body] });
  }

  function renderItems() {
    var list = overlay.querySelector('[data-role="list"]');
    if (!list) return;
    var tagsLib = tagsApi();
    var items = filteredScores();
    if (!items.length) {
      list.innerHTML =
        '<p class="muted">' +
        (ctx.scores.length
          ? "Ninguna partitura coincide con el filtro."
          : "Todavía no hay partituras. Cargá una subiendo un archivo o pegando el código.") +
        "</p>";
      return;
    }
    list.innerHTML = items
      .map(function (s) {
        var group = sortScores(
          ctx.scores.filter(function (o) {
            return o.in_session && o.type === s.type;
          }),
        );
        var idx = group.findIndex(function (o) {
          return o.id === s.id;
        });
        var tags = (s.tags || [])
          .map(function (t) {
            return (
              '<span class="abn-tag">' +
              escapeHtml(tagsLib ? tagsLib.formatLabel(t) : t) +
              "</span>"
            );
          })
          .join("");
        var meta =
          TYPE_LABELS[s.type] + (s.type !== "music" ? " · " + Number(s.cycles) + " ciclos" : "");
        return (
          '<div class="sc-item" data-id="' + escapeHtml(s.id) + '">' +
          '<div class="sc-item-main">' +
          '<span class="sc-item-name">' + escapeHtml(s.name) + "</span>" +
          '<span class="sc-item-meta">' + escapeHtml(meta) + "</span>" +
          (tags ? '<span class="sc-item-tags">' + tags + "</span>" : "") +
          "</div>" +
          '<label class="sc-switch" title="Incluir en la partida">' +
          '<input type="checkbox" data-action="session"' + (s.in_session ? " checked" : "") + ">" +
          "<span>En la partida</span></label>" +
          '<div class="sc-item-actions">' +
          '<button type="button" class="btn-icon" data-action="up" aria-label="Subir"' +
          (s.in_session && idx > 0 ? "" : " disabled") + '><i data-lucide="chevron-up"></i></button>' +
          '<button type="button" class="btn-icon" data-action="down" aria-label="Bajar"' +
          (s.in_session && idx >= 0 && idx < group.length - 1 ? "" : " disabled") +
          '><i data-lucide="chevron-down"></i></button>' +
          '<button type="button" class="btn-icon" data-action="edit" aria-label="Editar">' +
          '<i data-lucide="pencil"></i></button>' +
          '<button type="button" class="btn-icon btn-icon--danger" data-action="delete" aria-label="Borrar">' +
          '<i data-lucide="trash-2"></i></button>' +
          "</div></div>"
        );
      })
      .join("");
    if (global.lucide) global.lucide.createIcons({ nodes: [list] });
  }

  function renderForm() {
    var s = ctx.editing;
    var body = overlay.querySelector('[data-role="body"]');
    overlay.querySelector('[data-role="title"]').textContent = s ? "Editar partitura" : "Cargar partitura";
    var type = (s && s.type) || "music";
    body.innerHTML =
      '<form class="sc-form" data-role="form" novalidate>' +
      '<label class="sc-field"><span>Tipo</span>' +
      '<select class="sc-input" name="type">' +
      Object.keys(TYPE_LABELS)
        .map(function (t) {
          return (
            '<option value="' + t + '"' + (t === type ? " selected" : "") + ">" +
            TYPE_LABELS[t] + "</option>"
          );
        })
        .join("") +
      "</select></label>" +
      '<label class="sc-field"><span>Nombre</span>' +
      '<input class="sc-input" name="name" type="text" maxlength="120" value="' +
      escapeHtml(s ? s.name : "") + '"></label>' +
      '<label class="sc-field"><span>Archivo (.txt, .js, .strudel; hasta 100 000 caracteres)</span>' +
      '<input class="sc-input" name="file" type="file" accept=".txt,.js,.strudel,text/plain"></label>' +
      '<div class="sc-field"><span>Tags</span><div data-role="form-tags"></div></div>' +
      '<label class="sc-field"><span>Código Strudel (la última expresión es el patrón)</span>' +
      '<textarea class="sc-input sc-code" name="code" rows="10" spellcheck="false">' +
      escapeHtml(s ? s.code : "") + "</textarea></label>" +
      '<label class="sc-field' + (type === "music" ? " hidden" : "") + '" data-role="cycles-field">' +
      "<span>Duración de una pasada (ciclos)</span>" +
      '<input class="sc-input" name="cycles" type="number" min="0.25" step="0.25" value="' +
      escapeHtml(s ? Number(s.cycles) : 1) + '"></label>' +
      '<p class="sc-form-error hidden" data-role="error" role="alert"></p>' +
      '<div class="app-modal-actions">' +
      '<button type="button" class="btn btn--ghost" data-action="cancel-form">Cancelar</button>' +
      '<button type="submit" class="btn btn--primary" data-role="save">Guardar</button>' +
      "</div></form>";
    renderFormTags();
  }

  function renderFormTags() {
    var tagsLib = tagsApi();
    var container = overlay.querySelector('[data-role="form-tags"]');
    if (!tagsLib || !container) return;
    tagsLib.renderEditor({
      container: container,
      tags: ctx.formTags,
      composerOpen: ctx.composerOpen,
      onChange: function (next) {
        ctx.formTags = next;
        ctx.composerOpen = false;
        renderFormTags();
      },
      onComposerToggle: function (openState) {
        ctx.composerOpen = openState;
        renderFormTags();
      },
    });
  }

  // ---- Form handling --------------------------------------------------------------

  function showFormError(message) {
    var el = overlay.querySelector('[data-role="error"]');
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("hidden", !message);
  }

  /**
   * Test-evaluate code inside the sandbox (never in this page).
   * Resolves { ok: true } or { ok: false, message }.
   */
  async function checkStrudel(code) {
    var res = await ns.engine.validate(code);
    if (res.ok) return { ok: true };
    if (res.unavailable) {
      return {
        ok: false,
        message:
          "No se pudo validar la partitura (el motor de audio no está disponible" +
          (res.error ? ": " + res.error : "") + "). Reintentá en un momento.",
      };
    }
    return { ok: false, message: INVALID_SCORE + (res.error ? " " + res.error : "") };
  }

  async function onFileChosen(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    var ext = (file.name.split(".").pop() || "").toLowerCase();
    var looksText =
      !file.type || file.type.indexOf("text/") === 0 || file.type === "application/javascript";
    if (ALLOWED_EXT.indexOf(ext) < 0 || !looksText) {
      input.value = "";
      showFormError("El archivo debe ser de texto (.txt, .js o .strudel).");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      input.value = "";
      showFormError("El archivo supera los 100 000 caracteres.");
      return;
    }
    var c = ctx;
    var text;
    try {
      text = await file.text();
    } catch (_e) {
      if (ctx !== c || !overlay) return;
      input.value = "";
      showFormError("No se pudo leer el archivo.");
      return;
    }
    if (ctx !== c || !overlay) return;
    if (text.indexOf("\u0000") >= 0) {
      input.value = "";
      showFormError("El archivo no es de texto.");
      return;
    }
    // The file must be Strudel code: test-evaluate it in the sandbox.
    var check = await checkStrudel(text);
    if (ctx !== c || !overlay) return;
    if (!check.ok) {
      input.value = "";
      showFormError(check.message);
      return;
    }
    showFormError("");
    var form = overlay.querySelector('[data-role="form"]');
    if (!form) return;
    form.elements.code.value = text;
    if (!form.elements.name.value.trim()) {
      form.elements.name.value = file.name.replace(/\.[^.]+$/, "").slice(0, 120);
    }
  }

  async function submitForm(form) {
    var type = form.elements.type.value;
    var name = form.elements.name.value.trim();
    var code = form.elements.code.value;
    var cycles = type === "music" ? 1 : Number(form.elements.cycles.value);
    if (!name) return showFormError("Poné un nombre.");
    if (name.length > 120) return showFormError("El nombre admite hasta 120 caracteres.");
    if (!code.trim()) return showFormError("Falta el código.");
    if (code.length > MAX_CODE_CHARS) return showFormError("El código supera los 100 000 caracteres.");
    if (!(cycles > 0)) return showFormError("La duración debe ser mayor que cero.");
    showFormError("");

    var c = ctx;
    var saveBtn = form.querySelector('[data-role="save"]');
    saveBtn.disabled = true;
    try {
      var check = await checkStrudel(code);
      if (ctx !== c) return;
      if (!check.ok) {
        showFormError(check.message);
        saveBtn.disabled = false;
        return;
      }
      var fields = {
        type: type,
        name: name,
        code: code,
        cycles: cycles,
        tags: ctx.formTags,
      };
      var row;
      if (ctx.editing) {
        // Changing type invalidates its place in the session ordering.
        if (ctx.editing.type !== type) fields.in_session = false;
        row = await ns.service.updateScore(ctx.editing.id, fields);
      } else {
        row = await ns.service.createScore(ctx.chronicleId, fields);
      }
      if (ctx !== c) return;
      replaceScore(c, row);
      emitChange();
      ctx.view = "list";
      ctx.editing = null;
      renderList();
    } catch (e) {
      console.warn("ABNSoundtrack: save score error", e);
      if (ctx !== c) return;
      showFormError("No se pudo guardar: " + ((e && e.message) || "error desconocido"));
      saveBtn.disabled = false;
    }
  }

  function openForm(score) {
    ctx.view = "form";
    ctx.editing = score || null;
    ctx.formTags = score ? (score.tags || []).slice() : [];
    ctx.composerOpen = false;
    renderForm();
  }

  // ---- Events -----------------------------------------------------------------------

  async function runAction(fn) {
    var c = ctx;
    try {
      await fn();
      if (ctx !== c) return;
      emitChange();
      if (ctx && ctx.view === "list") renderList();
    } catch (e) {
      console.warn("ABNSoundtrack: scores action error", e);
      await alertMsg("No se pudo completar la acción: " + ((e && e.message) || "error"));
      if (ctx && ctx === c) {
        try {
          var fresh = await load(c.chronicleId);
          if (ctx === c) {
            ctx.scores = fresh;
            renderList();
          }
        } catch (_e) {}
      }
    }
  }

  function onClick(e) {
    if (e.target === overlay) return close();
    var btn = e.target.closest("[data-action]");
    if (!btn || !ctx) return;
    var action = btn.dataset.action;
    var itemEl = btn.closest(".sc-item");
    var score = itemEl
      ? ctx.scores.filter(function (s) {
          return s.id === itemEl.dataset.id;
        })[0]
      : null;
    if (action === "close") return close();
    if (action === "new") return openForm(null);
    if (action === "cancel-form") {
      ctx.view = "list";
      ctx.editing = null;
      return renderList();
    }
    if (!score) return;
    if (action === "edit") return openForm(score);
    if (action === "delete") return runAction(function () { return removeScore(score); });
    if (action === "up") return runAction(function () { return move(score, -1); });
    if (action === "down") return runAction(function () { return move(score, 1); });
  }

  function onChangeEvt(e) {
    if (!ctx) return;
    var t = e.target;
    if (t.dataset && t.dataset.action === "session") {
      var itemEl = t.closest(".sc-item");
      var score = ctx.scores.filter(function (s) {
        return s.id === itemEl.dataset.id;
      })[0];
      if (score) runAction(function () { return toggleInSession(score); });
      return;
    }
    if (t.dataset && t.dataset.role === "type") {
      ctx.type = t.value;
      return renderItems();
    }
    if (t.name === "file") return onFileChosen(t);
    if (t.name === "type") {
      var field = overlay.querySelector('[data-role="cycles-field"]');
      if (field) field.classList.toggle("hidden", t.value === "music");
    }
  }

  function onInput(e) {
    if (!ctx) return;
    if (e.target.dataset && e.target.dataset.role === "search") {
      ctx.search = e.target.value;
      renderItems();
    }
  }

  function onSubmit(e) {
    var form = e.target.closest('[data-role="form"]');
    if (!form) return;
    e.preventDefault();
    submitForm(form);
  }

  // ---- Open / close -------------------------------------------------------------------

  async function open(chronicleId, opts) {
    close();
    opts = opts || {};
    var c = (ctx = {
      chronicleId: chronicleId,
      scores: [],
      onChange: opts.onChange || null,
      search: "",
      type: "",
      tag: null,
      view: "list",
      editing: null,
      formTags: [],
      composerOpen: false,
    });
    overlay = document.createElement("div");
    overlay.className = "app-modal-overlay sc-repo-overlay visible";
    document.body.appendChild(overlay);
    overlay.addEventListener("click", onClick);
    overlay.addEventListener("change", onChangeEvt);
    overlay.addEventListener("input", onInput);
    overlay.addEventListener("submit", onSubmit);
    keyHandler = function (e) {
      if (e.key !== "Escape") return;
      // A confirm/alert on top handles its own Escape.
      if (document.querySelector(".app-confirm-overlay.visible, .app-alert-overlay.visible")) return;
      close();
    };
    document.addEventListener("keydown", keyHandler);
    renderShell();
    overlay.querySelector('[data-role="body"]').innerHTML = '<p class="muted">Cargando…</p>';
    try {
      var scores = await load(chronicleId);
      if (ctx !== c) return;
      ctx.scores = scores;
      emitChange();
      renderList();
    } catch (e) {
      console.warn("ABNSoundtrack: load scores error", e);
      if (ctx !== c || !overlay) return;
      overlay.querySelector('[data-role="body"]').innerHTML =
        '<p class="sc-form-error">No se pudieron cargar las partituras.</p>';
    }
  }

  function close() {
    if (keyHandler) document.removeEventListener("keydown", keyHandler);
    keyHandler = null;
    if (overlay) overlay.remove();
    overlay = null;
    ctx = null;
  }

  ns.scoresRepo = {
    open: open,
    close: close,
    load: load,
  };
})(window);
