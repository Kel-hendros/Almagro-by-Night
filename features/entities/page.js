// Página de una entidad (#entity?id=…). Entrega 1: la usa el narrador.
(function initEntityPage(global) {
  const ns = (global.ABNEntities = global.ABNEntities || {});

  const state = {
    entity: null,
    blocks: [],
    meta: null,
    editingBlockId: null, // id del bloque en edición, o "new"
    busy: false,
  };

  const el = (id) => document.getElementById(id);

  function hashParams() {
    const raw = window.location.hash.slice(1);
    const q = raw.indexOf("?");
    return new URLSearchParams(q >= 0 ? raw.slice(q + 1) : "");
  }

  function alertMsg(message) {
    const modal = global.ABNShared?.modal;
    if (modal?.alert) return modal.alert(message, { title: "Mundo", buttonLabel: "Entendido" });
    global.alert(message);
    return Promise.resolve();
  }

  async function confirmMsg(message, confirmLabel) {
    const modal = global.ABNShared?.modal;
    if (modal?.confirm) return modal.confirm(message, { confirmLabel });
    return global.confirm(message);
  }

  function flashSaved() {
    const status = el("ent-save-status");
    if (!status) return;
    status.textContent = "Guardado";
    status.classList.add("visible");
    clearTimeout(flashSaved.t);
    flashSaved.t = setTimeout(() => status.classList.remove("visible"), 1400);
  }

  function parseTags(value) {
    const seen = new Set();
    return String(value || "")
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()));
  }

  // ── Render ─────────────────────────────────────────────────────────

  function renderActions() {
    const wrap = el("ent-page-actions");
    if (!wrap) return;
    const archived = Boolean(state.entity?.archived_at);
    wrap.innerHTML = `
      <span class="ent-save-status" id="ent-save-status" aria-live="polite"></span>
      <button type="button" class="btn btn--ghost" data-action="archive">${archived ? "Desarchivar" : "Archivar"}</button>
      <button type="button" class="btn btn--ghost ent-danger-btn" data-action="delete">Eliminar</button>`;
  }

  function headerHtml() {
    const { esc, kindIcon } = ns.view;
    const e = state.entity;
    const k = ns.service.kind(e.kind);
    const image = e.image_url
      ? `<img class="ent-hero-img" src="${esc(e.image_url)}" alt="">`
      : `<div class="ent-hero-img ent-hero-img--empty">${kindIcon(e.kind)}</div>`;
    const imageActions = e.image_url
      ? `<button type="button" class="btn-icon ent-icon-btn" data-action="image" title="Cambiar imagen"><i data-lucide="image"></i></button>
         <button type="button" class="btn-icon ent-icon-btn" data-action="image-remove" title="Quitar imagen"><i data-lucide="trash-2"></i></button>`
      : `<button type="button" class="btn-icon ent-icon-btn" data-action="image" title="Subir imagen"><i data-lucide="image-plus"></i></button>`;
    const archived = e.archived_at ? `<span class="ent-chip ent-chip--muted">Archivada</span>` : "";
    return `
      <section class="ent-hero">
        <div class="ent-hero-media">
          ${image}
          <div class="ent-hero-media-actions">${imageActions}</div>
        </div>
        <div class="ent-hero-fields">
          <span class="ent-card-kind">${kindIcon(e.kind, "ent-card-kind-icon")}${esc(k.label)} ${archived}</span>
          <input type="text" id="ent-name" class="ent-name-input" value="${esc(e.name)}" maxlength="160" aria-label="Nombre">
          <textarea id="ent-summary" class="ent-input ent-summary-input" maxlength="280" rows="2"
            placeholder="Resumen corto (se ve en las tarjetas)">${esc(e.summary || "")}</textarea>
          <input type="text" id="ent-tags" class="ent-input" value="${esc((e.tags || []).join(", "))}"
            placeholder="Etiquetas, separadas por comas">
        </div>
      </section>`;
  }

  function metaHtml() {
    const { esc } = ns.view;
    const m = state.meta || {};
    const options = ns.service.TRUTH_OPTIONS.map(
      (o) => `<option value="${esc(o.value)}"${(m.truth || "") === o.value ? " selected" : ""}>${esc(o.label)}</option>`,
    ).join("");
    return `
      <section class="ent-private">
        <header class="ent-private-head">
          <i data-lucide="eye-off"></i>
          <span class="cd-section-label">Solo para vos</span>
        </header>
        <div class="ent-private-row">
          <label class="ent-field">
            <span class="ent-field-label">Es…</span>
            <select id="ent-truth" class="ent-select">${options}</select>
          </label>
          <label class="ent-field ent-field--grow">
            <span class="ent-field-label">Etiquetas privadas</span>
            <input type="text" id="ent-private-tags" class="ent-input" value="${esc((m.private_tags || []).join(", "))}"
              placeholder="Separadas por comas">
          </label>
        </div>
        <label class="ent-field">
          <span class="ent-field-label">Notas</span>
          <textarea id="ent-private-notes" class="ent-input ent-notes-input" rows="4"
            placeholder="Lo que nadie más sabe">${esc(m.notes_md || "")}</textarea>
        </label>
      </section>`;
  }

  function blockEditorHtml(block) {
    const { esc } = ns.view;
    const isLocation = block?.kind === "location";
    const title = isLocation
      ? `<span class="ent-block-title">Ubicación</span>`
      : `<input type="text" class="ent-input ent-block-title-input" data-field="title" maxlength="160"
           value="${esc(block?.title || "")}" placeholder="Título (opcional)">`;
    return `
      <div class="ent-block ent-block--editing" data-block-id="${esc(block?.id || "new")}">
        ${title}
        <textarea class="ent-input ent-block-body-input" data-field="body" rows="${isLocation ? 2 : 8}"
          placeholder="${isLocation ? "Dirección o cómo llegar" : "Texto (admite Markdown)"}">${esc(block?.body_md || "")}</textarea>
        <div class="ent-block-edit-actions">
          <button type="button" class="btn btn--ghost" data-action="block-cancel">Cancelar</button>
          <button type="button" class="btn btn--primary" data-action="block-save">Guardar</button>
        </div>
      </div>`;
  }

  function blockHtml(block, index, total) {
    const { esc, markdown } = ns.view;
    if (state.editingBlockId === block.id) return blockEditorHtml(block);
    const isLocation = block.kind === "location";
    const title = isLocation ? "Ubicación" : block.title;
    const body = String(block.body_md || "").trim();
    const content = body
      ? isLocation
        ? `<p class="ent-block-text">${esc(body)}</p>`
        : `<div class="ent-block-md">${markdown(body)}</div>`
      : `<p class="ent-block-empty">${isLocation ? "Sin dirección todavía." : "Vacío."}</p>`;
    const hidden =
      block.visibility === "restricted"
        ? `<span class="ent-chip ent-chip--hidden" title="Ningún jugador lo ve todavía"><i data-lucide="eye-off"></i>Oculto</span>`
        : "";
    const move = isLocation
      ? ""
      : `<button type="button" class="btn-icon ent-icon-btn" data-action="block-up" title="Subir"${index === 0 ? " disabled" : ""}><i data-lucide="arrow-up"></i></button>
         <button type="button" class="btn-icon ent-icon-btn" data-action="block-down" title="Bajar"${index === total - 1 ? " disabled" : ""}><i data-lucide="arrow-down"></i></button>
         <button type="button" class="btn-icon ent-icon-btn" data-action="block-delete" title="Eliminar bloque"><i data-lucide="trash-2"></i></button>`;
    return `
      <article class="ent-block${isLocation ? " ent-block--location" : ""}" data-block-id="${esc(block.id)}">
        <header class="ent-block-head">
          ${isLocation ? `<i data-lucide="map-pin" class="ent-block-head-icon"></i>` : ""}
          ${title ? `<h3 class="ent-block-title">${esc(title)}</h3>` : ""}
          ${hidden}
          <div class="ent-block-tools">
            <button type="button" class="btn-icon ent-icon-btn" data-action="block-edit" title="Editar"><i data-lucide="pencil"></i></button>
            ${move}
          </div>
        </header>
        ${content}
      </article>`;
  }

  function blocksHtml() {
    const fixed = state.blocks.filter((b) => b.kind === "location");
    const movable = state.blocks.filter((b) => b.kind !== "location");
    const items = [
      ...fixed.map((b) => blockHtml(b, 0, 1)),
      ...movable.map((b, i) => blockHtml(b, i, movable.length)),
    ];
    if (state.editingBlockId === "new") items.push(blockEditorHtml(null));
    const empty =
      !items.length ? `<p class="ent-empty">Todavía no hay bloques. Los bloques nacen ocultos para los jugadores.</p>` : "";
    const add =
      state.editingBlockId === "new"
        ? ""
        : `<button type="button" class="btn btn--secondary ent-add-block" data-action="block-add">+ Agregar bloque</button>`;
    return `<section class="ent-blocks" id="ent-blocks">${items.join("")}${empty}${add}</section>`;
  }

  function render() {
    const body = el("ent-page-body");
    if (!body || !state.entity) return;
    renderActions();
    body.innerHTML = `
      <div class="ent-layout">
        <div class="ent-main">${headerHtml()}${blocksHtml()}</div>
        <aside class="ent-side">${metaHtml()}</aside>
      </div>`;
    ns.view.icons();
  }

  function rerenderBlocks() {
    const section = el("ent-blocks");
    if (!section) return render();
    section.outerHTML = blocksHtml();
    ns.view.icons();
  }

  function renderMessage(text) {
    const body = el("ent-page-body");
    if (body) body.innerHTML = `<p class="ent-empty">${ns.view.esc(text)}</p>`;
    const actions = el("ent-page-actions");
    if (actions) actions.innerHTML = "";
  }

  // ── Guardado ───────────────────────────────────────────────────────

  async function saveEntity(patch) {
    const { data, error } = await ns.service.updateEntity(state.entity.id, patch);
    if (error) {
      console.error("Entidad: guardar", error);
      await alertMsg("No se pudo guardar el cambio.");
      return false;
    }
    state.entity = data;
    flashSaved();
    return true;
  }

  async function saveMeta(patch) {
    const { data, error } = await ns.service.saveNarratorMeta(state.entity.id, patch);
    if (error) {
      console.error("Entidad: notas privadas", error);
      await alertMsg("No se pudo guardar lo privado.");
      return;
    }
    state.meta = data;
    flashSaved();
  }

  async function onFieldChange(event) {
    const t = event.target;
    if (!state.entity) return;
    if (t.id === "ent-name") {
      const name = t.value.trim();
      if (!name) {
        t.value = state.entity.name;
        return;
      }
      if (name !== state.entity.name) await saveEntity({ name });
    } else if (t.id === "ent-summary") {
      const summary = t.value.trim();
      if (summary !== (state.entity.summary || "")) await saveEntity({ summary });
    } else if (t.id === "ent-tags") {
      const tags = parseTags(t.value);
      if (tags.join("\u0000") !== (state.entity.tags || []).join("\u0000")) await saveEntity({ tags });
      t.value = (state.entity.tags || []).join(", ");
    } else if (t.id === "ent-truth") {
      await saveMeta({ truth: t.value || null });
    } else if (t.id === "ent-private-tags") {
      const privateTags = parseTags(t.value);
      if (privateTags.join("\u0000") !== (state.meta?.private_tags || []).join("\u0000")) {
        await saveMeta({ private_tags: privateTags });
      }
      t.value = (state.meta?.private_tags || []).join(", ");
    } else if (t.id === "ent-private-notes") {
      if (t.value !== (state.meta?.notes_md || "")) await saveMeta({ notes_md: t.value });
    }
  }

  // ── Bloques ────────────────────────────────────────────────────────

  function movableBlocks() {
    return state.blocks.filter((b) => b.kind !== "location");
  }

  async function saveBlockEditor(card) {
    const id = card.dataset.blockId;
    const title = card.querySelector('[data-field="title"]')?.value.trim() || null;
    const bodyMd = card.querySelector('[data-field="body"]')?.value || "";
    if (id === "new") {
      const last = movableBlocks().at(-1);
      const sortKey = (last ? Number(last.sort_key) : 0) + 1000;
      const { data, error } = await ns.service.createBlock({
        entityId: state.entity.id,
        title,
        bodyMd,
        sortKey,
      });
      if (error) {
        console.error("Entidad: crear bloque", error);
        await alertMsg("No se pudo crear el bloque.");
        return;
      }
      state.blocks.push(data);
    } else {
      const block = state.blocks.find((b) => b.id === id);
      const patch = { body_md: bodyMd };
      if (block?.kind !== "location") patch.title = title;
      const { data, error } = await ns.service.updateBlock(id, patch);
      if (error) {
        console.error("Entidad: guardar bloque", error);
        await alertMsg("No se pudo guardar el bloque.");
        return;
      }
      state.blocks = state.blocks.map((b) => (b.id === id ? data : b));
    }
    state.editingBlockId = null;
    flashSaved();
    rerenderBlocks();
  }

  async function moveBlock(id, delta) {
    const list = movableBlocks();
    const i = list.findIndex((b) => b.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    const a = list[i];
    const b = list[j];
    let keyA = Number(b.sort_key);
    let keyB = Number(a.sort_key);
    if (keyA === keyB) keyA += delta; // por si dos bloques quedaron con la misma clave
    const [ra, rb] = await Promise.all([
      ns.service.updateBlock(a.id, { sort_key: keyA }),
      ns.service.updateBlock(b.id, { sort_key: keyB }),
    ]);
    if (ra.error || rb.error) {
      console.error("Entidad: ordenar", ra.error || rb.error);
      await alertMsg("No se pudo cambiar el orden.");
      return;
    }
    state.blocks = state.blocks
      .map((x) => (x.id === a.id ? ra.data : x.id === b.id ? rb.data : x))
      .sort((x, y) => Number(x.sort_key) - Number(y.sort_key));
    rerenderBlocks();
  }

  async function deleteBlock(id) {
    const ok = await confirmMsg("¿Eliminar este bloque? No se puede deshacer.", "Eliminar");
    if (!ok) return;
    const { error } = await ns.service.deleteBlock(id);
    if (error) {
      console.error("Entidad: borrar bloque", error);
      await alertMsg("No se pudo eliminar el bloque.");
      return;
    }
    state.blocks = state.blocks.filter((b) => b.id !== id);
    rerenderBlocks();
  }

  // ── Imagen, archivo, borrado ───────────────────────────────────────

  async function onFilePicked(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !state.entity) return;
    const previous = state.entity.image_url;
    const { url, error } = await ns.service.uploadImage({
      chronicleId: state.entity.chronicle_id,
      entityId: state.entity.id,
      file,
    });
    if (error) {
      await alertMsg(error.message || "No se pudo subir la imagen.");
      return;
    }
    if (await saveEntity({ image_url: url })) {
      if (previous) await ns.service.removeImageByUrl(previous);
      render();
    }
  }

  async function removeImage() {
    const previous = state.entity.image_url;
    if (!previous) return;
    if (await saveEntity({ image_url: null })) {
      await ns.service.removeImageByUrl(previous);
      render();
    }
  }

  async function toggleArchive() {
    const archived = Boolean(state.entity.archived_at);
    if (await saveEntity({ archived_at: archived ? null : new Date().toISOString() })) render();
  }

  async function deleteEntity() {
    const ok = await confirmMsg(
      `¿Eliminar "${state.entity.name}" para siempre? Se borran también sus bloques. Si solo querés sacarla de la vista, archivala.`,
      "Eliminar",
    );
    if (!ok) return;
    const image = state.entity.image_url;
    const { error } = await ns.service.deleteEntity(state.entity.id);
    if (error) {
      console.error("Entidad: eliminar", error);
      await alertMsg("No se pudo eliminar.");
      return;
    }
    if (image) await ns.service.removeImageByUrl(image);
    window.location.hash = `chronicle?id=${encodeURIComponent(state.entity.chronicle_id)}`;
  }

  async function onClick(event) {
    const btn = event.target.closest("[data-action]");
    if (!btn || state.busy || !state.entity) return;
    const action = btn.dataset.action;
    const card = btn.closest("[data-block-id]");
    const blockId = card?.dataset.blockId;

    if (action === "block-edit") {
      state.editingBlockId = blockId;
      rerenderBlocks();
      document.querySelector(`[data-block-id="${blockId}"] [data-field="body"]`)?.focus();
      return;
    }
    if (action === "block-add") {
      state.editingBlockId = "new";
      rerenderBlocks();
      document.querySelector('[data-block-id="new"] [data-field="title"]')?.focus();
      return;
    }
    if (action === "block-cancel") {
      state.editingBlockId = null;
      rerenderBlocks();
      return;
    }
    if (action === "image") {
      el("ent-file-input")?.click();
      return;
    }

    state.busy = true;
    btn.disabled = true;
    try {
      if (action === "block-save") await saveBlockEditor(card);
      else if (action === "block-up") await moveBlock(blockId, -1);
      else if (action === "block-down") await moveBlock(blockId, 1);
      else if (action === "block-delete") await deleteBlock(blockId);
      else if (action === "image-remove") await removeImage();
      else if (action === "archive") await toggleArchive();
      else if (action === "delete") await deleteEntity();
    } finally {
      state.busy = false;
      if (btn.isConnected) btn.disabled = false;
    }
  }

  // ── Arranque ───────────────────────────────────────────────────────

  async function initPage() {
    const root = el("ent-page");
    if (!root) return;
    state.entity = null;
    state.blocks = [];
    state.meta = null;
    state.editingBlockId = null;
    state.busy = false;

    const entityId = hashParams().get("id");
    if (!entityId) {
      renderMessage("Falta indicar qué entidad abrir.");
      return;
    }

    if (await global.ABNShared.worldService.available()) {
      if (!root.isConnected) return;
      const route = global.location.hash;
      renderMessage("");
      global.ABNShared.worldScreen.open({
        id: entityId,
        onClosed: doc => {
          if (global.location.hash !== route) return;
          if (doc) sessionStorage.setItem("chronicle-tab", doc.kind === "note" ? "diario" : "mundo");
          global.location.hash = doc ? "chronicle?id=" + encodeURIComponent(doc.chronicle_id) : "chronicles";
        },
      });
      return;
    }
    const { data: entity, error } = await ns.service.getEntity(entityId);
    if (error || !entity) {
      renderMessage("No se encontró esta entidad, o no tenés acceso.");
      return;
    }

    const back = el("ent-back");
    if (back) back.href = `#chronicle?id=${encodeURIComponent(entity.chronicle_id)}`;
    sessionStorage.setItem("chronicle-tab", "mundo");

    const narrator = await ns.service.isNarrator(entity.chronicle_id);
    if (!narrator) {
      renderMessage("Por ahora solo el narrador puede ver esta página.");
      return;
    }

    const [blocks, meta] = await Promise.all([
      ns.service.listBlocks(entityId),
      ns.service.getNarratorMeta(entityId),
    ]);
    if (blocks.error) console.error("Entidad: bloques", blocks.error);
    if (meta.error) console.error("Entidad: privado", meta.error);

    state.entity = entity;
    state.blocks = blocks.data;
    state.meta = meta.data || null;
    render();

    if (root.dataset.bound !== "1") {
      root.dataset.bound = "1";
      root.addEventListener("click", onClick);
      root.addEventListener("change", onFieldChange);
      el("ent-file-input")?.addEventListener("change", onFilePicked);
    }
  }

  ns.page = { initPage };
})(window);
