import type { McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { z } from "npm:zod@^4.3.6";

import { getMyPlayerId, getMyRole, NARRATOR_ONLY_MSG, NOT_PARTICIPANT_MSG } from "../lib/roles.ts";
import { dbFail, fail, ok, type ToolContext } from "../lib/util.ts";

const uuid = z.string().uuid().describe("ID de la crónica (de list_my_chronicles)");

export function registerChronicleTools(server: McpServer, { supabase, userId }: ToolContext) {
  server.registerTool(
    "list_my_chronicles",
    {
      title: "Mis crónicas",
      description:
        "Lista las crónicas del usuario con su rol en cada una (narrator o player), estado y fecha de la próxima partida. Usala para resolver el nombre de una crónica a su ID.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    async () => {
      const playerId = await getMyPlayerId(supabase, userId);
      if (!playerId) return fail("No se encontró tu perfil de jugador en Buenos Aires by Night.");

      const [participations, owned] = await Promise.all([
        supabase
          .from("chronicle_participants")
          .select("role, chronicle:chronicles(id, name, status, next_session, creator_id)")
          .eq("player_id", playerId),
        supabase
          .from("chronicles")
          .select("id, name, status, next_session, creator_id")
          .eq("creator_id", playerId),
      ]);
      if (participations.error) return dbFail("leer tus crónicas", participations.error);
      if (owned.error) return dbFail("leer tus crónicas", owned.error);

      const byId = new Map<string, Record<string, unknown>>();
      // deno-lint-ignore no-explicit-any
      for (const row of (participations.data || []) as any[]) {
        const c = row.chronicle;
        if (!c) continue;
        byId.set(c.id, {
          id: c.id,
          nombre: c.name,
          estado: c.status,
          mi_rol: row.role === "narrator" || c.creator_id === playerId ? "narrator" : "player",
          es_creador: c.creator_id === playerId,
          proxima_partida: c.next_session,
        });
      }
      for (const c of owned.data || []) {
        if (byId.has(c.id)) continue;
        byId.set(c.id, {
          id: c.id,
          nombre: c.name,
          estado: c.status,
          mi_rol: "narrator",
          es_creador: true,
          proxima_partida: c.next_session,
        });
      }
      return ok([...byId.values()]);
    },
  );

  server.registerTool(
    "get_chronicle",
    {
      title: "Detalle de una crónica",
      description:
        "Detalle de una crónica: descripción, estado, próxima partida y participantes con su rol.",
      inputSchema: z.object({ chronicle_id: uuid }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);

      const [chronicle, participants] = await Promise.all([
        supabase
          .from("chronicles")
          .select("id, name, description, status, next_session, in_game_date, creator_id")
          .eq("id", chronicle_id)
          .maybeSingle(),
        supabase
          .from("chronicle_participants")
          .select("role, player:players(id, name)")
          .eq("chronicle_id", chronicle_id),
      ]);
      if (chronicle.error || !chronicle.data) return dbFail("leer la crónica", chronicle.error);
      if (participants.error) return dbFail("leer los participantes", participants.error);

      const c = chronicle.data;
      return ok({
        id: c.id,
        nombre: c.name,
        descripcion: c.description,
        estado: c.status,
        mi_rol: me.role,
        proxima_partida: c.next_session,
        fecha_en_juego: c.in_game_date,
        // deno-lint-ignore no-explicit-any
        participantes: ((participants.data || []) as any[]).map((p) => ({
          nombre: p.player?.name ?? null,
          rol: p.role,
          es_creador: p.player?.id === c.creator_id,
        })),
      });
    },
  );

  server.registerTool(
    "set_next_session",
    {
      title: "Cambiar la próxima partida",
      description:
        "Cambia la fecha y hora de la próxima partida de una crónica (o la borra con null). Solo narradores; además hoy solo su creador puede editar la crónica. Pedí confirmación al usuario antes de usarla. La fecha va en formato ISO 8601 con zona horaria (ej. 2026-12-20T21:00:00-03:00).",
      inputSchema: z.object({
        chronicle_id: uuid,
        next_session: z
          .string()
          .refine(
            (v) => /([zZ]|[+-]\d{2}:?\d{2})$/.test(v) && !Number.isNaN(Date.parse(v)),
            "Usá fecha ISO 8601 con zona horaria, ej. 2026-12-20T21:00:00-03:00",
          )
          .nullable()
          .describe("Fecha ISO 8601 con zona horaria, o null para borrarla"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    },
    async ({ chronicle_id, next_session }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      if (me.role !== "narrator") return fail(NARRATOR_ONLY_MSG);
      if (!me.isCreator) {
        return fail(
          "Solo el creador de la crónica puede cambiar la fecha de la próxima partida (así están configurados los permisos hoy). Pedile al creador que lo haga desde la app.",
        );
      }

      const value = next_session === null ? null : new Date(next_session).toISOString();
      const { data, error } = await supabase
        .from("chronicles")
        .update({ next_session: value })
        .eq("id", chronicle_id)
        .select("id, name, next_session");
      if (error) return dbFail("cambiar la próxima partida", error);
      if (!data?.length) {
        return fail(
          "No tenés permiso para cambiar esto: solo el creador de la crónica puede editarla.",
        );
      }
      return ok({ id: data[0].id, nombre: data[0].name, proxima_partida: data[0].next_session });
    },
  );
}
