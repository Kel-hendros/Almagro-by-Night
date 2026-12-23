import type { McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { z } from "npm:zod@^4.3.6";

import { getMyPlayerId, getMyRole, NARRATOR_ONLY_MSG, NOT_PARTICIPANT_MSG } from "../lib/roles.ts";
import { dbFail, fail, ok, type ToolContext } from "../lib/util.ts";

const chronicleId = z.string().uuid().describe("ID de la crónica (de list_my_chronicles)");

export function registerDocumentTools(server: McpServer, { supabase, userId }: ToolContext) {
  // ---------- Recuentos de sesión ----------

  server.registerTool(
    "list_recaps",
    {
      title: "Recuentos de sesión",
      description: "Lista los recuentos de sesión de una crónica (sin el texto), por número de sesión.",
      inputSchema: z.object({ chronicle_id: chronicleId }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      const { data, error } = await supabase
        .from("session_recaps")
        .select("id, session_number, title, session_date")
        .eq("chronicle_id", chronicle_id)
        .order("session_number", { ascending: true });
      if (error) return dbFail("leer los recuentos", error);
      return ok(
        (data || []).map((r) => ({
          id: r.id,
          sesion: r.session_number,
          titulo: r.title,
          fecha: r.session_date,
        })),
      );
    },
  );

  server.registerTool(
    "get_recap",
    {
      title: "Recuento de sesión",
      description: "Devuelve un recuento de sesión completo, con su texto.",
      inputSchema: z.object({ recap_id: z.string().uuid().describe("ID del recuento (de list_recaps)") }),
      annotations: { readOnlyHint: true },
    },
    async ({ recap_id }) => {
      const { data, error } = await supabase
        .from("session_recaps")
        .select("id, chronicle_id, session_number, title, body, session_date")
        .eq("id", recap_id)
        .maybeSingle();
      if (error) return dbFail("leer el recuento", error);
      if (!data) return fail("No se encontró ese recuento (o no tenés acceso).");
      return ok({
        id: data.id,
        chronicle_id: data.chronicle_id,
        sesion: data.session_number,
        titulo: data.title,
        fecha: data.session_date,
        texto: data.body,
      });
    },
  );

  server.registerTool(
    "create_recap",
    {
      title: "Crear recuento de sesión",
      description:
        "Crea un recuento de sesión en una crónica. Solo narradores. Pedí confirmación al usuario antes de usarla. Si no se indica session_number se usa el siguiente al último existente.",
      inputSchema: z.object({
        chronicle_id: chronicleId,
        title: z.string().trim().min(1).max(200).describe("Título del recuento"),
        body: z.string().max(100000).describe("Texto del recuento (markdown)"),
        session_number: z.number().int().min(0).optional().describe("Número de sesión"),
        session_date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Usá el formato AAAA-MM-DD")
          .optional()
          .describe("Fecha de la sesión, AAAA-MM-DD"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    },
    async ({ chronicle_id, title, body, session_number, session_date }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      if (me.role !== "narrator" || !me.playerId) return fail(NARRATOR_ONLY_MSG);

      let number = session_number;
      if (number === undefined) {
        const last = await supabase
          .from("session_recaps")
          .select("session_number")
          .eq("chronicle_id", chronicle_id)
          .order("session_number", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (last.error) return dbFail("calcular el número de sesión", last.error);
        number = (last.data?.session_number ?? 0) + 1;
      }

      const { data, error } = await supabase
        .from("session_recaps")
        .insert({
          chronicle_id,
          session_number: number,
          title,
          body,
          session_date: session_date ?? null,
          created_by: me.playerId,
        })
        .select("id, session_number, title")
        .single();
      if (error) {
        if (error.code === "42501") {
          return fail(
            "No tenés permiso para crear recuentos en esta crónica: solo los narradores que participan de ella pueden hacerlo.",
          );
        }
        return dbFail("crear el recuento", error);
      }
      return ok({ id: data.id, sesion: data.session_number, titulo: data.title });
    },
  );

  // ---------- Notas propias ----------

  server.registerTool(
    "list_my_notes",
    {
      title: "Mis notas",
      description:
        "Lista tus notas personales de una crónica (solo las tuyas, nunca las de otros), sin el texto. Podés filtrar por texto en el título.",
      inputSchema: z.object({
        chronicle_id: chronicleId,
        search: z.string().trim().max(100).optional().describe("Texto a buscar en el título"),
        include_archived: z.boolean().default(false).describe("Incluir notas archivadas"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id, search, include_archived }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role || !me.playerId) return fail(NOT_PARTICIPANT_MSG);
      let query = supabase
        .from("chronicle_notes")
        .select("id, title, tags, is_archived, updated_at")
        .eq("chronicle_id", chronicle_id)
        .eq("player_id", me.playerId)
        .order("updated_at", { ascending: false })
        .limit(100);
      if (!include_archived) query = query.eq("is_archived", false);
      if (search) query = query.ilike("title", `%${search.replace(/[%_\\]/g, "\\$&")}%`);
      const { data, error } = await query;
      if (error) return dbFail("leer tus notas", error);
      return ok(
        (data || []).map((n) => ({
          id: n.id,
          titulo: n.title,
          tags: n.tags,
          archivada: n.is_archived,
          actualizada: n.updated_at,
        })),
      );
    },
  );

  server.registerTool(
    "get_note",
    {
      title: "Nota",
      description: "Devuelve una de tus notas completa, con su texto.",
      inputSchema: z.object({ note_id: z.string().uuid().describe("ID de la nota (de list_my_notes)") }),
      annotations: { readOnlyHint: true },
    },
    async ({ note_id }) => {
      const playerId = await getMyPlayerId(supabase, userId);
      if (!playerId) return fail("No se encontró tu perfil de jugador.");
      const { data, error } = await supabase
        .from("chronicle_notes")
        .select("id, chronicle_id, title, body_markdown, tags, is_archived, updated_at")
        .eq("id", note_id)
        .eq("player_id", playerId)
        .maybeSingle();
      if (error) return dbFail("leer la nota", error);
      if (!data) return fail("No se encontró esa nota entre las tuyas.");
      return ok({
        id: data.id,
        chronicle_id: data.chronicle_id,
        titulo: data.title,
        texto: data.body_markdown,
        tags: data.tags,
        archivada: data.is_archived,
        actualizada: data.updated_at,
      });
    },
  );

  server.registerTool(
    "create_note",
    {
      title: "Crear nota",
      description:
        "Crea una nota personal tuya en una crónica (cualquier participante). Para nombrar una ficha de Mundo dentro del texto escribí [[doc:ID|Nombre]] con su ID (de list_world). Pedí confirmación al usuario antes de usarla.",
      inputSchema: z.object({
        chronicle_id: chronicleId,
        title: z.string().trim().min(1).max(160).describe("Título de la nota"),
        body: z.string().max(100000).default("").describe("Texto de la nota (markdown)"),
        tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]).describe("Etiquetas"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    },
    async ({ chronicle_id, title, body, tags }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role || !me.playerId) return fail(NOT_PARTICIPANT_MSG);
      const { data, error } = await supabase
        .from("chronicle_notes")
        .insert({
          chronicle_id,
          player_id: me.playerId,
          title,
          body_markdown: body,
          tags,
        })
        .select("id, title")
        .single();
      if (error) return dbFail("crear la nota", error);
      return ok({ id: data.id, titulo: data.title });
    },
  );

  // ---------- Revelaciones ----------

  server.registerTool(
    "list_revelations",
    {
      title: "Revelaciones",
      description:
        "Lista las revelaciones de una crónica que te corresponden: el narrador ve todas, un jugador solo las que le entregaron. Sin el texto.",
      inputSchema: z.object({ chronicle_id: chronicleId }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      // La visibilidad (narrador: todas; jugador: asociadas) la aplica RLS.
      const { data, error } = await supabase
        .from("revelations")
        .select("id, title, tags, created_at")
        .eq("chronicle_id", chronicle_id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) return dbFail("leer las revelaciones", error);
      return ok(
        (data || []).map((r) => ({ id: r.id, titulo: r.title, tags: r.tags, creada: r.created_at })),
      );
    },
  );

  server.registerTool(
    "get_revelation",
    {
      title: "Revelación",
      description: "Devuelve una revelación completa, con su texto (solo si te corresponde).",
      inputSchema: z.object({
        revelation_id: z.string().uuid().describe("ID de la revelación (de list_revelations)"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ revelation_id }) => {
      const { data, error } = await supabase
        .from("revelations")
        .select("id, chronicle_id, title, body_markdown, tags, image_url, created_at")
        .eq("id", revelation_id)
        .maybeSingle();
      if (error) return dbFail("leer la revelación", error);
      if (!data) return fail("No se encontró esa revelación (o no te fue entregada).");
      return ok({
        id: data.id,
        chronicle_id: data.chronicle_id,
        titulo: data.title,
        texto: data.body_markdown,
        tags: data.tags,
        tiene_imagen: Boolean(data.image_url),
        creada: data.created_at,
      });
    },
  );
}
