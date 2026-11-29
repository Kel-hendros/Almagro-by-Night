import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

export type Role = "narrator" | "player" | null;

export interface MyRole {
  /** players.id del usuario que llama (null si no tiene perfil). */
  playerId: string | null;
  /** Rol efectivo en la crónica; null si no participa. */
  role: Role;
  /** true si es el creador de la crónica (único que puede editarla según RLS). */
  isCreator: boolean;
}

/** players.id del usuario autenticado. */
export async function getMyPlayerId(
  supabase: SupabaseClient,
  userId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("players")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.id ?? null;
}

/**
 * Rol del usuario en una crónica, leyendo chronicle_participants y chronicles.creator_id.
 * El creador cuenta como narrador (igual que las políticas de la base).
 */
export async function getMyRole(
  supabase: SupabaseClient,
  userId: string,
  chronicleId: string,
): Promise<MyRole> {
  const playerId = await getMyPlayerId(supabase, userId);
  if (!playerId) return { playerId: null, role: null, isCreator: false };

  const [participation, chronicle] = await Promise.all([
    supabase
      .from("chronicle_participants")
      .select("role")
      .eq("chronicle_id", chronicleId)
      .eq("player_id", playerId)
      .maybeSingle(),
    supabase
      .from("chronicles")
      .select("creator_id")
      .eq("id", chronicleId)
      .maybeSingle(),
  ]);
  if (participation.error) throw new Error(participation.error.message);
  if (chronicle.error) throw new Error(chronicle.error.message);

  const isCreator = chronicle.data?.creator_id === playerId;
  let role: Role = null;
  if (participation.data?.role === "narrator" || isCreator) role = "narrator";
  else if (participation.data?.role === "player") role = "player";
  return { playerId, role, isCreator };
}

/** true si el usuario es narrador (o creador) de al menos una de las crónicas dadas. */
export async function isNarratorOfAny(
  supabase: SupabaseClient,
  playerId: string,
  chronicleIds: string[],
): Promise<boolean> {
  if (!chronicleIds.length) return false;
  const [narrations, created] = await Promise.all([
    supabase
      .from("chronicle_participants")
      .select("chronicle_id")
      .eq("player_id", playerId)
      .eq("role", "narrator")
      .in("chronicle_id", chronicleIds)
      .limit(1),
    supabase
      .from("chronicles")
      .select("id")
      .eq("creator_id", playerId)
      .in("id", chronicleIds)
      .limit(1),
  ]);
  if (narrations.error) throw new Error(narrations.error.message);
  if (created.error) throw new Error(created.error.message);
  return (narrations.data?.length ?? 0) > 0 || (created.data?.length ?? 0) > 0;
}

export const NOT_PARTICIPANT_MSG =
  "No participás en esa crónica (o no existe). Usá list_my_chronicles para ver tus crónicas.";
export const NARRATOR_ONLY_MSG =
  "Solo el narrador de la crónica puede hacer esto. Tu rol en esta crónica es de jugador.";
