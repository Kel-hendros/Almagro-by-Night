// Herramientas del mapa de encuentros: ver una escena (con su imagen de fondo), crearla y editar
// su grilla, su luz, sus muros, sus luces, sus puntos de interés y sus fichas. Se escribe en las mismas tablas que la app
// (map_scenes, map_walls, map_lights, map_pins, map_tokens) con el token del usuario: valen los permisos del narrador.
import type { McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { encodeBase64 } from "jsr:@std/encoding@^1/base64";
import { z } from "npm:zod@^4.3.6";

import { getMyRole, NARRATOR_ONLY_MSG, NOT_PARTICIPANT_MSG } from "../lib/roles.ts";
import { dbFail, fail, ok, type ToolContext } from "../lib/util.ts";

const UNITS_HELP =
  "Las coordenadas de la escena son los píxeles de la imagen de fondo a tamaño real: (0,0) es la esquina de arriba a la izquierda, x crece a la derecha e y hacia abajo. Una casilla mide grid_size píxeles.";
const WRITES = { readOnlyHint: false, destructiveHint: false, idempotentHint: false };
const DELETES = { readOnlyHint: false, destructiveHint: true, idempotentHint: true };
const NOT_FOUND = "No se encontró esa escena (o no tenés acceso).";
const WEATHER = ["none", "snow", "rain", "embers", "sand", "clouds", "mist"] as const;
// Lado mayor de la imagen que se devuelve y peso hasta el que se manda sin reducir.
const VIEW_SIDE = 1568;
const PASS_BYTES = 700 * 1024;
const MAX_BYTES = 12 * 1024 * 1024;
const MAX_SEGMENTS = 1000;

const chronicleId = z.string().uuid().describe("ID de la crónica (de list_my_chronicles)");
const sceneId = z.string().uuid().describe("ID de la escena (de list_map_scenes)");
const coord = z.number().finite();
const meters = z.number().finite();
// Etiquetas libres para nombrar una pieza o un grupo. Siempre en minúsculas.
const tag = z.string().trim().toLowerCase().regex(/^[\p{L}\p{N}][\p{L}\p{N} _-]{0,39}$/u, {
  message: "Una etiqueta lleva letras, números, espacios, guiones o guiones bajos, hasta 40 caracteres",
});
const tagList = z.array(tag).max(16);
const TAGS_HELP =
  "Las etiquetas son palabras libres para nombrar una pieza o un grupo (garage, emergencia, empañada). Se guardan en minúsculas.";
// Lista de etiquetas como la espera el filtro de la base: {"a","b c"}.
const tagArray = (tags: string[]) => "{" + tags.map((t) => `"${t}"`).join(",") + "}";

const wallProps = {
  type: z.enum(["solid", "door"]).optional().describe("solid (muro) o door (puerta). Por defecto solid"),
  is_open: z.boolean().optional().describe("Solo puertas: abierta"),
  locked: z.boolean().optional().describe("Solo puertas: trabada"),
  secret: z.boolean().optional().describe("Solo puertas: secreta (los jugadores la ven como muro)"),
  blocks: z.enum(["sight", "light", "movement"]).nullable().optional().describe(
    "Qué frena además del paso. Sin dato (null) frena vista y luz. sight: solo la vista. light: solo la luz. movement: solo el paso, deja ver y pasar la luz (una ventana, una reja)",
  ),
  limited: z.boolean().optional().describe("Muro bajo o seto: se ve por encima del primero, no del segundo"),
  passable: z.boolean().optional().describe("Se puede cruzar aunque frene vista y luz (una cortina)"),
  direction: z.enum(["left", "right"]).nullable().optional().describe(
    "De qué lado deja pasar la luz, mirando del primer punto al segundo. Sin dato frena de los dos",
  ),
  elevation: meters.nullable().optional().describe("Altura de la base, en metros desde el suelo"),
  wall_height: meters.positive().nullable().optional().describe("Alto del muro en metros. Sin dato, sin límite"),
  tags: tagList.optional().describe("Etiquetas de la pieza. Reemplaza las que tenía"),
};

const lightProps = {
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().describe("Color #rrggbb. Por defecto blanco"),
  intensity: z.number().min(0).max(100).optional().describe("Intensidad. Por defecto 1"),
  animation: z.enum(["none", "torch", "candle", "pulse", "magic", "smoulder"]).optional(),
  kind: z.enum(["candle", "torch", "lantern", "magical", "darkness", "custom"]).nullable().optional()
    .describe("Qué es la luz: elige su marca en el mapa"),
  hidden: z.boolean().optional().describe("Apagada"),
  rotation: z.number().finite().nullable().optional().describe("Hacia dónde apunta el haz, en grados: 0 arriba, 90 derecha"),
  angle: z.number().gt(0).max(360).nullable().optional().describe("Ancho del haz en grados. Sin dato alumbra para todos lados"),
  inner_angle: z.number().min(0).max(360).nullable().optional().describe("Ancho de la parte del haz que alumbra del todo"),
  elevation: meters.nullable().optional().describe("Altura del foco en metros"),
  darkness: z.boolean().optional().describe("Es una fuente de oscuridad"),
  tags: tagList.optional().describe("Etiquetas de la luz. Reemplaza las que tenía"),
};

type Dict = Record<string, unknown>;
// Los íconos que ofrece el editor de POI de la app (sin las secuencias de números y letras).
const POI_ICONS = [
  "pin", "note", "treasure", "combat", "boss", "lore", "trap", "quest", "important", "npc", "secret", "clue",
  "signpost", "street-sign", "route-sign", "traffic-light", "security-camera", "dome-camera", "alarm-panel", "safe",
  "police", "ambulance", "fire-department", "military", "guard-booth",
  "pentagram", "rag-doll", "candle", "altar", "phalanx", "cainite-ankh", "werewolf", "mage", "fae", "wraith",
  "secret-door", "door", "stairs", "trapdoor", "pit", "lever", "cell", "throne", "statue", "coffin", "bed", "fireplace",
  "cauldron", "barrel", "crate", "torch", "desk", "mirror",
] as const;
const POI_HELP =
  "Un POI (punto de interés) es un punto del mapa con nombre, ícono y nota. Puede ubicar una ficha de Mundo (doc_id): el jugador que interactúa pasa a conocerla. " +
  "Un jugador lo ve si está revelado (revealed), a la vista y dentro de reveal_meters; lo abre solo con su personaje al lado (1,5 m). " +
  "Con takeable, ese jugador puede pedir llevarse el objeto: si el narrador aprueba, la ficha pasa a su personaje y el POI sale del mapa. " +
  "En la nota (body, Markdown) se enlaza una ficha con [[doc:UUID|Título]].";
const poiProps = {
  name: z.string().trim().max(60).nullable().optional().describe("Nombre del POI; null lo quita"),
  icon: z.enum(POI_ICONS).optional().describe("Ícono (por defecto, pin)"),
  body: z.string().max(20000).optional().describe("La nota, en Markdown"),
  show_name: z.boolean().optional().describe("El nombre se ve debajo del POI en el mapa"),
  revealed: z.boolean().optional().describe("Los jugadores lo ven y pueden abrirlo"),
  reveal_meters: z.number().positive().max(10000).nullable().optional()
    .describe("Distancia máxima en metros a la que se ve; null: sin límite"),
  doc_id: z.string().uuid().nullable().optional()
    .describe("Ficha de Mundo que el POI ubica (de list_world, no una nota del Diario); null la desengancha"),
  takeable: z.boolean().optional()
    .describe("El jugador que está al lado puede pedir llevarse el objeto; el narrador aprueba cada pedido en la app. Solo con una ficha de tipo Objeto. Cambiar la ficha lo apaga"),
};

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/).describe("Color del anillo, #rrggbb");
const tokenProps = {
  size: z.number().min(0.25).max(20).optional().describe("Tamaño en casillas (1 es una persona)"),
  color: hexColor.optional(),
  hidden: z.boolean().optional().describe("Oculta: solo la ve el narrador"),
  rotation: z.number().min(0).max(359).optional().describe("Hacia dónde mira, en grados"),
  show_nameplate: z.boolean().optional().describe("Muestra el nombre debajo de la ficha"),
};
const ENEMY_COLOR = 0xb0413e;
const traitsInput = z.record(z.string().trim().min(1).max(40), z.number().int().min(0).max(10));

