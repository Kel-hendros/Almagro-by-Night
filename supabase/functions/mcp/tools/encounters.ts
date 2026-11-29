import type { McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { z } from "npm:zod@^4.3.6";

import { getMyRole, NOT_PARTICIPANT_MSG } from "../lib/roles.ts";
import { dbFail, fail, ok, type ToolContext } from "../lib/util.ts";

export function registerEncounterTools(server: McpServer, { supabase, userId }: ToolContext) {
  server.registerTool(
    "list_encounters",
    {
      title: "Encuentros",
      description:
        "Lista los encuentros de una crónica con su estado (wip, ready, in_game, archived). El narrador ve los que sus permisos le permitan (puede ser que solo vea los que están en juego); un jugador solo los que están en juego (in_game).",
      inputSchema: z.object({
        chronicle_id: z.string().uuid().describe("ID de la crónica (de list_my_chronicles)"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);

      // Sin `data` (mapa, fichas): solo campos mínimos.
      let query = supabase
        .from("encounters")
        .select("id, name, status, created_at")
        .eq("chronicle_id", chronicle_id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (me.role !== "narrator") query = query.eq("status", "in_game");

      const { data, error } = await query;
      if (error) return dbFail("leer los encuentros", error);
      return ok(
        (data || []).map((e) => ({ id: e.id, nombre: e.name, estado: e.status, creado: e.created_at })),
      );
    },
  );
}
