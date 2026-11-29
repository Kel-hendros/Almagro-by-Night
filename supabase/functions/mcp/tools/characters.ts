import type { McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { z } from "npm:zod@^4.3.6";

import { getMyPlayerId, getMyRole, isNarratorOfAny, NOT_PARTICIPANT_MSG } from "../lib/roles.ts";
import { dbFail, fail, ok, type ToolContext } from "../lib/util.ts";

export function registerCharacterTools(server: McpServer, { supabase, userId }: ToolContext) {
  server.registerTool(
    "list_characters",
    {
      title: "Personajes de una crónica",
      description:
        "Lista los personajes de una crónica con su nombre, avatar y dueño. Nunca incluye datos de la hoja: para eso usá get_character_sheet (solo dueño o narrador). 'puede_ver_hoja' indica si vos podés abrirla.",
      inputSchema: z.object({
        chronicle_id: z.string().uuid().describe("ID de la crónica (de list_my_chronicles)"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);

      // Se piden solo columnas livianas: jamás `data` (la política de lectura de la base es abierta).
      const [chars, participants] = await Promise.all([
        supabase
          .from("chronicle_characters")
          .select("character_sheet:character_sheets(id, name, avatar_url, user_id)")
          .eq("chronicle_id", chronicle_id),
        supabase
          .from("chronicle_participants")
          .select("player:players(name, user_id)")
          .eq("chronicle_id", chronicle_id),
      ]);
      if (chars.error) return dbFail("leer los personajes", chars.error);
      if (participants.error) return dbFail("leer los participantes", participants.error);

      const ownerByUser = new Map<string, string | null>();
      // deno-lint-ignore no-explicit-any
      for (const p of (participants.data || []) as any[]) {
        if (p.player?.user_id) ownerByUser.set(p.player.user_id, p.player.name ?? null);
      }

      // deno-lint-ignore no-explicit-any
      const list = ((chars.data || []) as any[])
        .map((row) => row.character_sheet)
        .filter(Boolean)
        .map((s) => ({
          id: s.id,
          nombre: s.name,
          avatar_url: s.avatar_url ?? null,
          dueño: ownerByUser.get(s.user_id) ?? null,
          puede_ver_hoja: s.user_id === userId || me.role === "narrator",
        }));
      return ok(list);
    },
  );

  server.registerTool(
    "get_character_sheet",
    {
      title: "Hoja de personaje",
      description:
        "Devuelve la hoja completa (JSON tal cual está guardada: atributos, habilidades, disciplinas, etc.) de un personaje. Solo la ve su dueño o el narrador de la crónica del personaje; para cualquier otro devuelve únicamente nombre y avatar.",
      inputSchema: z.object({
        character_id: z.string().uuid().describe("ID del personaje (de list_characters)"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ character_id }) => {
      // 1) Solo metadatos: nada de `data` hasta comprobar el permiso.
      const { data: sheet, error } = await supabase
        .from("character_sheets")
        .select("id, name, avatar_url, user_id, chronicle_id")
        .eq("id", character_id)
        .maybeSingle();
      if (error) return dbFail("leer el personaje", error);
      if (!sheet) return fail("No se encontró ese personaje.");

      // 2) Permiso: dueño, o narrador/creador de alguna crónica del personaje.
      let allowed = sheet.user_id === userId;
      if (!allowed) {
        const links = await supabase
          .from("chronicle_characters")
          .select("chronicle_id")
          .eq("character_sheet_id", character_id);
        if (links.error) return dbFail("leer el personaje", links.error);
        const chronicleIds = new Set<string>((links.data || []).map((l) => l.chronicle_id));
        if (sheet.chronicle_id) chronicleIds.add(sheet.chronicle_id);

        const playerId = await getMyPlayerId(supabase, userId);
        allowed = playerId ? await isNarratorOfAny(supabase, playerId, [...chronicleIds]) : false;
      }

      if (!allowed) {
        return fail(
          `No tenés permiso para ver la hoja de "${sheet.name}": solo la ven su dueño y el narrador de su crónica. Lo único que puedo decirte es el nombre${
            sheet.avatar_url ? ` y el avatar (${sheet.avatar_url})` : ""
          }.`,
        );
      }

      // 3) Recién ahora se lee la hoja completa.
      const full = await supabase
        .from("character_sheets")
        .select("data")
        .eq("id", character_id)
        .maybeSingle();
      if (full.error || !full.data) return dbFail("leer la hoja", full.error);

      return ok({
        id: sheet.id,
        nombre: sheet.name,
        avatar_url: sheet.avatar_url ?? null,
        hoja: full.data.data,
      });
    },
  );
}
