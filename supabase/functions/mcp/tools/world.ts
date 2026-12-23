// Herramientas de Mundo: fichas (PNJ, lugares, objetos, grupos, conocimientos, notas), sus
// relaciones, quién las ve y su punto en el mapa. Todo pasa por las mismas funciones que usa la
// app (world_*), con el token del usuario: valen los mismos permisos que en la pantalla.
import type { McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { z } from "npm:zod@^4.3.6";

import { getMyRole, NOT_PARTICIPANT_MSG } from "../lib/roles.ts";
import { dbFail, fail, ok, type ToolContext } from "../lib/util.ts";

const KINDS = ["npc", "place", "object", "group", "knowledge", "note"] as const;
const SUBTYPES: Record<(typeof KINDS)[number], string[]> = {
  npc: ["vampire", "ghoul", "mortal", "werewolf", "other"],
  place: ["haven", "hq", "elysium", "business", "residence", "interest", "other"],
  object: ["weapon", "vehicle", "artifact", "document", "relic", "container", "other"],
  group: ["clan", "sect", "coterie", "organization", "other"],
  knowledge: ["rumor", "secret", "legend", "event", "other"],
  note: ["hypothesis", "reminder", "research", "other"],
};
const SUBTYPE_HELP = "Subtipo según el tipo. " +
  KINDS.map((kind) => `${kind}: ${SUBTYPES[kind].join(", ")}`).join(". ") + ".";

const chronicleId = z.string().uuid().describe("ID de la crónica (de list_my_chronicles)");
const documentId = z.string().uuid().describe("ID de la ficha (de list_world)");
const kind = z.enum(KINDS).describe(
  "Tipo de ficha: npc (PNJ), place (lugar), object (objeto), group (grupo), knowledge (conocimiento), note (nota)",
);
const LINK_HELP =
  "Para nombrar otra ficha dentro del texto escribí [[doc:ID|Nombre]] con su ID (de list_world): queda como enlace y sigue andando si la ficha cambia de nombre. [[Nombre]] solo enlaza si hay una única ficha con ese título exacto. Nombrar una ficha en el texto no la relaciona: para que aparezca en «Relacionados» usá además link_world_documents.";
const WRITES = { readOnlyHint: false, destructiveHint: false, idempotentHint: false };
const NOT_FOUND = "No se encontró esa ficha (o no tenés acceso).";

type DbError = { code?: string; message?: string } | null;

export function registerWorldTools(server: McpServer, { supabase, userId }: ToolContext) {
  // Las funciones de Mundo rechazan con un mensaje pensado para el usuario (P0001); el resto
  // de los errores no se muestra.
  const rpcFail = (action: string, error: DbError) =>
    error?.code === "P0001" && error.message ? fail(error.message) : dbFail(action, error);

  // deno-lint-ignore no-explicit-any
  const read = async (id: string): Promise<{ doc: any; error: DbError }> => {
    const { data, error } = await supabase.rpc("world_get", { p_id: id });
    return { doc: data, error };
  };

  // Dónde está una ficha: otra ficha, un personaje, un texto libre, o un lugar que no puedo ver.
  // deno-lint-ignore no-explicit-any
  const place = (at: any) =>
    !at ? null : at.hidden ? { oculto: true } : { id: at.id ?? null, tipo: at.kind, titulo: at.title };

  // ---------- Leer ----------

  server.registerTool(
    "list_world",
    {
      title: "Fichas de Mundo",
      description:
        "Lista las fichas de Mundo que podés ver en una crónica (PNJ, lugares, objetos, grupos y conocimientos), sin el texto. Las notas personales van por list_my_notes. Podés filtrar por tipo y por texto en el título.",
      inputSchema: z.object({
        chronicle_id: chronicleId,
        kind: kind.optional(),
        search: z.string().trim().max(100).optional().describe("Texto a buscar en el título"),
        include_archived: z.boolean().default(false).describe("Incluir fichas archivadas"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id, kind, search, include_archived }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      const { data, error } = await supabase.rpc("world_catalog", { p_chronicle_id: chronicle_id });
      if (error) return rpcFail("leer las fichas de Mundo", error);
      const needle = search?.toLowerCase();
      // deno-lint-ignore no-explicit-any
      const rows = ((data?.documents || []) as any[])
        .filter((d) => (include_archived || !d.is_archived) && (!kind || d.kind === kind))
        .filter((d) => !needle || String(d.title).toLowerCase().includes(needle))
        .sort((a, b) => String(a.title).localeCompare(String(b.title), "es"));
      return ok(rows.map((d) => ({
        id: d.id,
        tipo: d.kind,
        subtipo: d.subtype_id,
        titulo: d.title,
        archivada: d.is_archived,
        toda_la_cronica: d.everyone,
        // Jugadores que la conocen (los narradores no se cuentan).
        conocida_por: (d.players || []).map((id: string) => data.people?.[id]?.name).filter(Boolean),
        actualizada: d.updated_at,
      })));
    },
  );

  server.registerTool(
    "get_world_document",
    {
      title: "Ficha de Mundo",
      description:
        "Devuelve una ficha de Mundo completa (en el texto, [[doc:ID|Nombre]] es un enlace a otra ficha): texto, etiquetas, dónde está, qué tiene adentro, relacionados, quién la ve y comentarios. Sirve también para notas y revelaciones, con su mismo ID.",
      inputSchema: z.object({ document_id: documentId }),
      annotations: { readOnlyHint: true },
    },
    async ({ document_id }) => {
      const { doc, error } = await read(document_id);
      if (error) return rpcFail("leer la ficha", error);
      if (!doc) return fail(NOT_FOUND);
      const mark = await supabase.rpc("world_map_mark", { p_id: document_id });
      // deno-lint-ignore no-explicit-any
      const people = (doc.people || []) as any[];
      const names = new Map(people.map((p) => [p.id, p.name]));
      return ok({
        id: doc.id,
        chronicle_id: doc.chronicle_id,
        tipo: doc.kind,
        subtipo: doc.subtype_id,
        titulo: doc.title,
        texto: doc.body_markdown,
        etiquetas: doc.tags || [],
        archivada: doc.is_archived,
        mi_permiso: doc.permission,
        toda_la_cronica: doc.everyone,
        participantes: people.filter((p) => p.permission)
          .map((p) => ({ player_id: p.id, nombre: p.name, jugador: p.player_name, permiso: p.permission })),
        dentro_de: place(doc.organization?.location),
        // deno-lint-ignore no-explicit-any
        contiene: ((doc.organization?.contents || []) as any[]).map(place),
        mapa: mark.data && mark.data.lat != null
          ? {
            lat: mark.data.lat,
            lng: mark.data.lng,
            heredado_de: mark.data.inside_title ?? null,
            lugar: mark.data.place ?? null,
            zona: mark.data.zone ?? null,
          }
          : null,
        // deno-lint-ignore no-explicit-any
        relacionados: ((doc.link_options || []) as any[]).filter((l) => l.linked)
          .map((l) => ({ id: l.id, tipo: l.kind, titulo: l.title })),
        // deno-lint-ignore no-explicit-any
        comentarios: ((doc.comments || []) as any[]).map((c) => ({
          id: c.id,
          autor: c.signature_name || names.get(c.player_id) || "Participante anterior",
          texto: c.body,
          fecha: c.created_at,
        })),
        actualizada: doc.updated_at,
      });
    },
  );

  server.registerTool(
    "get_world_map",
    {
      title: "Mapa de la crónica",
      description:
        "Devuelve los puntos del mapa de una crónica que podés ver: cada ficha con coordenadas propias o heredadas de la ficha que la contiene.",
      inputSchema: z.object({ chronicle_id: chronicleId }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      const { data, error } = await supabase.rpc("world_map", { p_chronicle_id: chronicle_id });
      if (error) return rpcFail("leer el mapa", error);
      // deno-lint-ignore no-explicit-any
      return ok(((data || []) as any[]).map((p) => ({
        id: p.id,
        tipo: p.kind,
        subtipo: p.subtype_id,
        titulo: p.title,
        lat: p.lat,
        lng: p.lng,
        heredado_de: p.inside ?? null,
        puedo_moverlo: p.can_place,
      })));
    },
  );

  // ---------- Escribir ----------

  server.registerTool(
    "create_world_document",
    {
      title: "Crear ficha de Mundo",
      description:
        "Crea una ficha de Mundo en una crónica. Queda privada de quien la crea hasta que se comparta con share_world_document. Pedí confirmación al usuario antes de usarla. " +
        LINK_HELP + " " + SUBTYPE_HELP,
      inputSchema: z.object({
        chronicle_id: chronicleId,
        kind,
        title: z.string().trim().min(1).max(160).describe("Título de la ficha"),
        body: z.string().max(100000).default("").describe(
          "Texto (markdown). Enlaces a otras fichas: [[doc:ID|Nombre]]. Imágenes por enlace: ![descripción](https://...)",
        ),
        subtype: z.string().trim().max(40).optional().describe("Subtipo (opcional)"),
        tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]).describe(
          "Etiquetas (solo se usan en notas)",
        ),
      }),
      annotations: WRITES,
    },
    async ({ chronicle_id, kind, title, body, subtype, tags }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      if (subtype && !SUBTYPES[kind].includes(subtype)) {
        return fail(`Subtipo no válido para ${kind}. Opciones: ${SUBTYPES[kind].join(", ")}.`);
      }
      const { data, error } = await supabase.rpc("world_create", {
        p_chronicle_id: chronicle_id,
        p_kind: kind,
        p_title: title,
        p_body: body,
        p_tags: tags,
        p_subtype_id: subtype ?? null,
      });
      if (error) return rpcFail("crear la ficha", error);
      return ok({ id: data, tipo: kind, titulo: title });
    },
  );

  server.registerTool(
    "update_world_document",
    {
      title: "Editar ficha de Mundo",
      description:
        "Cambia el título, el texto, el subtipo o las etiquetas de una ficha (solo lo que se indique; el resto queda igual). Hace falta ser autor o editor. El tipo se cambia con change_world_document_kind. Pedí confirmación al usuario antes de usarla. " +
        LINK_HELP + " " + SUBTYPE_HELP,
      inputSchema: z.object({
        document_id: documentId,
        title: z.string().trim().min(1).max(160).optional().describe("Título nuevo"),
        body: z.string().max(100000).optional().describe("Texto nuevo completo (markdown); reemplaza al anterior. Enlaces a otras fichas: [[doc:ID|Nombre]]"),
        subtype: z.string().trim().max(40).nullable().optional().describe("Subtipo nuevo, o null para quitarlo"),
        tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().describe(
          "Etiquetas nuevas (reemplazan a las anteriores)",
        ),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ document_id, title, body, subtype, tags }) => {
      const { doc, error: readError } = await read(document_id);
      if (readError) return rpcFail("leer la ficha", readError);
      if (!doc) return fail(NOT_FOUND);
      const next = subtype === undefined ? doc.subtype_id : subtype;
      if (next && !SUBTYPES[doc.kind as (typeof KINDS)[number]].includes(next)) {
        return fail(
          `Subtipo no válido para ${doc.kind}. Opciones: ${SUBTYPES[doc.kind as (typeof KINDS)[number]].join(", ")}.`,
        );
      }
      // `p_expected` evita pisar un cambio hecho por otra persona entre la lectura y el guardado.
      const { error } = await supabase.rpc("world_save", {
        p_id: document_id,
        p_expected: doc.updated_at,
        p_title: title ?? doc.title,
        p_body: body ?? doc.body_markdown,
        p_image: doc.image_url ?? null,
        p_tags: tags ?? null,
        p_subtype_id: next ?? null,
      });
      if (error) return rpcFail("guardar la ficha", error);
      return ok({ id: document_id, titulo: title ?? doc.title });
    },
  );

  server.registerTool(
    "change_world_document_kind",
    {
      title: "Cambiar el tipo de una ficha",
      description:
        "Cambia el tipo de una ficha de Mundo (por ejemplo, un conocimiento que en realidad es un objeto o un grupo). Conserva texto, imagen, comentarios, relacionados y quién la ve; el subtipo se borra porque depende del tipo. Solo el autor. No sirve para notas, ni para convertir algo en nota. Pedí confirmación al usuario antes de usarla.",
      inputSchema: z.object({
        document_id: documentId,
        kind: z.enum(["npc", "place", "object", "group", "knowledge"]).describe(
          "Tipo nuevo: npc (PNJ), place (lugar), object (objeto), group (grupo), knowledge (conocimiento)",
        ),
        subtype: z.string().trim().max(40).optional().describe("Subtipo del tipo nuevo (opcional)"),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ document_id, kind, subtype }) => {
      if (subtype && !SUBTYPES[kind].includes(subtype)) {
        return fail(`Subtipo no válido para ${kind}. Opciones: ${SUBTYPES[kind].join(", ")}.`);
      }
      const { error } = await supabase.rpc("world_set_kind", { p_id: document_id, p_kind: kind });
      if (error) return rpcFail("cambiar el tipo", error);
      if (subtype) {
        const { doc, error: readError } = await read(document_id);
        if (readError || !doc) return rpcFail("leer la ficha", readError);
        const saved = await supabase.rpc("world_save", {
          p_id: document_id,
          p_expected: doc.updated_at,
          p_title: doc.title,
          p_body: doc.body_markdown,
          p_image: doc.image_url ?? null,
          p_tags: null,
          p_subtype_id: subtype,
        });
        if (saved.error) return rpcFail("guardar el subtipo", saved.error);
      }
      return ok({ document_id, tipo: kind, subtipo: subtype ?? null });
    },
  );

  server.registerTool(
    "link_world_documents",
    {
      title: "Relacionar fichas",
      description:
        "Relaciona dos fichas de la misma crónica (aparecen una en «Relacionados» de la otra) o quita la relación. Pedí confirmación al usuario antes de usarla.",
      inputSchema: z.object({
        document_id: documentId,
        other_id: z.string().uuid().describe("ID de la otra ficha"),
        linked: z.boolean().default(true).describe("true para relacionar, false para quitar la relación"),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ document_id, other_id, linked }) => {
      const { error } = await supabase.rpc("world_set_link", {
        p_id: document_id,
        p_other: other_id,
        p_link: linked,
      });
      if (error) return rpcFail("cambiar la relación", error);
      return ok({ document_id, other_id, relacionadas: linked });
    },
  );

  server.registerTool(
    "share_world_document",
    {
      title: "Compartir ficha de Mundo",
      description:
        "Cambia quién ve una ficha. Con everyone abre o cierra la ficha para toda la crónica (la lee cualquier miembro, también quien entre después; solo el autor). Con player_id y permission da o quita acceso a un participante (player_id sale de get_chronicle o de get_world_document). Quien recibe acceso recibe un aviso en la app. Pedí confirmación al usuario antes de usarla.",
      inputSchema: z.object({
        document_id: documentId,
        everyone: z.boolean().optional().describe("true: toda la crónica la lee. false: deja de compartirse así"),
        player_id: z.string().uuid().optional().describe("ID del jugador"),
        permission: z.enum(["reader", "editor", "remove"]).optional().describe(
          "reader: lee y comenta. editor: además edita. remove: quita el acceso",
        ),
      }),
      annotations: WRITES,
    },
    async ({ document_id, everyone, player_id, permission }) => {
      if (everyone === undefined && !player_id) {
        return fail("Indicá everyone, o player_id junto con permission.");
      }
      if (player_id && !permission) return fail("Falta permission para ese jugador.");
      if (everyone !== undefined) {
        const { error } = await supabase.rpc("world_set_everyone", { p_id: document_id, p_on: everyone });
        if (error) return rpcFail("cambiar el acceso de la crónica", error);
      }
      if (player_id) {
        const { error } = await supabase.rpc("world_set_participant", {
          p_id: document_id,
          p_player_id: player_id,
          p_permission: permission,
        });
        if (error) return rpcFail("cambiar el acceso", error);
      }
      return ok({ document_id, toda_la_cronica: everyone, player_id, permiso: permission });
    },
  );

  server.registerTool(
    "set_world_map_mark",
    {
      title: "Ubicar ficha en el mapa",
      description:
        "Marca o mueve el punto de una ficha en el mapa de la crónica, con coordenadas (latitud y longitud en grados decimales). Con remove quita el punto. Hace falta ser autor o editor. Pedí confirmación al usuario antes de usarla.",
      inputSchema: z.object({
        document_id: documentId,
        lat: z.number().min(-90).max(90).optional().describe("Latitud, por ejemplo -34.6096"),
        lng: z.number().min(-180).max(180).optional().describe("Longitud, por ejemplo -58.4208"),
        remove: z.boolean().default(false).describe("true para quitar la ficha del mapa"),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ document_id, lat, lng, remove }) => {
      if (!remove && (lat === undefined || lng === undefined)) {
        return fail("Indicá lat y lng, o remove: true para quitar el punto.");
      }
      const { error } = await supabase.rpc("world_set_map_mark", {
        p_id: document_id,
        p_lat: remove ? null : lat,
        p_lng: remove ? null : lng,
      });
      if (error) return rpcFail("ubicar la ficha en el mapa", error);
      return ok(remove ? { document_id, en_el_mapa: false } : { document_id, lat, lng });
    },
  );

  server.registerTool(
    "move_world_document",
    {
      title: "Poner una ficha dentro de otra",
      description:
        "Pone un PNJ, lugar u objeto dentro de otra ficha (la caja fuerte dentro del refugio) o, sin container_id, lo saca de donde esté. Lo de adentro hereda el punto del mapa de lo que lo contiene. Pedí confirmación al usuario antes de usarla.",
      inputSchema: z.object({
        document_id: documentId,
        container_id: z.string().uuid().nullable().default(null).describe(
          "ID de la ficha que lo contiene, o null para sacarlo",
        ),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ document_id, container_id }) => {
      const { error } = await supabase.rpc("world_move", {
        p_id: document_id,
        p_container: container_id,
        p_sheet: null,
      });
      if (error) return rpcFail("mover la ficha", error);
      return ok({ document_id, dentro_de: container_id });
    },
  );

  server.registerTool(
    "comment_world_document",
    {
      title: "Comentar ficha de Mundo",
      description:
        "Agrega un comentario tuyo a una ficha que podés ver. Lo leen todos los que ven la ficha. Pedí confirmación al usuario antes de usarla.",
      inputSchema: z.object({
        document_id: documentId,
        body: z.string().trim().min(1).max(4000).describe("Texto del comentario"),
      }),
      annotations: WRITES,
    },
    async ({ document_id, body }) => {
      const { error } = await supabase.rpc("world_comment", { p_id: document_id, p_body: body });
      if (error) return rpcFail("publicar el comentario", error);
      return ok({ document_id, publicado: true });
    },
  );

  server.registerTool(
    "archive_world_document",
    {
      title: "Archivar ficha de Mundo",
      description:
        "Archiva una ficha (los demás dejan de verla hasta que se restaure) o la restaura. Solo el autor. No borra nada. Pedí confirmación al usuario antes de usarla.",
      inputSchema: z.object({
        document_id: documentId,
        archived: z.boolean().default(true).describe("true para archivar, false para restaurar"),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ document_id, archived }) => {
      const { error } = await supabase.rpc("world_manage", {
        p_id: document_id,
        p_action: archived ? "archive" : "restore",
      });
      if (error) return rpcFail("archivar la ficha", error);
      return ok({ document_id, archivada: archived });
    },
  );
}
