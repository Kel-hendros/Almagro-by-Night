(function initABNSheetNotes(global) {
  const DISPLAY_LIMIT = 5;

  const state = {
    rows: [],
    context: {
      sheetId: null,
      chronicleId: null,
      userId: null,
      playerId: null,
    },
    listenersBound: false,
  };

  const deps = {
    supabaseClient: null,
  };

  function configure(nextDeps = {}) {
    deps.supabaseClient = nextDeps.supabaseClient || global.supabase || null;
  }

  function getAdapter() {
    return global.ABNShared?.documentTypes?.get?.("note") || null;
  }

  function noteScreen() {
    return global.ABNShared?.noteScreen || null;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  function markdownToPlainText(markdown) {
    const shared = noteScreen();
    if (typeof shared?.toPlainText === "function") {
      return shared.toPlainText(markdown);
    }
    return String(markdown || "")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_~`>#-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function buildPreview(body, maxLen = 140) {
    if (global.ABNSheetWorld) body = global.ABNSheetWorld.displayTitles(body || "");
    const clean = markdownToPlainText(body);
    if (clean.length <= maxLen) return clean;
    return `${clean.slice(0, maxLen)}…`;
  }

  function getLists() {
    return {
      list: document.getElementById("note-list"),
      newBtn: document.getElementById("note-new-btn"),
      archiveBtn: document.getElementById("note-archive-btn"),
    };
  }

  function renderContextMessage(message) {
    const { list, newBtn, archiveBtn } = getLists();
    if (!list) return;

    list.innerHTML = `<p class="discipline-detail-label">${escapeHtml(message)}</p>`;
    if (newBtn) newBtn.disabled = true;
    if (archiveBtn) archiveBtn.disabled = true;
  }

  function buildNoteCard(row) {
    const card = document.createElement("article");
    card.className = "note-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Abrir nota ${row.title || "sin título"}`);

    const preview = buildPreview(row.body_markdown);
    const tags = Array.isArray(row.tags) ? row.tags : [];
    const tagsHtml = tags.length
      ? `<div class="note-tags">${tags
          .map((tag) => `<span class="note-tag">#${escapeHtml(tag)}</span>`)
          .join("")}</div>`
      : "";

    card.innerHTML = `
      <div class="note-header">
        <strong class="note-title">${escapeHtml(row.title || "Sin título")}</strong>
        <span class="note-date">${escapeHtml(formatDate(row.updated_at || row.created_at))}</span>
      </div>
      ${preview ? `<p class="note-body">${escapeHtml(preview)}</p>` : ""}
      ${tagsHtml}
    `;

    const open = () => openNoteViewer(row.id);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });

    return card;
  }

  function renderNotes() {
    const { list, newBtn, archiveBtn } = getLists();
    if (!list) return;

    if (newBtn) newBtn.disabled = false;
    if (archiveBtn) archiveBtn.disabled = !state.context.chronicleId;

    list.innerHTML = "";

    if (!state.rows.length) {
      const empty = document.createElement("p");
      empty.className = "discipline-detail-label";
      empty.textContent = "No hay notas.";
      list.appendChild(empty);
      return;
    }

    const visible = state.rows.slice(0, DISPLAY_LIMIT);
    visible.forEach((row) => list.appendChild(buildNoteCard(row)));

    if (state.rows.length > DISPLAY_LIMIT) {
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "objeto-view-archive-btn";
      moreBtn.textContent = `Ver archivo completo (${state.rows.length} notas)`;
      moreBtn.addEventListener("click", () => navigateToArchive());
      list.appendChild(moreBtn);
    }

    if (global.lucide?.createIcons) {
      global.lucide.createIcons({ nodes: [list] });
    }
  }

  function buildAdapterContext() {
    return {
      chronicleId: state.context.chronicleId,
      currentPlayerId: state.context.playerId,
      isNarrator: false,
    };
  }

  async function resolveContext() {
    const supabase = deps.supabaseClient;
    if (!supabase) return { error: new Error("Supabase no disponible") };

    if (!state.context.userId) {
      const { user } = await global.abnGetCurrentUser({ retries: 2, delayMs: 120 });
      state.context.userId = user?.id || null;
    }

    if (!state.context.userId) {
      return { error: new Error("Usuario no autenticado") };
    }

    if (!state.context.playerId) {
      const { data: player, error: playerErr } = await supabase
        .from("players")
        .select("id")
        .eq("user_id", state.context.userId)
        .maybeSingle();
      if (playerErr || !player?.id) {
        return { error: playerErr || new Error("No se encontró player para el usuario.") };
      }
      state.context.playerId = player.id;
    }

    if (!state.context.chronicleId && !state.context.sheetId) {
      state.context.chronicleId = localStorage.getItem("currentChronicleId") || null;
    }

    if (!state.context.chronicleId && state.context.sheetId) {
      const { data: row, error: chronicleErr } = await supabase
        .from("chronicle_characters")
        .select("chronicle_id")
        .eq("character_sheet_id", state.context.sheetId)
        .limit(1)
        .maybeSingle();
      if (chronicleErr) {
        return { error: chronicleErr };
      }
      state.context.chronicleId = row?.chronicle_id || null;
    }

    if (!state.context.chronicleId) {
      return {
        error: new Error("Esta hoja no está asociada a una crónica activa para gestionar notas."),
      };
    }

    return { error: null };
  }

  async function refresh() {
    const { error: contextError } = await resolveContext();
    if (contextError) {
      renderContextMessage(contextError.message || "No se pudieron cargar las notas.");
      return;
    }

    const adapter = getAdapter();
    if (!adapter?.fetchRows) {
      renderContextMessage("Tipo de documento no disponible.");
      return;
    }

    const rows = await adapter.fetchRows(buildAdapterContext());
    state.rows = Array.isArray(rows) ? rows : [];
    renderNotes();
  }

  function openNoteViewer(noteId) {
    if (global.ABNSheetWorld) return global.ABNSheetWorld.open(noteId);
    const sharedNotes = noteScreen();
    if (!sharedNotes?.showForPlayer) return;

    sharedNotes.showForPlayer({
      noteId,
      onSaved: () => refresh(),
    });
  }

  function openNoteForm(noteId) {
    if (global.ABNSheetWorld) return global.ABNSheetWorld.open(noteId);
    const sharedNotes = noteScreen();
    if (!sharedNotes) return;

    const note = noteId != null
      ? state.rows.find((n) => String(n.id) === String(noteId)) || null
      : null;

    sharedNotes.openForm({
      note,
      title: note ? "Editar Nota" : "Nueva Nota",
      tagsLowercase: true,
      persistence: {
        type: "chronicle-note",
        supabase: deps.supabaseClient,
        chronicleId: state.context.chronicleId,
        playerId: state.context.playerId,
        errorMessagePrefix: "No se pudo guardar la nota",
      },
      onSaved: async ({ noteId: targetId }) => {
        await refresh();
        if (targetId != null) {
          openNoteViewer(targetId);
        }
      },
      onCancel: (currentNote) => {
        if (currentNote?.id != null) {
          openNoteViewer(currentNote.id);
        }
      },
    });
  }

  function navigateToArchive() {
    if (!state.context.chronicleId) return;
    const hash = `document-archive?id=${encodeURIComponent(state.context.chronicleId)}&type=note`;
    window.parent?.location
      ? (window.parent.location.hash = hash)
      : (window.location.hash = hash);
  }

  function bindListeners() {
    if (state.listenersBound) return;

    const newBtn = document.getElementById("note-new-btn");
    const archiveBtn = document.getElementById("note-archive-btn");

    newBtn?.addEventListener("click", () => {
      void openNoteForm(null);
    });

    archiveBtn?.addEventListener("click", () => navigateToArchive());

    state.listenersBound = true;
  }

  async function init() {
    bindListeners();
    await refresh();
  }

  function setContext(context = {}) {
    if (typeof context.sheetId === "string") {
      state.context.sheetId = context.sheetId;
    }

    if (typeof context.chronicleId === "string") {
      state.context.chronicleId = context.chronicleId;
    }

    if (typeof context.userId === "string") {
      state.context.userId = context.userId;
      state.context.playerId = null;
    }
  }

  global.ABNSheetNotes = {
    configure,
    init,
    setContext,
    refresh,
    renderNotes,
  };
})(window);