/** Los grupos de rasgos de un PNJ con `traits` encima: pisa el que ya existe (sin mirar mayúsculas) y suma el resto en «Otros». */
// deno-lint-ignore no-explicit-any
function withTraits(current: unknown, traits: Record<string, number> = {}): any[] {
  // deno-lint-ignore no-explicit-any
  const groups: any[] = Array.isArray(current) ? structuredClone(current) : [];
  for (const [trait, value] of Object.entries(traits)) {
    // deno-lint-ignore no-explicit-any
    const field = groups.flatMap((g) => g.fields || []).find((f: any) => f?.name?.toLowerCase() === trait.toLowerCase());
    if (field) { field.value = value; continue; }
    let others = groups.find((g) => g.name === "Otros");
    if (!others) groups.push(others = { name: "Otros", fields: [] });
    others.fields.push({ name: trait, value });
  }
  return groups;
}

const defined = (o: Dict): Dict => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/** Ancho y alto de una imagen leyendo solo su cabecera (PNG, JPEG o WebP). */
function imageSize(b: Uint8Array): { width: number; height: number } | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length > 24 && v.getUint32(0) === 0x89504e47) return { width: v.getUint32(16), height: v.getUint32(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return { width: v.getUint16(i + 7), height: v.getUint16(i + 5) };
      }
      if (m === 0xff || (m >= 0xd0 && m <= 0xd9) || m === 0x01) { i += m === 0xff ? 1 : 2; continue; }
      i += 2 + v.getUint16(i + 2);
    }
    return null;
  }
  if (b.length > 30 && v.getUint32(0) === 0x52494646 && v.getUint32(8) === 0x57454250) {
    const tag = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (tag === "VP8X") {
      return { width: 1 + (b[24] | b[25] << 8 | b[26] << 16), height: 1 + (b[27] | b[28] << 8 | b[29] << 16) };
    }
    if (tag === "VP8 ") return { width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff };
    if (tag === "VP8L") {
      const n = v.getUint32(21, true);
      return { width: 1 + (n & 0x3fff), height: 1 + ((n >> 14) & 0x3fff) };
    }
  }
  return null;
}

