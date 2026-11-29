import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

/** Contexto que reciben las herramientas: cliente con el token del usuario + su auth uid. */
export interface ToolContext {
  supabase: SupabaseClient;
  userId: string;
}

type TextResult = {
  content: { type: "text"; text: string }[];
  isError?: boolean;
};

/** Respuesta exitosa: el dato como JSON. */
export function ok(data: unknown): TextResult {
  return { content: [{ type: "text", text: JSON.stringify(data) }] };
}

/** Error legible para el asistente (y para el usuario). */
export function fail(message: string): TextResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

/** Error genérico de acceso a datos, sin filtrar detalles internos. */
export function dbFail(action: string, error: { message?: string } | null): TextResult {
  console.error(`mcp: error al ${action}:`, error?.message);
  return fail(`No se pudo ${action}. Probá de nuevo en un rato.`);
}
