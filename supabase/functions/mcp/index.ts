// Servidor MCP de Buenos Aires by Night.
// Cada usuario entra con su propia cuenta (OAuth 2.1 de Supabase Auth); todas las consultas
// usan el cliente de Supabase construido con el token de ese usuario, así que rige RLS.
// Nunca se usa la service-role key.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createMcpHandler, McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { pipeline } from "npm:@supabase/middleware@1";
import { withOAuthProtectedResource, withSupabase } from "npm:@supabase/server@1";

import { registerChronicleTools } from "./tools/chronicles.ts";
import { registerCharacterTools } from "./tools/characters.ts";
import { registerDocumentTools } from "./tools/documents.ts";
import { registerEncounterTools } from "./tools/encounters.ts";
import { registerMapTools } from "./tools/map.ts";
import { registerWorldTools } from "./tools/world.ts";

Deno.serve(
  pipeline(
    // 1. Descubrimiento OAuth para clientes MCP. 2. Verifica el token y entrega un cliente con RLS.
    [withOAuthProtectedResource(), withSupabase({ auth: "user" })],
    (req, ctx) => {
      const userId: string | undefined = ctx.userClaims?.id;
      if (!userId) {
        return Response.json({ error: "No se pudo identificar al usuario." }, { status: 401 });
      }
      const toolCtx = { supabase: ctx.supabase, userId };

      // Un servidor nuevo por pedido: las Edge Functions no guardan estado.
      const handler = createMcpHandler(
        () => {
          const server = new McpServer({ name: "buenos-aires-by-night", version: "0.3.0" });
          registerChronicleTools(server, toolCtx);
          registerCharacterTools(server, toolCtx);
          registerDocumentTools(server, toolCtx);
          registerEncounterTools(server, toolCtx);
          registerMapTools(server, toolCtx);
          registerWorldTools(server, toolCtx);
          return server;
        },
        { onerror: (error: unknown) => console.error("mcp: error del servidor:", error) },
      );

      return handler.fetch(req);
    },
  ),
);