export function registerMapTools(server: McpServer, { supabase, userId }: ToolContext) {
  // La escena y mi rol en su crónica. Editar y ver el detalle es cosa del narrador.
  // deno-lint-ignore no-explicit-any
  const narratorScene = async (id: string, columns = "id, chronicle_id"): Promise<{ scene?: any; error?: ReturnType<typeof fail> }> => {
    const { data, error } = await supabase.from("map_scenes").select(columns).eq("id", id).maybeSingle();
    if (error) return { error: dbFail("leer la escena", error) };
    if (!data) return { error: fail(NOT_FOUND) };
    // deno-lint-ignore no-explicit-any
    const me = await getMyRole(supabase, userId, (data as any).chronicle_id);
    if (me.role !== "narrator") return { error: fail(me.role ? NARRATOR_ONLY_MSG : NOT_FOUND) };
    return { scene: data };
  };

  // ---------- Ver ----------

  server.registerTool(
    "list_map_scenes",
    {
      title: "Escenas del mapa",
      description:
        "Lista las escenas del mapa de encuentros de una crónica, con su estado (wip, ready, in_game, archived) y si ya tienen imagen de fondo. Un jugador solo ve las que están en juego.",
      inputSchema: z.object({ chronicle_id: chronicleId }),
      annotations: { readOnlyHint: true },
    },
    async ({ chronicle_id }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      const { data, error } = await supabase
        .from("map_scenes")
        .select("id, name, status, encounter_id, background_url, volume, updated_at")
        .eq("chronicle_id", chronicle_id)
        .order("updated_at", { ascending: false })
        .limit(200);
      if (error) return dbFail("leer las escenas", error);
      return ok((data || []).map((s) => ({
        id: s.id,
        nombre: s.name,
        estado: s.status,
        encuentro_id: s.encounter_id,
        tiene_fondo: !!s.background_url,
        sala_3d: !!s.volume,
        actualizada: s.updated_at,
      })));
    },
  );

  server.registerTool(
    "get_map_scene",
    {
      title: "Leer una escena del mapa",
      description:
        "Devuelve una escena con su grilla, su luz ambiente, sus muros y puertas, sus luces y sus fichas. Solo el narrador. " +
        UNITS_HELP + " Los radios de las luces (bright, dim) van en casillas; las alturas, en metros. Muros y luces traen sus etiquetas (tags).",
      inputSchema: z.object({ scene_id: sceneId }),
      annotations: { readOnlyHint: true },
    },
    async ({ scene_id }) => {
      const { scene: s, error } = await narratorScene(
        scene_id,
        "id, chronicle_id, name, status, encounter_id, background_url, grid_type, grid_size, grid_offset_x, grid_offset_y, grid_meters_per_cell, grid_opacity, lighting_enabled, ambient, ambient_color, weather, volume",
      );
      if (error) return error;
      const [walls, lights, tokens, pins] = await Promise.all([
        supabase.from("map_walls").select(
          "id, type, x1, y1, x2, y2, is_open, locked, secret, blocks, limited, passable, direction, elevation, wall_height, chain_id, tags",
        ).eq("scene_id", scene_id).order("chain_id").limit(5000),
        supabase.from("map_lights").select(
          "id, x, y, bright, dim, color, intensity, animation, kind, hidden, rotation, angle, inner_angle, elevation, darkness, tags",
        ).eq("scene_id", scene_id).limit(2000),
        supabase.from("map_tokens").select("id, name, x, y, size, hidden, resource, character_sheet_id").eq("scene_id", scene_id).limit(2000),
        supabase.from("map_pins").select("id", { count: "exact", head: true }).eq("scene_id", scene_id),
      ]);
      const failed = walls.error || lights.error || tokens.error || pins.error;
      if (failed) return dbFail("leer la escena", failed);
      // Solo lo que se aparta del valor por defecto, para que una escena grande entre en la respuesta.
      const lean = (row: Dict, defaults: Dict) =>
        Object.fromEntries(
          Object.entries(row).filter(([k, v]) => v !== null && v !== defaults[k] && !(Array.isArray(v) && !v.length)),
        );
      return ok({
        id: s.id,
        nombre: s.name,
        estado: s.status,
        encuentro_id: s.encounter_id,
        fondo: s.background_url ? "tiene (miralo con view_map_background)" : null,
        sala_3d: !!s.volume,
        grilla: {
          grid_type: s.grid_type,
          grid_size: s.grid_size,
          grid_offset_x: s.grid_offset_x,
          grid_offset_y: s.grid_offset_y,
          grid_meters_per_cell: s.grid_meters_per_cell,
          grid_opacity: s.grid_opacity,
        },
        luz: {
          lighting_enabled: s.lighting_enabled,
          ambient: s.ambient,
          ambient_color: s.ambient_color,
          weather: s.weather,
        },
        muros: (walls.data || []).map((w) =>
          lean(w, { type: "solid", is_open: false, locked: false, secret: false, limited: false, passable: false })
        ),
        luces: (lights.data || []).map((l) =>
          lean(l, { color: "#ffffff", intensity: 1, animation: "none", hidden: false, darkness: false })
        ),
        // deno-lint-ignore no-explicit-any
        fichas: (tokens.data || []).map((t: any) => ({
          id: t.id,
          nombre: t.name,
          x: t.x,
          y: t.y,
          tamano: t.size,
          oculta: t.hidden || undefined,
          decorado: t.resource?.kind === "decor" || undefined,
          personaje: t.character_sheet_id ? true : undefined,
          salud: t.resource?.kind === "archetype" ? `${t.resource.health ?? "?"}/${t.resource.maxHealth ?? "?"}` : undefined,
        })),
        puntos_de_interes: `${pins.count ?? 0} (listalos con list_map_pois)`,
      });
    },
  );

  server.registerTool(
    "view_map_background",
    {
      title: "Ver el fondo de una escena",
      description:
        "Devuelve la imagen de fondo de una escena para mirarla, con su tamaño real y el de la copia que se muestra. Solo el narrador. Usala antes de dibujar muros o poner luces. " +
        UNITS_HELP +
        " Si la copia viene reducida, multiplicá lo que midas en ella por el factor que indica la respuesta antes de escribir coordenadas.",
      inputSchema: z.object({ scene_id: sceneId }),
      annotations: { readOnlyHint: true },
    },
    async ({ scene_id }) => {
      const { scene, error } = await narratorScene(
        scene_id,
        "id, chronicle_id, name, background_url, grid_size, grid_offset_x, grid_offset_y, grid_meters_per_cell",
      );
      if (error) return error;
      if (!scene.background_url) {
        return fail("Esa escena todavía no tiene imagen de fondo. Subila desde la app (Mapa y grilla → Fondo).");
      }
      // Solo se lee del almacenamiento propio: de una dirección guardada se toma la ruta, no el servidor.
      let path: string;
      try {
        path = new URL(scene.background_url).pathname;
      } catch {
        return fail("La dirección del fondo no es válida.");
      }
      const start = path.indexOf("/storage/v1/object/public/");
      if (start < 0) {
        return fail("El fondo de esa escena no está en el almacenamiento de la app y no lo puedo abrir desde acá.");
      }
      const origin = Deno.env.get("SUPABASE_URL")?.replace(/\/$/, "");
      let bytes: Uint8Array;
      let mime: string;
      try {
        const res = await fetch(origin + path.slice(start));
        if (!res.ok) return fail("No pude descargar el fondo de la escena.");
        mime = (res.headers.get("content-type") || "").split(";")[0].trim();
        if (Number(res.headers.get("content-length") || 0) > MAX_BYTES) {
          return fail("El fondo pesa más de 12 MB y no lo puedo abrir desde acá.");
        }
        bytes = new Uint8Array(await res.arrayBuffer());
      } catch (e) {
        console.error("mcp: error al descargar el fondo:", (e as Error)?.message);
        return fail("No pude descargar el fondo de la escena.");
      }
      if (bytes.length > MAX_BYTES) return fail("El fondo pesa más de 12 MB y no lo puedo abrir desde acá.");
      const real = imageSize(bytes);
      if (!real || !["image/png", "image/jpeg", "image/webp"].includes(mime)) {
        return fail("El fondo no es PNG, JPEG ni WebP, y no lo puedo mostrar.");
      }

      let shown = real;
      if (bytes.length > PASS_BYTES || Math.max(real.width, real.height) > VIEW_SIDE * 2) {
        if (mime === "image/webp") {
          return fail("El fondo es un WebP grande y no lo puedo reducir para mostrarlo. Subilo como JPEG o PNG.");
        }
        try {
          const { decode, Image } = await import("https://deno.land/x/imagescript@1.3.0/mod.ts");
          const image = await decode(bytes);
          if (!(image instanceof Image)) throw new Error("no es una imagen fija");
          const scale = Math.min(1, VIEW_SIDE / Math.max(image.width, image.height));
          if (scale < 1) image.resize(Math.round(image.width * scale), Math.round(image.height * scale));
          shown = { width: image.width, height: image.height };
          bytes = await image.encodeJPEG(80);
          mime = "image/jpeg";
        } catch (e) {
          console.error("mcp: error al reducir el fondo:", (e as Error)?.message);
          return fail("El fondo es demasiado grande y no lo pude reducir para mostrarlo.");
        }
      }
      const factor = real.width / shown.width;
      return {
        content: [
          { type: "image" as const, data: encodeBase64(bytes), mimeType: mime },
          {
            type: "text" as const,
            text: JSON.stringify({
              escena: scene.name,
              tamano_real: real,
              tamano_mostrado: shown,
              factor: Number(factor.toFixed(4)),
              nota: factor > 1.001
                ? "La copia está reducida: coordenada real = coordenada en la imagen × factor."
                : "La copia está a tamaño real.",
              grid_size: scene.grid_size,
              grid_offset_x: scene.grid_offset_x,
              grid_offset_y: scene.grid_offset_y,
              grid_meters_per_cell: scene.grid_meters_per_cell,
            }),
          },
        ],
      };
    },
  );

  // ---------- Crear y configurar ----------

  server.registerTool(
    "create_map_encounter",
    {
      title: "Crear un encuentro con mapa",
      description:
        "Crea un encuentro nuevo en la crónica, con su escena de mapa vacía y en diseño (wip). Solo el narrador. La imagen de fondo se sube después desde la app.",
      inputSchema: z.object({
        chronicle_id: chronicleId,
        name: z.string().trim().min(1).max(120).describe("Nombre del encuentro"),
      }),
      annotations: WRITES,
    },
    async ({ chronicle_id, name }) => {
      const me = await getMyRole(supabase, userId, chronicle_id);
      if (!me.role) return fail(NOT_PARTICIPANT_MSG);
      if (me.role !== "narrator") return fail(NARRATOR_ONLY_MSG);
      const { data, error } = await supabase.rpc("create_map_encounter", {
        p_chronicle_id: chronicle_id,
        p_name: name,
      });
      if (error) return dbFail("crear el encuentro", error);
      return ok({ creado: true, encuentro_id: data?.id, scene_id: data?.scene_id, nombre: name });
    },
  );

  server.registerTool(
    "update_map_scene",
    {
      title: "Configurar una escena del mapa",
      description:
        "Cambia la grilla, la luz ambiente y el clima de una escena. Solo se tocan los campos que mandes. Solo el narrador.",
      inputSchema: z.object({
        scene_id: sceneId,
        grid_type: z.enum(["square", "hex-horizontal", "hex-vertical"]).optional(),
        grid_size: z.number().positive().max(10000).optional().describe("Píxeles de la imagen por casilla"),
        grid_offset_x: coord.optional().describe("Corrimiento de la grilla en píxeles"),
        grid_offset_y: coord.optional(),
        grid_meters_per_cell: z.number().positive().max(1000).optional().describe("Metros de juego por casilla"),
        grid_opacity: z.union([z.literal(0), z.literal(33), z.literal(67), z.literal(100)]).optional()
          .describe("Visibilidad de la grilla: 0, 33, 67 o 100"),
        lighting_enabled: z.boolean().optional().describe("Iluminación dinámica prendida"),
        ambient: z.number().min(0).max(1).optional().describe(
          "Luz ambiente de 0 a 1. Día 1, anochecer 0.5, noche 0.15, oscuridad total 0",
        ),
        ambient_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional().describe("Tinte de la luz ambiente"),
        weather: z.object({
          kind: z.enum(WEATHER).describe("none despeja; snow, rain, embers, sand, clouds, mist"),
          density: z.number().min(0).max(1).default(0.4),
          speed: z.number().min(0).max(1).default(0.3).describe("Velocidad del viento"),
          direction: z.number().min(0).max(359).default(135).describe("Dirección del viento en grados"),
        }).optional(),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ scene_id, weather, ...rest }) => {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
      const patch = defined(rest);
      if (weather) patch.weather = weather.kind === "none" ? null : weather;
      if (!Object.keys(patch).length) return fail("No mandaste ningún cambio.");
      const { data, error: failed } = await supabase.from("map_scenes").update(patch).eq("id", scene_id).select("id");
      if (failed) return dbFail("guardar la escena", failed);
      if (!data?.length) return fail(NOT_FOUND);
      return ok({ guardado: true, cambios: Object.keys(patch) });
    },
  );

  // ---------- Muros y puertas ----------

  server.registerTool(
    "add_map_walls",
    {
      title: "Agregar muros y puertas",
      description:
        "Dibuja muros o puertas en una escena. Cada trazo es una lista de puntos unidos en orden; con closed se cierra el contorno (una sala). Una puerta es un trazo aparte de dos puntos con type door: no la superpongas con un muro, dejá el hueco. Solo el narrador. " +
        UNITS_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        walls: z.array(z.object({
          points: z.array(z.tuple([coord, coord])).min(2).max(200).describe("Puntos [x, y] en orden"),
          closed: z.boolean().default(false).describe("Unir el último punto con el primero"),
          ...wallProps,
        })).min(1).max(200),
      }),
      annotations: WRITES,
    },
    async ({ scene_id, walls }) => {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
      const rows: Dict[] = [];
      const strokes: { chain_id: string; from: number; count: number }[] = [];
      for (const { points, closed, ...props } of walls) {
        const path = closed && points.length > 2 ? [...points, points[0]] : points;
        const chain_id = crypto.randomUUID();
        const from = rows.length;
        for (let i = 0; i + 1 < path.length; i++) {
          const [x1, y1] = path[i];
          const [x2, y2] = path[i + 1];
          if (x1 === x2 && y1 === y2) continue;
          rows.push({ scene_id, x1, y1, x2, y2, chain_id, ...defined(props) });
        }
        strokes.push({ chain_id, from, count: rows.length - from });
      }
      if (!rows.length) return fail("Ningún trazo tiene dos puntos distintos.");
      // defaultToNull: un campo que falta en un tramo pero está en otro toma su valor por defecto, no null.
      if (rows.length > MAX_SEGMENTS) return fail(`Son ${rows.length} tramos; el máximo por llamada es ${MAX_SEGMENTS}.`);
      const { data, error: failed } = await supabase.from("map_walls").insert(rows, { defaultToNull: false }).select("id");
      if (failed) return dbFail("guardar los muros", failed);
      const ids = (data || []).map((r) => r.id);
      return ok({
        creados: ids.length,
        trazos: strokes.map((s) => ({ chain_id: s.chain_id, ids: ids.slice(s.from, s.from + s.count) })),
      });
    },
  );

  server.registerTool(
    "update_map_walls",
    {
      title: "Cambiar muros y puertas",
      description:
        "Cambia tramos existentes de una escena (posición, tipo, abierta o trabada, qué frena, altura). Solo se tocan los campos que mandes; null borra el dato. Solo el narrador.",
      inputSchema: z.object({
        scene_id: sceneId,
        walls: z.array(z.object({
          id: z.string().uuid().describe("ID del tramo (de get_map_scene)"),
          x1: coord.optional(),
          y1: coord.optional(),
          x2: coord.optional(),
          y2: coord.optional(),
          ...wallProps,
        })).min(1).max(200),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    ({ scene_id, walls }) => updateRows("map_walls", "los muros", scene_id, walls),
  );

  server.registerTool(
    "delete_map_walls",
    {
      title: "Borrar muros y puertas",
      description:
        "Borra tramos de una escena por su ID. No se puede deshacer desde acá. Solo el narrador.",
      inputSchema: z.object({
        scene_id: sceneId,
        ids: z.array(z.string().uuid()).min(1).max(1000).describe("IDs de los tramos (de get_map_scene o de add_map_walls)"),
      }),
      annotations: DELETES,
    },
    ({ scene_id, ids }) => deleteRows("map_walls", "los muros", scene_id, ids),
  );

  // ---------- Luces ----------

  server.registerTool(
    "add_map_lights",
    {
      title: "Agregar luces",
      description:
        "Pone luces en una escena. bright es el radio que ilumina del todo y dim el radio total (igual o mayor), los dos en casillas. Las luces solo se notan con la iluminación dinámica prendida (update_map_scene). Solo el narrador. " +
        UNITS_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        lights: z.array(
          z.object({
            x: coord,
            y: coord,
            bright: z.number().min(0).max(1000).describe("Radio de luz plena, en casillas"),
            dim: z.number().min(0).max(1000).describe("Radio total, en casillas"),
            ...lightProps,
          }).refine((l) => l.dim >= l.bright, { message: "dim tiene que ser igual o mayor que bright" }),
        ).min(1).max(200),
      }),
      annotations: WRITES,
    },
    async ({ scene_id, lights }) => {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
      const rows = lights.map((l) => ({ scene_id, ...defined(l) }));
      const { data, error: failed } = await supabase.from("map_lights").insert(rows, { defaultToNull: false }).select("id");
      if (failed) return dbFail("guardar las luces", failed);
      return ok({ creadas: data?.length ?? 0, ids: (data || []).map((r) => r.id) });
    },
  );

  server.registerTool(
    "update_map_lights",
    {
      title: "Cambiar luces",
      description:
        "Cambia luces existentes de una escena (posición, radios, color, apagada, haz, altura). Solo se tocan los campos que mandes; null borra el dato. Solo el narrador.",
      inputSchema: z.object({
        scene_id: sceneId,
        lights: z.array(z.object({
          id: z.string().uuid().describe("ID de la luz (de get_map_scene)"),
          x: coord.optional(),
          y: coord.optional(),
          bright: z.number().min(0).max(1000).optional(),
          dim: z.number().min(0).max(1000).optional(),
          ...lightProps,
        })).min(1).max(200),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    ({ scene_id, lights }) => updateRows("map_lights", "las luces", scene_id, lights),
  );

  server.registerTool(
    "delete_map_lights",
    {
      title: "Borrar luces",
      description: "Borra luces de una escena por su ID. No se puede deshacer desde acá. Solo el narrador.",
      inputSchema: z.object({
        scene_id: sceneId,
        ids: z.array(z.string().uuid()).min(1).max(1000).describe("IDs de las luces (de get_map_scene o de add_map_lights)"),
      }),
      annotations: DELETES,
    },
    ({ scene_id, ids }) => deleteRows("map_lights", "las luces", scene_id, ids),
  );

  // ---------- Puntos de interés ----------

  // La ficha tiene que ser de la crónica de la escena, no ser una nota y poder leerla quien la engancha.
  const unknownDocs = async (chronicle: string, ids: (string | null | undefined)[]) => {
    const wanted = [...new Set(ids.filter((id): id is string => !!id))];
    if (!wanted.length) return { missing: [] as string[], objects: new Set<string>() };
    const { data, error } = await supabase.from("world_documents").select("id, kind")
      .eq("chronicle_id", chronicle).neq("kind", "note").eq("is_archived", false).in("id", wanted);
    if (error) return { error: dbFail("leer las fichas de Mundo", error) };
    const found = new Set((data || []).map((d) => d.id));
    return {
      missing: wanted.filter((id) => !found.has(id)),
      objects: new Set((data || []).filter((d) => d.kind === "object").map((d) => d.id)),
    };
  };

  // Lo que la app guarda en `data` de un POI, a partir de lo que llega y de lo que ya tenía.
  const poiData = (before: Dict, p: Dict): Dict => {
    const data: Dict = { ...before };
    const put = (key: string, value: unknown) => {
      if (value === undefined) return;
      if (value === null || value === false || value === "") delete data[key];
      else data[key] = value;
    };
    put("name", p.name);
    put("showName", p.show_name);
    put("revealMeters", p.reveal_meters);
    put("docId", p.doc_id);
    // Llevar es de la ficha enganchada: sin ficha, o con otra, se apaga salvo que se pida de nuevo.
    if (p.doc_id !== undefined && p.takeable === undefined) delete data.takeable;
    put("takeable", p.takeable);
    if (!data.docId) delete data.takeable;
    if (p.icon !== undefined) {
      data.icon = p.icon;
      delete data.label;
    }
    data.icon ??= "pin";
    return data;
  };

  server.registerTool(
    "list_map_pois",
    {
      title: "Puntos de interés de una escena",
      description:
        "Lista los POI de una escena con su posición, nombre, ícono, nota, si están revelados y la ficha de Mundo que ubican. Solo el narrador. " +
        POI_HELP + " " + UNITS_HELP,
      inputSchema: z.object({ scene_id: sceneId }),
      annotations: { readOnlyHint: true },
    },
    async ({ scene_id }) => {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
      const { data, error: failed } = await supabase.from("map_pins")
        .select("id, x, y, shown_to_players, data, body").eq("scene_id", scene_id).order("created_at").limit(2000);
      if (failed) return dbFail("leer los POI", failed);
      // deno-lint-ignore no-explicit-any
      const rows = (data || []) as any[];
      const docIds = [...new Set(rows.map((r) => r.data?.docId).filter(Boolean))];
      const titles = new Map<string, string>();
      if (docIds.length) {
        const docs = await supabase.from("world_documents").select("id, title").in("id", docIds);
        if (docs.error) return dbFail("leer las fichas de Mundo", docs.error);
        for (const d of docs.data || []) titles.set(d.id, d.title);
      }
      return ok(rows.map((r) => defined({
        id: r.id,
        x: r.x,
        y: r.y,
        name: r.data?.name,
        icon: r.data?.icon ?? "pin",
        show_name: r.data?.showName === true || undefined,
        revealed: r.shown_to_players,
        reveal_meters: r.shown_to_players ? r.data?.revealMeters ?? null : undefined,
        doc_id: r.data?.docId,
        doc_title: r.data?.docId ? titles.get(r.data.docId) ?? null : undefined,
        takeable: (r.data?.takeable === true && !!r.data?.docId) || undefined,
        body: r.body || undefined,
      })));
    },
  );

  server.registerTool(
    "add_map_pois",
    {
      title: "Agregar puntos de interés",
      description:
        "Pone POI en una escena. Nacen ocultos para los jugadores salvo que mandes revealed. Solo el narrador. " +
        POI_HELP + " " + UNITS_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        pois: z.array(z.object({ x: coord, y: coord, ...poiProps })).min(1).max(200),
      }),
      annotations: WRITES,
    },
    async ({ scene_id, pois }) => {
      const { scene, error } = await narratorScene(scene_id);
      if (error) return error;
      const docs = await unknownDocs(scene.chronicle_id, pois.map((p) => p.doc_id));
      if (docs.error) return docs.error;
      if (docs.missing.length) return fail("Estas fichas no existen en la crónica o no las podés abrir: " + docs.missing.join(", "));
      if (pois.some((p) => p.takeable && !(p.doc_id && docs.objects.has(p.doc_id)))) return fail("Solo se puede llevar un POI con una ficha de tipo Objeto (takeable).");
      const { data, error: failed } = await supabase.from("map_pins").insert(pois.map((p) => ({
        scene_id,
        x: p.x,
        y: p.y,
        shown_to_players: p.revealed === true,
        body: p.body ?? "",
        data: poiData({}, p),
      }))).select("id");
      if (failed) return dbFail("agregar los POI", failed);
      return ok({ creados: data?.length ?? 0, ids: (data || []).map((r) => r.id) });
    },
  );

  server.registerTool(
    "update_map_pois",
    {
      title: "Cambiar puntos de interés",
      description:
        "Cambia POI existentes de una escena (posición, nombre, ícono, nota, si se revelan, distancia, ficha de Mundo, si se puede llevar). Solo se tocan los campos que mandes. Solo el narrador. " +
        POI_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        pois: z.array(z.object({
          id: z.string().uuid().describe("ID del POI (de list_map_pois)"),
          x: coord.optional(),
          y: coord.optional(),
          ...poiProps,
        })).min(1).max(200),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ scene_id, pois }) => {
      const { scene, error } = await narratorScene(scene_id);
      if (error) return error;
      const docs = await unknownDocs(scene.chronicle_id, pois.map((p) => p.doc_id));
      if (docs.error) return docs.error;
      if (docs.missing.length) return fail("Estas fichas no existen en la crónica o no las podés abrir: " + docs.missing.join(", "));
      const current = await supabase.from("map_pins").select("id, data").eq("scene_id", scene_id).in("id", pois.map((p) => p.id));
      if (current.error) return dbFail("leer los POI", current.error);
      // deno-lint-ignore no-explicit-any
      const before = new Map((current.data || []).map((r: any) => [r.id, r.data || {}]));
      const taking = pois.filter((p) => p.takeable && before.has(p.id))
        .map((p) => p.doc_id !== undefined ? p.doc_id : before.get(p.id).docId as string | undefined);
      const kinds = await unknownDocs(scene.chronicle_id, taking);
      if (kinds.error) return kinds.error;
      if (taking.some((id) => !id || !kinds.objects.has(id))) return fail("Solo se puede llevar un POI con una ficha de tipo Objeto (takeable).");
      const results = await Promise.all(pois.map(({ id, ...p }) => {
        if (!before.has(id)) return Promise.resolve({ id, found: false, empty: false, error: null });
        if (!Object.keys(defined(p)).length) return Promise.resolve({ id, found: true, empty: true, error: null });
        const patch = defined({
          x: p.x,
          y: p.y,
          body: p.body,
          shown_to_players: p.revealed,
          data: poiData(before.get(id), p),
        });
        return supabase.from("map_pins").update(patch).eq("scene_id", scene_id).eq("id", id)
          .then(({ error }) => ({ id, found: true, empty: false, error }));
      }));
      const failed = results.find((r) => r.error);
      if (failed?.error) console.error("mcp: error al cambiar los POI:", failed.error.message);
      return ok({
        cambiados: results.filter((r) => r.found && !r.empty && !r.error).length,
        sin_cambios: results.filter((r) => r.empty).map((r) => r.id),
        no_encontrados: results.filter((r) => !r.found).map((r) => r.id),
        con_error: results.filter((r) => r.error).map((r) => r.id),
      });
    },
  );

  server.registerTool(
    "delete_map_pois",
    {
      title: "Borrar puntos de interés",
      description:
        "Borra POI de una escena por su ID, con su nota. No se puede deshacer desde acá. La ficha de Mundo enganchada no se toca. Solo el narrador.",
      inputSchema: z.object({
        scene_id: sceneId,
        ids: z.array(z.string().uuid()).min(1).max(1000).describe("IDs de los POI (de list_map_pois o de add_map_pois)"),
      }),
      annotations: DELETES,
    },
    ({ scene_id, ids }) => deleteRows("map_pins", "los POI", scene_id, ids),
  );

  // ---------- Etiquetas ----------

  server.registerTool(
    "list_map_tags",
    {
      title: "Etiquetas de una escena",
      description:
        "Lista las etiquetas en uso en una escena y cuántos muros, puertas, ventanas y luces tiene cada una. Solo el narrador. " +
        TAGS_HELP,
      inputSchema: z.object({ scene_id: sceneId }),
      annotations: { readOnlyHint: true },
    },
    async ({ scene_id }) => {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
      const [walls, lights] = await Promise.all([
        supabase.from("map_walls").select("type, blocks, tags").eq("scene_id", scene_id).neq("tags", "{}").limit(5000),
        supabase.from("map_lights").select("hidden, tags").eq("scene_id", scene_id).neq("tags", "{}").limit(2000),
      ]);
      const failed = walls.error || lights.error;
      if (failed) return dbFail("leer las etiquetas", failed);
      const out: Record<string, Record<string, number>> = {};
      const count = (tags: string[], what: string) => {
        for (const t of tags) (out[t] ??= {})[what] = (out[t][what] ?? 0) + 1;
      };
      for (const w of walls.data || []) {
        count(w.tags, w.type === "door" ? "puertas" : w.blocks === "movement" ? "ventanas" : "muros");
      }
      for (const l of lights.data || []) {
        count(l.tags, "luces");
        if (l.hidden) count(l.tags, "luces_apagadas");
      }
      return ok(Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b))));
    },
  );

  server.registerTool(
    "tag_map_items",
    {
      title: "Poner o quitar etiquetas",
      description:
        "Suma o quita etiquetas a muros, puertas, ventanas y luces de una escena sin tocar las demás que ya tengan. Solo el narrador. " +
        TAGS_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        wall_ids: z.array(z.string().uuid()).max(500).default([]).describe("IDs de muros, puertas o ventanas"),
        light_ids: z.array(z.string().uuid()).max(500).default([]).describe("IDs de luces"),
        add: tagList.default([]).describe("Etiquetas a sumar"),
        remove: tagList.default([]).describe("Etiquetas a quitar"),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ scene_id, wall_ids, light_ids, add, remove }) => {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
      if (!wall_ids.length && !light_ids.length) return fail("Indicá al menos un muro o una luz.");
      if (!add.length && !remove.length) return fail("Indicá qué etiquetas sumar o quitar.");
      let changed = 0;
      let missing = 0;
      const rejected: string[] = [];
      for (const [table, ids] of [["map_walls", wall_ids], ["map_lights", light_ids]] as const) {
        if (!ids.length) continue;
        const { data, error: failed } = await supabase.from(table).select("id, tags").eq("scene_id", scene_id).in("id", ids);
        if (failed) return dbFail("leer las piezas", failed);
        missing += ids.length - (data?.length ?? 0);
        const results = await Promise.all((data || []).map((row) => {
          const next = [...new Set([...row.tags.filter((t: string) => !remove.includes(t)), ...add])];
          if (next.length > 16) {
            rejected.push(row.id);
            return null;
          }
          if (next.length === row.tags.length && next.every((t) => row.tags.includes(t))) return null;
          return supabase.from(table).update({ tags: next }).eq("scene_id", scene_id).eq("id", row.id).select("id");
        }));
        for (const r of results) {
          if (r?.error) return dbFail("guardar las etiquetas", r.error);
          if (r?.data?.length) changed++;
        }
      }
      return ok({ cambiados: changed, no_encontrados: missing, con_mas_de_16_etiquetas: rejected });
    },
  );

  const tagFilter = {
    tags: tagList.default([]).describe("Solo las piezas que tengan todas estas etiquetas. Vacío: todas las de la escena"),
    except_tags: tagList.default([]).describe("Menos las que tengan alguna de estas"),
  };

  server.registerTool(
    "update_map_walls_by_tag",
    {
      title: "Cambiar muros y puertas por etiqueta",
      description:
        "Aplica el mismo cambio a todos los muros, puertas o ventanas de una escena que tengan ciertas etiquetas: por ejemplo trabar todas las puertas «garage». Solo el narrador. " +
        TAGS_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        ...tagFilter,
        only_type: z.enum(["solid", "door"]).optional().describe("Limitar a muros (solid) o a puertas (door)"),
        changes: z.object(wallProps).describe("Qué cambiar; null borra el dato"),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    ({ scene_id, tags, except_tags, only_type, changes }) =>
      updateByTag("map_walls", "los muros", scene_id, tags, except_tags, changes, only_type),
  );

  server.registerTool(
    "update_map_lights_by_tag",
    {
      title: "Cambiar luces por etiqueta",
      description:
        "Aplica el mismo cambio a todas las luces de una escena que tengan ciertas etiquetas, o a todas menos algunas: por ejemplo apagar todas (hidden true) salvo las «emergencia». Solo el narrador. " +
        TAGS_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        ...tagFilter,
        changes: z.object({
          bright: z.number().min(0).max(1000).optional(),
          dim: z.number().min(0).max(1000).optional(),
          ...lightProps,
        }).describe("Qué cambiar; null borra el dato"),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    ({ scene_id, tags, except_tags, changes }) =>
      updateByTag("map_lights", "las luces", scene_id, tags, except_tags, changes),
  );

  // ---------- Compartido por muros y luces ----------

  async function updateByTag(
    table: "map_walls" | "map_lights",
    what: string,
    scene_id: string,
    tags: string[],
    except: string[],
    changes: Dict,
    onlyType?: string,
  ) {
    const { error } = await narratorScene(scene_id);
    if (error) return error;
    const patch = defined(changes);
    if (!Object.keys(patch).length) return fail("No mandaste ningún cambio.");
    let query = supabase.from(table).update(patch).eq("scene_id", scene_id);
    if (tags.length) query = query.contains("tags", tags);
    if (except.length) query = query.not("tags", "ov", tagArray(except));
    if (onlyType) query = query.eq("type", onlyType);
    const { data, error: failed } = await query.select("id");
    if (failed) return dbFail(`cambiar ${what}`, failed);
    return ok({ cambiados: data?.length ?? 0, ids: (data || []).map((r) => r.id) });
  }

  // ---------- Fichas ----------

  server.registerTool(
    "list_map_archetypes",
    {
      title: "Listar arquetipos de PNJ",
      description:
        "Lista los arquetipos de PNJ que el narrador puede poner en un mapa (los propios y los del sistema), con su salud y sus etiquetas. El ID sirve para add_map_tokens.",
      inputSchema: z.object({
        search: z.string().trim().max(60).optional().describe("Parte del nombre"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ search }) => {
      let query = supabase.from("templates").select("id, name, data, is_system").eq("type", "npc").order("name").limit(500);
      if (search) query = query.ilike("name", `%${search.replace(/[%_\\]/g, "\\$&")}%`);
      const { data, error } = await query;
      if (error) return dbFail("leer los arquetipos", error);
      // deno-lint-ignore no-explicit-any
      return ok((data || []).map((t: any) => defined({
        id: t.id,
        nombre: t.name,
        salud: Number(t.data?.maxHealth) || 7,
        etiquetas: Array.isArray(t.data?.tags) && t.data.tags.length ? t.data.tags : undefined,
        del_sistema: t.is_system || undefined,
      })));
    },
  );

  server.registerTool(
    "add_map_tokens",
    {
      title: "Agregar fichas de PNJ",
      description:
        "Pone fichas de PNJ en una escena; entran solas como participantes de su encuentro. Con archetype_id la ficha copia los rasgos y la salud de ese arquetipo (list_map_archetypes); sin él, se arma con los rasgos que mandes en traits. Si el nombre ya existe en la escena se le agrega un número. x e y son el centro de la ficha. Solo el narrador. " +
        UNITS_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        tokens: z.array(z.object({
          x: coord,
          y: coord,
          name: z.string().trim().min(1).max(80).optional().describe("Nombre; si falta, el del arquetipo"),
          archetype_id: z.string().uuid().optional().describe("ID del arquetipo (de list_map_archetypes)"),
          max_health: z.number().int().min(1).max(50).optional().describe("Niveles de salud; por defecto los del arquetipo o 7"),
          traits: traitsInput.optional()
            .describe('Rasgos por nombre, del 0 al 10: {"Fuerza":4,"Destreza":3,"Pelea":3,"Potencia":2}. Pisan los del arquetipo'),
          ...tokenProps,
        }).refine((t) => t.name || t.archetype_id, { message: "Hace falta name o archetype_id" })).min(1).max(50),
      }),
      annotations: WRITES,
    },
    async ({ scene_id, tokens }) => {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
      const ids = [...new Set(tokens.map((t) => t.archetype_id).filter(Boolean))] as string[];
      // deno-lint-ignore no-explicit-any
      const archetypes = new Map<string, any>();
      if (ids.length) {
        const found = await supabase.from("templates").select("id, name, data").eq("type", "npc").in("id", ids);
        if (found.error) return dbFail("leer los arquetipos", found.error);
        for (const row of found.data || []) archetypes.set(row.id, row);
        const missing = ids.filter((id) => !archetypes.has(id));
        if (missing.length) return fail("No encontré estos arquetipos: " + missing.join(", "));
      }
      const present = await supabase.from("map_tokens").select("name").eq("scene_id", scene_id).limit(5000);
      if (present.error) return dbFail("leer las fichas", present.error);
      const names = new Set((present.data || []).map((t) => t.name));
      const rows = tokens.map((t) => {
        const archetype = t.archetype_id ? archetypes.get(t.archetype_id) : null;
        const base = t.name || archetype.name;
        // Como la app: los arquetipos van numerados; un nombre propio solo si se repite.
        let name = base;
        if (names.has(name) || (!t.name && archetype)) {
          let n = 1;
          while (names.has(base + " " + n)) n++;
          name = base + " " + n;
        }
        names.add(name);
        const groups = withTraits(archetype?.data?.groups, t.traits);
        const maxHealth = t.max_health ?? (Number(archetype?.data?.maxHealth) || 7);
        return defined({
          scene_id,
          name,
          x: t.x,
          y: t.y,
          size: t.size,
          color: t.color ? parseInt(t.color.slice(1), 16) : ENEMY_COLOR,
          hidden: t.hidden,
          rotation: t.rotation,
          show_nameplate: t.show_nameplate,
          resource: { kind: "archetype", maxHealth, health: maxHealth, groups },
        });
      });
      const { data, error: failed } = await supabase.from("map_tokens").insert(rows, { defaultToNull: false }).select("id, name");
      if (failed) return dbFail("guardar las fichas", failed);
      return ok({ creadas: data?.length ?? 0, fichas: (data || []).map((r) => ({ id: r.id, nombre: r.name })) });
    },
  );

  server.registerTool(
    "update_map_tokens",
    {
      title: "Mover y cambiar fichas",
      description:
        "Mueve fichas de una escena o les cambia el nombre, el tamaño, el color, hacia dónde miran o si están ocultas. A una ficha de PNJ (las de add_map_tokens o de un arquetipo) también le cambia la salud máxima, las heridas y los rasgos. Solo se tocan los campos que mandes. El movimiento es directo: no gasta el movimiento del turno ni frena en los muros. Solo el narrador. " +
        UNITS_HELP,
      inputSchema: z.object({
        scene_id: sceneId,
        tokens: z.array(z.object({
          id: z.string().uuid().describe("ID de la ficha (de get_map_scene o de add_map_tokens)"),
          x: coord.optional(),
          y: coord.optional(),
          name: z.string().trim().min(1).max(80).optional(),
          max_health: z.number().int().min(1).max(50).optional().describe("Solo PNJ: niveles de salud"),
          wounds: z.object({
            bashing: z.number().int().min(0).max(50).default(0),
            lethal: z.number().int().min(0).max(50).default(0),
            aggravated: z.number().int().min(0).max(50).default(0),
          }).optional().describe("Solo PNJ: las heridas que tiene, por tipo. Reemplaza las que tenía; todo en 0 la cura"),
          traits: traitsInput.optional()
            .describe('Solo PNJ: rasgos por nombre, del 0 al 10. Pisa los que ya tiene y suma los nuevos: {"Fuerza":5,"Celeridad":2}'),
          ...tokenProps,
        })).min(1).max(100),
      }),
      annotations: { ...WRITES, idempotentHint: true },
    },
    async ({ scene_id, tokens }) => {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
      // La salud y los rasgos viven en `resource`: se lee, se cambia lo pedido y se guarda entero.
      const sheets = tokens.filter((t) => t.max_health !== undefined || t.wounds || t.traits).map((t) => t.id);
      // deno-lint-ignore no-explicit-any
      const resources = new Map<string, any>();
      if (sheets.length) {
        const found = await supabase.from("map_tokens").select("id, resource").eq("scene_id", scene_id).in("id", sheets);
        if (found.error) return dbFail("leer las fichas", found.error);
        for (const row of found.data || []) resources.set(row.id, row.resource);
      }
      const rejected: { id: string; motivo: string }[] = [];
      const items: (Dict & { id: string })[] = [];
      for (const { color, max_health, wounds, traits, ...t } of tokens) {
        const item: Dict & { id: string } = { ...t, color: color ? parseInt(color.slice(1), 16) : undefined };
        if (max_health !== undefined || wounds || traits) {
          const resource = resources.get(t.id);
          if (resource?.kind !== "archetype") {
            rejected.push({
              id: t.id,
              motivo: resources.has(t.id)
                ? "No es una ficha de PNJ: la salud y los rasgos de un personaje están en su hoja."
                : "No encontré esa ficha en la escena.",
            });
            continue;
          }
          const before = Number(resource.maxHealth) || 7;
          const max = max_health ?? before;
          // Sin lista de heridas, lo que le falta de salud es daño contundente (como lo lee la app).
          const hurt = wounds ? [wounds.bashing, wounds.lethal, wounds.aggravated]
            : Array.isArray(resource.wounds) ? resource.wounds.map(Number)
            : [Math.max(0, before - Number(resource.health ?? before)), 0, 0];
          const total = hurt[0] + hurt[1] + hurt[2];
          if (total > max) {
            rejected.push({ id: t.id, motivo: `Tiene ${total} heridas y la salud sería ${max}: mandá también wounds.` });
            continue;
          }
          item.resource = {
            ...resource, maxHealth: max, health: max - total, wounds: hurt,
            groups: traits ? withTraits(resource.groups, traits) : resource.groups,
          };
        }
        items.push(item);
      }
      const result = await updateRows("map_tokens", "las fichas", scene_id, items, true);
      if (!rejected.length) return result;
      const report = JSON.parse(result.content[0].text);
      return ok({ ...report, rechazados: rejected });
    },
  );

  async function updateRows(table: "map_walls" | "map_lights" | "map_tokens", what: string, scene_id: string, items: (Dict & { id: string })[], checked = false) {
    if (!checked) {
      const { error } = await narratorScene(scene_id);
      if (error) return error;
    }
    const results = await Promise.all(items.map(({ id, ...fields }) => {
      const patch = defined(fields);
      if (!Object.keys(patch).length) return Promise.resolve({ id, data: null, error: null, empty: true });
      return supabase.from(table).update(patch).eq("scene_id", scene_id).eq("id", id).select("id")
        .then(({ data, error }) => ({ id, data, error, empty: false }));
    }));
    const failed = results.find((r) => r.error);
    if (failed?.error) console.error(`mcp: error al cambiar ${what}:`, failed.error.message);
    return ok({
      cambiados: results.filter((r) => r.data?.length).length,
      sin_cambios: results.filter((r) => r.empty).map((r) => r.id),
      no_encontrados: results.filter((r) => !r.empty && !r.error && !r.data?.length).map((r) => r.id),
      con_error: results.filter((r) => r.error).map((r) => r.id),
    });
  }

  async function deleteRows(table: "map_walls" | "map_lights" | "map_pins", what: string, scene_id: string, ids: string[]) {
    const { error } = await narratorScene(scene_id);
    if (error) return error;
    const { data, error: failed } = await supabase.from(table).delete().eq("scene_id", scene_id).in("id", ids).select("id");
    if (failed) return dbFail(`borrar ${what}`, failed);
    return ok({ borrados: data?.length ?? 0, pedidos: ids.length });
  }
}
