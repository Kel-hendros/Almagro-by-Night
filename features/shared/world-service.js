// Adaptador de documentos de Mundo. Las notas y revelaciones conservan su ID.
(function initWorldService(global) {
  const root = (global.ABNShared = global.ABNShared || {});
  const bucket = "world-documents";
  const prefix = "abn-private://" + bucket + "/";
  let support;
  async function available() {
    // Permite desplegar el cliente antes de aplicar sql/world_documents.sql.
    if (!support) {
      support = global.supabase.from("world_documents").select("id").limit(0).then(({ error }) => {
        if (!error) return true;
        if (!["PGRST205", "42P01"].includes(error.code)) {
          support = null;
          console.warn("No se pudo verificar Mundo", error);
        }
        return false;
      });
    }
    return support;
  }

  async function rpc(name, args) {
    const { data, error } = await global.supabase.rpc(name, args);
    if (error) throw new Error(error.message);
    return data;
  }

  // Averigua cómo se llama el lugar de un punto recién marcado y lo guarda con él. Si el
  // servicio de mapas no responde, el punto queda sin nombre y la ficha muestra coordenadas.
  async function namePlace(id, lat, lng) {
    try {
      const place = await global.ABNSharedMap?.reversePlace?.(lat, lng);
      if (!place) return false;
      await rpc("world_set_map_place", { p_id: id, p_lat: lat, p_lng: lng, p_place: place });
      return true;
    } catch (error) {
      console.warn("No se pudo guardar el nombre del lugar", error);
      return false;
    }
  }

  async function list(chronicleId) {
    const { data, error } = await global.supabase.rpc("world_catalog", { p_chronicle_id: chronicleId });
    if (error) return { error, data: [] };
    const titles = new Map(data.documents.map(row => [row.id, row.title]));
    return { data: data.documents.map(row => ({
      ...row, name: row.title, archived_at: row.is_archived ? row.updated_at : null,
      participants: row.players.map(id => data.people[id]).filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
      summary: root.documentList.stripMarkdownPreservingBreaks(
        root.worldLinks.displayTitles(row.body_markdown || "", titles)
      ).slice(0, 220),
    })) };
  }

  // Las fichas nuevas todavía no tienen world_get. La política de lectura
  // de world_documents limita este índice a documentos visibles para el jugador.
  async function mentionOptions(chronicleId) {
    const rows = [];
    const size = 500;
    while (true) {
      const { data, error } = await global.supabase.from("world_documents")
        .select("id,kind,title").eq("chronicle_id", chronicleId).eq("is_archived", false)
        .order("title").order("id").range(rows.length, rows.length + size - 1);
      if (error) throw error;
      rows.push(...data);
      if (data.length < size) return rows;
    }
  }

  async function imageUrl(ref) {
    if (!ref) return "";
    if (/^https?:\/\//i.test(ref)) return ref;
    if (!ref.startsWith(prefix)) return (await root.handouts?.resolveImageSignedUrl(ref)) || "";
    const { data } = await global.supabase.storage.from(bucket).createSignedUrl(ref.slice(prefix.length), 900);
    return data?.signedUrl || "";
  }

  function validateImage(file) {
    if (!/^image\/(png|jpeg|gif|webp|avif)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
      throw new Error("Usá una imagen PNG, JPEG, GIF, WebP o AVIF de hasta 10 MB.");
    }
  }

  async function upload(doc, file) {
    validateImage(file);
    const quota = await rpc("check_chronicle_storage_quota", {
      p_chronicle_id: doc.chronicle_id, p_incoming_bytes: file.size,
    });
    if (quota?.error || quota?.allowed === false) throw new Error("No hay espacio disponible para esa imagen.");
    const path = "chronicle/" + doc.chronicle_id + "/" + doc.id + "/" + crypto.randomUUID() + "." + file.type.split("/")[1];
    const { error } = await global.supabase.storage.from(bucket).upload(path, file, { contentType: file.type });
    if (error) throw new Error("No se pudo subir la imagen.");
    return prefix + path;
  }

  async function discard(ref) {
    if (!ref?.startsWith(prefix)) return;
    const { error } = await global.supabase.storage.from(bucket).remove([ref.slice(prefix.length)]);
    if (error) console.warn("No se pudo retirar la imagen anterior", error);
  }

  async function save(doc, { title, body, file, removeImage, tags, subtypeId }) {
    const image = file ? await upload(doc, file) : removeImage ? null : doc.image_url;
    try {
      await rpc("world_save", {
        p_id: doc.id, p_expected: doc.updated_at, p_title: title,
        p_body: body, p_image: image || null, p_tags: tags ?? null, p_subtype_id: subtypeId,
      });
    } catch (error) {
      if (file) await discard(image);
      throw error;
    }
    if (doc.image_url !== image) await discard(doc.image_url);
  }

  async function remove(doc) {
    // La política de Storage requiere que la ficha aún exista para quitar la portada.
    if (doc.image_url?.startsWith(prefix)) {
      await save(doc, { title: doc.title, body: doc.body_markdown, removeImage: true });
    }
    await rpc("world_manage", { p_id: doc.id, p_action: "delete" });
  }

  root.worldService = {
    available, list, imageUrl, validateImage, save, remove, mentionOptions,
    get: id => rpc("world_get", { p_id: id }),
    sheet: sheet => rpc("world_sheet", { p_sheet: sheet }),
    favorite: (id, sheet, category, add) => rpc("world_set_favorite", {
      p_id: id, p_sheet: sheet, p_category: category, p_add: add,
    }),
    mapMark: id => rpc("world_map_mark", { p_id: id }),
    setMapMark: async (id, lat, lng) => {
      await rpc("world_set_map_mark", { p_id: id, p_lat: lat, p_lng: lng });
      if (lat != null && lng != null) await namePlace(id, lat, lng);
    },
    namePlace,
    move: (id, destination, shareWith = null) => rpc("world_move", {
      p_id: id, p_container: destination?.kind === "pc" ? null : destination?.id ?? null,
      p_sheet: destination?.kind === "pc" ? destination.id : null, p_share_with: shareWith,
      p_location_text: destination?.kind === "text" ? destination.title : null,
    }),
    link: (id, other, link) => rpc("world_set_link", { p_id: id, p_other: other, p_link: link }),
    create: (chronicleId, kind, title, body = "", tags = [], subtypeId = null) => rpc("world_create", {
      p_chronicle_id: chronicleId, p_kind: kind, p_title: title, p_body: body, p_tags: tags,
      p_subtype_id: subtypeId,
    }),
    participant: (id, player, permission) => rpc("world_set_participant", {
      p_id: id, p_player_id: player, p_permission: permission,
    }),
    manage: (id, action) => rpc("world_manage", { p_id: id, p_action: action }),
    comment: (id, body, commentId = null, characterId = null) => rpc("world_comment", {
      p_id: id, p_body: body, p_comment_id: commentId, p_character_id: characterId,
    }),
  };
})(window);
