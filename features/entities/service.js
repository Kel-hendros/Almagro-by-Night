(function initEntitiesService(global) {
  const ns = (global.ABNEntities = global.ABNEntities || {});

  const BUCKET = "chronicle-entities";
  const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
  const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];

  // Tipos que el narrador crea en la entrega 1 (doc-4). El orden es el de los filtros.
  const KINDS = [
    { key: "npc", label: "PNJ", plural: "PNJs", icon: "user" },
    { key: "place", label: "Lugar", plural: "Lugares", icon: "map-pin" },
    { key: "object", label: "Objeto", plural: "Objetos", icon: "package" },
    { key: "group", label: "Grupo", plural: "Grupos", icon: "users" },
    { key: "knowledge", label: "Conocimiento", plural: "Conocimientos", icon: "scroll-text" },
  ];

  const TRUTH_OPTIONS = [
    { value: "", label: "Sin marcar" },
    { value: "rumor", label: "Rumor" },
    { value: "secret", label: "Secreto" },
    { value: "fact", label: "Hecho" },
  ];

  function db() {
    return global.supabase;
  }

  function kind(key) {
    return KINDS.find((k) => k.key === key) || { key, label: key, plural: key, icon: "circle" };
  }

  async function isNarrator(chronicleId) {
    const { data, error } = await db().rpc("is_narrator_or_chronicle_owner", { p_chronicle_id: chronicleId });
    if (error) return false;
    return Boolean(data);
  }

  async function getChronicle(chronicleId) {
    const { data, error } = await db().from("chronicles").select("id, name").eq("id", chronicleId).maybeSingle();
    return { data, error };
  }

  async function listEntities(chronicleId) {
    const { data, error } = await db()
      .from("chronicle_entities")
      .select("id, kind, name, summary, image_url, tags, is_public, archived_at, updated_at")
      .eq("chronicle_id", chronicleId)
      .neq("kind", "pc")
      .in("kind", KINDS.map((k) => k.key))
      .order("name", { ascending: true });
    return { data: data || [], error };
  }

  async function createEntity({ chronicleId, kind: kindKey, name }) {
    const { data, error } = await db()
      .from("chronicle_entities")
      .insert({ chronicle_id: chronicleId, kind: kindKey, name })
      .select("id")
      .single();
    return { data, error };
  }

  async function getEntity(entityId) {
    const { data, error } = await db()
      .from("chronicle_entities")
      .select("*")
      .eq("id", entityId)
      .maybeSingle();
    return { data, error };
  }

  async function updateEntity(entityId, patch) {
    const { data, error } = await db()
      .from("chronicle_entities")
      .update(patch)
      .eq("id", entityId)
      .select("*")
      .single();
    return { data, error };
  }

  async function deleteEntity(entityId) {
    const { error } = await db().from("chronicle_entities").delete().eq("id", entityId);
    return { error };
  }

  async function listBlocks(entityId) {
    const { data, error } = await db()
      .from("entity_blocks")
      .select("id, kind, title, body_md, visibility, sort_key, updated_at")
      .eq("entity_id", entityId)
      .order("sort_key", { ascending: true })
      .order("created_at", { ascending: true });
    return { data: data || [], error };
  }

  async function createBlock({ entityId, title, bodyMd, sortKey }) {
    const { data, error } = await db()
      .from("entity_blocks")
      .insert({
        entity_id: entityId,
        kind: "markdown",
        title: title || null,
        body_md: bodyMd || "",
        sort_key: sortKey,
        visibility: "restricted",
      })
      .select("id, kind, title, body_md, visibility, sort_key, updated_at")
      .single();
    return { data, error };
  }

  async function updateBlock(blockId, patch) {
    const { data, error } = await db()
      .from("entity_blocks")
      .update(patch)
      .eq("id", blockId)
      .select("id, kind, title, body_md, visibility, sort_key, updated_at")
      .single();
    return { data, error };
  }

  async function deleteBlock(blockId) {
    const { error } = await db().from("entity_blocks").delete().eq("id", blockId);
    return { error };
  }

  async function getNarratorMeta(entityId) {
    const { data, error } = await db()
      .from("entity_narrator_meta")
      .select("entity_id, truth, private_tags, notes_md")
      .eq("entity_id", entityId)
      .maybeSingle();
    return { data, error };
  }

  async function saveNarratorMeta(entityId, patch) {
    const { data, error } = await db()
      .from("entity_narrator_meta")
      .upsert({ entity_id: entityId, ...patch }, { onConflict: "entity_id" })
      .select("entity_id, truth, private_tags, notes_md")
      .single();
    return { data, error };
  }

  function safeFileName(name) {
    const base = String(name || "imagen").normalize("NFD").replace(/[̀-ͯ]/g, "");
    return base.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-").slice(-80) || "imagen";
  }

  // Sube una imagen al bucket de entidades (ruta con la crónica: cuenta en la cuota).
  async function uploadImage({ chronicleId, entityId, file }) {
    if (!file) return { url: null, error: new Error("Elegí una imagen.") };
    if (!IMAGE_TYPES.includes(file.type)) {
      return { url: null, error: new Error("Formato no soportado. Usá PNG, JPG, WEBP, GIF o AVIF.") };
    }
    if (Number(file.size || 0) > MAX_IMAGE_BYTES) {
      return { url: null, error: new Error("La imagen supera el límite de 10 MB.") };
    }
    const { data: quota, error: quotaError } = await db().rpc("check_chronicle_storage_quota", {
      p_chronicle_id: chronicleId,
      p_incoming_bytes: Number(file.size || 0),
    });
    if (quotaError) return { url: null, error: new Error("No se pudo validar el espacio de la crónica.") };
    if (quota?.error === "not_authorized") {
      return { url: null, error: new Error("No tenés permisos en esta crónica para subir imágenes.") };
    }
    if (quota && quota.allowed === false) {
      return { url: null, error: new Error("La crónica se quedó sin espacio para imágenes.") };
    }
    const path = `chronicle/${chronicleId}/entities/${entityId}/${Date.now()}-${safeFileName(file.name)}`;
    const { error } = await db().storage.from(BUCKET).upload(path, file, {
      upsert: false,
      contentType: file.type || undefined,
    });
    if (error) return { url: null, error };
    const { data } = db().storage.from(BUCKET).getPublicUrl(path);
    return { url: data?.publicUrl || null, error: null };
  }

  async function removeImageByUrl(url) {
    const marker = `/${BUCKET}/`;
    const idx = String(url || "").indexOf(marker);
    if (idx < 0) return { error: null };
    const path = decodeURIComponent(url.slice(idx + marker.length).split("?")[0]);
    const { error } = await db().storage.from(BUCKET).remove([path]);
    return { error };
  }

  // Gestor de almacenamiento: borra las imágenes de una entidad (fila "entity" de
  // list_chronicle_storage_items) y le quita la imagen si apuntaba a una de ellas.
  async function deleteStorageItem(item) {
    const paths = (item?.metadata?.storage_paths || []).filter(Boolean);
    if (!paths.length) return { data: { error: "not_found" }, error: null };
    const { error } = await db().storage.from(BUCKET).remove(paths);
    if (error) return { data: null, error };
    const { data: entity } = await db()
      .from("chronicle_entities")
      .select("id, image_url")
      .eq("id", item.item_id)
      .maybeSingle();
    if (entity?.image_url && paths.some((p) => entity.image_url.includes(`/${BUCKET}/${p}`))) {
      const { error: updateError } = await db()
        .from("chronicle_entities")
        .update({ image_url: null })
        .eq("id", entity.id);
      if (updateError) return { data: null, error: updateError };
    }
    return { data: { deleted: true }, error: null };
  }

  ns.service = {
    KINDS,
    TRUTH_OPTIONS,
    kind,
    isNarrator,
    getChronicle,
    listEntities,
    createEntity,
    getEntity,
    updateEntity,
    deleteEntity,
    listBlocks,
    createBlock,
    updateBlock,
    deleteBlock,
    getNarratorMeta,
    saveNarratorMeta,
    uploadImage,
    removeImageByUrl,
    deleteStorageItem,
  };
})(window);
