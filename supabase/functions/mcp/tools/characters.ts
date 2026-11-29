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

      // Se piden solo columnas livianas: jamás `data` (la lectura de hojas es abierta para cualquier usuario).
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
          puede_ver_hoja: s.user_id === userId || (me.role === "narrator" && ownerByUser.has(s.user_id)),
        }));
      return ok(list);
    },
  );

  server.registerTool(
    "get_character_sheet",
    {
      title: "Hoja de personaje",
      description:
        "Devuelve la hoja completa (JSON tal cual está guardada: atributos, habilidades, disciplinas, etc.) de un personaje. Solo la ve su dueño o el narrador de la crónica del personaje; para otros participantes de esa crónica devuelve únicamente nombre y avatar, y para quien no comparte ninguna crónica con el personaje, nada.",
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

      // 2) Permiso. Un vínculo personaje-crónica solo es genuino si el dueño de la hoja participa
      // de esa crónica (cualquier creador puede vincular hojas ajenas a su crónica, así que
      // "narrador de una crónica vinculada" por sí solo no alcanza).
      const isOwner = sheet.user_id === userId;
      let allowed = isOwner;
      let sharesChronicle = isOwner;
      if (!isOwner) {
        const links = await supabase
          .from("chronicle_characters")
          .select("chronicle_id")
          .eq("character_sheet_id", character_id);
        if (links.error) return dbFail("leer el personaje", links.error);
        const candidates = new Set<string>((links.data || []).map((l) => l.chronicle_id));
        if (sheet.chronicle_id) candidates.add(sheet.chronicle_id);

        const owner = await supabase
          .from("players")
          .select("id")
          .eq("user_id", sheet.user_id)
          .maybeSingle();
        if (owner.error) return dbFail("leer el personaje", owner.error);

        let genuine: string[] = [];
        if (owner.data?.id && candidates.size) {
          const ownerParts = await supabase
            .from("chronicle_participants")
            .select("chronicle_id")
            .eq("player_id", owner.data.id)
            .in("chronicle_id", [...candidates]);
          if (ownerParts.error) return dbFail("leer el personaje", ownerParts.error);
          genuine = (ownerParts.data || []).map((r) => r.chronicle_id);
        }

        const playerId = genuine.length ? await getMyPlayerId(supabase, userId) : null;
        if (playerId) {
          allowed = await isNarratorOfAny(supabase, playerId, genuine);
          if (allowed) {
            sharesChronicle = true;
          } else {
            const mine = await supabase
              .from("chronicle_participants")
              .select("chronicle_id")
              .eq("player_id", playerId)
              .in("chronicle_id", genuine)
              .limit(1);
            if (mine.error) return dbFail("leer el personaje", mine.error);
            sharesChronicle = (mine.data?.length ?? 0) > 0;
          }
        }
      }

      // Sin ninguna crónica en común: no se revela ni el nombre ni el avatar.
      if (!sharesChronicle) return fail("No se encontró ese personaje.");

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
