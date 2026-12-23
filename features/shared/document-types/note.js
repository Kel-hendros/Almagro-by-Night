(function initSharedNoteDocumentType(global) {
  const root = (global.ABNShared = global.ABNShared || {});
  const registry = root.documentTypes;

  if (!registry?.register) return;

  function escapeHtml(value) {
    if (typeof global.escapeHtml === "function") return global.escapeHtml(value);
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function noteScreen() {
    return root.noteScreen || null;
  }

  function tagSystem() {
    return root.tags || null;
  }

  function renderTagsMarkup(tags) {
    const list = Array.isArray(tags)
      ? tags.map((tag) => String(tag || "").trim()).filter(Boolean)
      : [];
    if (!list.length) return "";

    const sharedTags = tagSystem();
    const normalized = sharedTags?.dedupe ? sharedTags.dedupe(list) : list;

    return `<div class="abn-tag-list">${normalized
      .map((tag) => {
        const label = sharedTags?.formatLabel
          ? sharedTags.formatLabel(tag, { displayMode: "title" })
          : tag;
        const className = sharedTags ? "abn-tag" : "da-tag";
        return `<span class="${className}">${escapeHtml(label)}</span>`;
      })
      .join("")}</div>`;
  }

  function buildDetailedListItemOptions(row) {
    const markdown = row?.body_markdown || "";
    const plain = toPlainText(markdown);
    const preview = root.documentList?.buildPreviewText
      ? root.documentList.buildPreviewText(plain, { maxLines: 5 })
      : plain;
    const markdownPreview = root.documentList?.buildPreviewMarkdown
      ? root.documentList.buildPreviewMarkdown(markdown, { maxLines: 5 })
      : String(markdown || "").trim();
    const previewHtml = root.documentList?.renderMarkdownPreview?.(markdownPreview) || "";
    const metaParts = [formatRelativeDate(row?.updated_at || row?.created_at)];
    if (row?.player_name) metaParts.push(String(row.player_name).trim());

    return {
      title: row?.title || "Sin título",
      meta: metaParts.filter(Boolean).join(" · "),
      tagsHtml: renderTagsMarkup(row?.tags),
      preview,
      previewMarkdown: markdownPreview,
      previewHtml,
    };
  }

  function toPlainText(markdown) {
    if (root.worldLinks) markdown = root.worldLinks.displayTitles(markdown || "");
    const sharedNoteScreen = noteScreen();
    if (typeof sharedNoteScreen?.toPlainText === "function") {
      return sharedNoteScreen.toPlainText(markdown);
    }
    return String(markdown || "")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_~`>#-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formatRelativeDate(isoStr) {
    if (!isoStr) return "";
    const date = new Date(isoStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "Editada hoy";
    if (diffDays === 1) return "Editada ayer";
    if (diffDays < 30) return `Editada hace ${diffDays} días`;
    const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }

  function normalizeRow(row) {
    return {
      id: row.id,
      chronicle_id: row.chronicle_id,
      player_id: row.player_id,
      player_name: row.player_name || "",
      title: row.title || "Sin título",
      body_markdown: row.body_markdown || "",
      tags: Array.isArray(row.tags) ? row.tags : [],
      is_archived: Boolean(row.is_archived),
      created_at: row.created_at || new Date().toISOString(),
      updated_at: row.updated_at || row.created_at || new Date().toISOString(),
    };
  }

  function applyArchiveVisibility(rows, ctx) {
    const source = Array.isArray(rows) ? rows : [];
    if (!ctx?.excludeArchived) return source;
    return source.filter((row) => !row?.is_archived);
  }

  async function fetchRows(ctx) {
    const supabase = global.supabase;
    if (!supabase || !ctx.chronicleId) return [];

    const { data, error } = await supabase.rpc("list_chronicle_notes_archive", {
      p_chronicle_id: ctx.chronicleId,
    });

    if (!error) {
      return applyArchiveVisibility((Array.isArray(data) ? data : []).map(normalizeRow), ctx);
    }

    console.warn("NoteDocumentType: RPC fallback", error.message);
    if (ctx.isNarrator || !ctx.currentPlayerId) {
      return [];
    }

    const response = await supabase
      .from("chronicle_notes")
      .select("id, chronicle_id, player_id, title, body_markdown, tags, is_archived, created_at, updated_at")
      .eq("chronicle_id", ctx.chronicleId)
      .eq("player_id", ctx.currentPlayerId)
      .order("updated_at", { ascending: false })
      .order("created_at", { ascending: false });

    if (response.error) {
      console.error("NoteDocumentType: no se pudieron cargar notas", response.error);
      return [];
    }

    return applyArchiveVisibility((response.data || []).map(normalizeRow), ctx);
  }

  function filterRows(rows, query, _ctx, filters = {}) {
    const source = Array.isArray(rows) ? rows : [];
    const normalizedQuery = String(query || "").trim().toLowerCase();
    const sharedTags = tagSystem();
    const selectedTag = String(filters?.selectedTag || "").trim().toLowerCase();
    if (!normalizedQuery && !selectedTag) return source;

    return source.filter((row) => {
      const haystack = `${row.title} ${row.body_markdown} ${(row.tags || []).join(" ")} ${row.player_name || ""}`.toLowerCase();
      const tags = Array.isArray(row?.tags) ? row.tags : [];
      const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery);
      const matchesTag =
        !selectedTag ||
        tags.some((tag) => {
          const normalizedTag = sharedTags?.createTagKey
            ? sharedTags.createTagKey(tag)
            : String(tag || "").trim().toLowerCase();
          return normalizedTag === selectedTag;
        });
      return matchesQuery && matchesTag;
    });
  }

  function getTagFilterStats(rows, _ctx, filters = {}) {
    const sharedTags = tagSystem();
    if (!sharedTags?.collectStats) return [];

    return sharedTags.collectStats(rows, {
      getTags: (row) => row?.tags,
      selectedTag: filters?.selectedTag || null,
      selectedLabel: filters?.selectedTagLabel || "",
    });
  }

  function renderCard(row, ctx) {
    const plain = toPlainText(row.body_markdown || "");
    const preview = plain.length > 180 ? `${plain.slice(0, 180)}…` : plain;
    const archivedLabel = row.is_archived ? '<span class="da-inline-badge">Archivada</span>' : "";

    return `
      <article class="abn-note-card abn-note-card--clickable" data-document-id="${escapeHtml(row.id)}">
        <div class="abn-note-card-head">
          <h3 class="abn-note-card-title">${escapeHtml(row.title || "Sin título")}</h3>
          ${archivedLabel}
        </div>
        <p class="abn-note-card-meta">${escapeHtml(formatRelativeDate(row.updated_at || row.created_at))}</p>
        <div class="abn-note-card-tags">
          ${renderTagsMarkup(row.tags)}
        </div>
        ${preview ? `<p class="abn-note-card-preview">${escapeHtml(preview)}</p>` : ""}
      </article>
    `;
  }

  function groupRowsByOwner(rows, ctx) {
    const source = Array.isArray(rows) ? rows : [];
    const currentPlayerId = String(ctx.currentPlayerId || "");
    const ownRows = [];
    const othersMap = new Map();

    source.forEach((row) => {
      const rowPlayerId = String(row?.player_id || "");
      if (currentPlayerId && rowPlayerId === currentPlayerId) {
        ownRows.push(row);
        return;
      }

      const key = rowPlayerId || `player:${String(row?.player_name || "").trim().toLowerCase()}`;
      const current = othersMap.get(key) || {
        title: String(row?.player_name || "").trim() || "Jugador",
        rows: [],
      };
      current.rows.push(row);
      othersMap.set(key, current);
    });

    const otherGroups = Array.from(othersMap.values()).sort((a, b) =>
      a.title.localeCompare(b.title, "es", { sensitivity: "base" }),
    );

    return { ownRows, otherGroups };
  }

  function renderGroupSection(title, rows, ctx, { emptyMessage = "" } = {}) {
    const list = Array.isArray(rows) ? rows : [];
    const cardsHtml = list.map((row) => renderCard(row, ctx)).join("");

    return `
      <section class="da-group" data-group-title="${escapeHtml(title)}">
        <header class="da-group-header">
          <h2 class="da-group-title">${escapeHtml(title)}</h2>
        </header>
        <div class="da-group-list">
          ${cardsHtml || `<p class="da-group-empty">${escapeHtml(emptyMessage || "Sin notas.")}</p>`}
        </div>
      </section>
    `;
  }

  function renderList(rows, ctx, { query } = {}) {
    const { ownRows, otherGroups } = groupRowsByOwner(rows, ctx);
    const searching = Boolean(String(query || "").trim());
    const ownEmptyMessage = searching
      ? "No hay coincidencias en Mis Notas."
      : "No hay notas en esta sección.";

    const sections = [
      renderGroupSection("Mis Notas", ownRows, ctx, { emptyMessage: ownEmptyMessage }),
    ];

    if (otherGroups.length) {
      otherGroups.forEach((group) => {
        sections.push(renderGroupSection(group.title, group.rows, ctx));
      });
    }

    return `<div class="da-groups">${sections.join("")}</div>`;
  }

  async function openCreate(ctx, helpers) {
    if (!ctx.currentPlayerId || !ctx.chronicleId) return;
    if (await root.worldService?.available()) {
      return root.worldScreen.open({ chronicleId: ctx.chronicleId, onSaved: () => helpers?.refresh?.() });
    }
    if (ctx.isNarrator) return;
    noteScreen()?.openForm?.({
      title: "Nueva Nota",
      persistence: {
        type: "chronicle-note",
        supabase: global.supabase,
        chronicleId: ctx.chronicleId,
        playerId: ctx.currentPlayerId,
        errorMessagePrefix: "No se pudo guardar la nota",
      },
      onSaved: async ({ noteId }) => {
        await helpers?.refresh?.();
        if (noteId) {
          noteScreen()?.showForPlayer?.({ noteId, onSaved: () => helpers?.refresh?.() });
        }
      },
    });
  }

  async function handleListClick(event, _ctx, helpers) {
    const card = event.target.closest("[data-document-id]");
    if (!card?.dataset.documentId) return false;

    noteScreen()?.showForPlayer?.({
      noteId: card.dataset.documentId,
      onSaved: () => helpers?.refresh?.(),
    });
    return true;
  }

  registry.register("note", {
    getArchiveTitle(ctx) {
      return `Archivo de Notas · ${ctx.chronicle?.name || "Crónica"}`;
    },
    getArchiveSubtitle(ctx) {
      return "Tus notas y las que compartieron con vos";
    },
    getSearchPlaceholder() {
      return "Buscar por título, cuerpo, tag o jugador...";
    },
    getCreateLabel() {
      return "Nueva Nota";
    },
    canCreate(ctx) {
      return !ctx.isNarrator;
    },
    getPageSize() {
      return 20;
    },
    getListLayout() {
      return "stack";
    },
    getEmptyMessage(ctx, { query }) {
      if (query) return "Sin resultados.";
      return ctx.isNarrator
        ? "No hay notas disponibles en esta crónica."
        : "No tienes notas en esta crónica.";
    },
    buildDetailedListItemOptions,
    fetchRows,
    filterRows,
    getTagFilterStats,
    renderList,
    renderCard,
    openCreate,
    handleListClick,
  });
})(window);
