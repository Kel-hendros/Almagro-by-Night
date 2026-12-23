// Frontera del formato de intercambio. Al servidor solo llegan los campos de escenario.
function requireField(ok, field) {
  if (!ok) throw new Error("Revisá el archivo del escenario. Dato inválido: " + field + ".");
}
function num(value, min = -1e6, max = 1e6) {
  requireField(Number.isFinite(value) && value >= min && value <= max, "medida o coordenada");
  return value;
}
const positive = value => num(value, 0.00001, 100000);
const unit = value => num(value, 0, 1);
function text(value, max = 160) {
  requireField(typeof value === "string" && value.length <= max && !value.includes("\0"), "texto");
  return value;
}
function id(value) {
  requireField(typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}$/.test(value), "identificador");
  return value;
}
function choice(value, options) {
  requireField(options.includes(value), "tipo o estado");
  return value;
}
function bool(value = false) {
  return choice(value, [true, false]);
}
function color(value) {
  requireField(typeof value === "string" && /^#[a-f\d]{6}$/i.test(value), "color");
  return value;
}
// Etiquetas libres de muros y luces: en minúsculas, sin repetir, hasta 16 por pieza.
function tags(value) {
  return [...new Set(list(value, 16).map(t => {
    const tag = text(t, 40).trim().toLowerCase();
    requireField(/^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(tag), "etiqueta");
    return tag;
  }))];
}
function list(value = [], max = 1024) {
  requireField(Array.isArray(value) && value.length <= max, "cantidad de elementos");
  return value;
}
function pair(value, fn) {
  requireField(Array.isArray(value) && value.length === 2, "dimensiones");
  return value.map(v => fn(v));
}
function unique(rows) {
  const ids = new Set();
  for (const row of rows) {
    requireField(!ids.has(id(row.id)), "identificador repetido");
    ids.add(row.id);
  }
  return ids;
}
const optional = (value, fn) => value == null ? null : fn(value);
const point = p => ({ x: num(p.x), y: num(p.y) });
function fog(row) {
  const t = row.shape;
  const type = choice(t.type, ["rectangle","lasso","brush"]);
  const shape = type === "rectangle"
    ? { type, ...point(t), width: positive(t.width), height: positive(t.height) }
    : { type, points: list(t.points, 8192).map(point) };
  if (type === "brush") shape.brushRadius = positive(t.brushRadius);
  if (type !== "rectangle") requireField(shape.points.length >= (type === "brush" ? 1 : 3), "niebla");
  return { shape, erasing: bool(row.erasing) };
}

export function normalize(d) {
  choice(d.format, ["babn.scenario/1", "babn.blender/0.3"]);
  const grid = d.grid, lighting = d.lighting ?? {};
  const width = positive(d.width), height = positive(d.height);
  const settings = {};
  for (const field of ["tokenVision","exploredMemory","sightOnDrop"])
    if (field in lighting) settings[field] = bool(lighting[field]);
  for (const field of ["brightThreshold","litThreshold"])
    if (field in lighting) settings[field] = unit(lighting[field]);
  for (const field of ["exploredColor","unexploredColor","darkSightTint"])
    if (field in lighting) settings[field] = color(lighting[field]);
  if (lighting.darkSightLook) settings.darkSightLook = choice(lighting.darkSightLook, ["system","grey","color"]);
  const scene = {
    grid_type: choice(grid.grid_type ?? "square", ["square","hex-horizontal","hex-vertical"]),
    grid_size: positive(grid.grid_size), grid_meters_per_cell: positive(grid.grid_meters_per_cell),
    grid_offset_x: num(grid.grid_offset_x ?? 0), grid_offset_y: num(grid.grid_offset_y ?? 0),
    grid_opacity: choice(grid.grid_opacity ?? 33, [0,33,67,100]),
    lighting_enabled: bool(lighting.enabled ?? !!d.map_lights?.length),
    ambient: unit(lighting.ambient ?? .45), ambient_color: optional(lighting.ambientColor, color),
    lighting_settings: settings, weather: optional(d.weather, w => ({
      kind: choice(w.kind, ["snow","rain","embers","sand","clouds","mist"]),
      direction: num(w.direction ?? 135, 0, 360), speed: unit(w.speed ?? .3), density: unit(w.density ?? .5),
    })),
  };
  const walls = list(d.map_walls, 5000).map(w => {
    const type = choice(w.type, ["door","solid"]);
    requireField(w.x1 !== w.x2 || w.y1 !== w.y2, "muro sin largo");
    requireField(!(w.locked && w.is_open), "puerta abierta con llave");
    return {
      elevation: optional(w.elevation,num), wall_height: optional(w.wall_height,positive),
      type, x1:num(w.x1), y1:num(w.y1), x2:num(w.x2), y2:num(w.y2),
      is_open: bool(w.is_open), locked: bool(w.locked), secret: bool(w.secret),
      blocks: choice(w.blocks ?? null, [null,"movement","light","sight"]),
      direction: choice(w.direction ?? null, [null,"left","right"]),
      passable: bool(w.passable), limited: bool(w.limited),
      chain_id: optional(w.chain_id,id), floor: choice(w.floor ?? null,[null,"left","right"]),
      tags: tags(w.tags),
    };
  });
  const lights = list(d.map_lights, 256).map(l => ({
    elevation: optional(l.elevation,num),
    id:id(l.id), ...point(l), bright: num(l.bright,0), dim: num(l.dim,l.bright),
    intensity: num(l.intensity ?? 1,0), color: color(l.color ?? "#ffffff"),
    animation: choice(l.animation ?? "none", ["none","torch","candle","pulse","magic","smoulder"]),
    hidden: bool(l.hidden), darkness: bool(l.darkness), priority: optional(l.priority,num),
    kind: choice(l.kind ?? null,[null,"candle","torch","lantern","magical","darkness","custom"]),
    rotation: optional(l.rotation,num), angle: optional(l.angle,n=>num(n,.01,360)),
    inner_angle: optional(l.inner_angle,n=>num(n,0,360)), source_radius: optional(l.source_radius,n=>num(n,0)),
    active_below_ambient: optional(l.active_below_ambient,unit), preset: optional(l.preset,id),
    tags: tags(l.tags),
  }));
  unique(lights);
  const pins = list(d.map_pins).map(p => {
    const meta = p.data ?? {};
    const data = { icon:id(meta.icon ?? "clue"), name:text(meta.name ?? ""), showName:bool(meta.showName) };
    if (meta.revealMeters != null) data.revealMeters = positive(meta.revealMeters);
    if (meta.label != null) data.label = text(meta.label, 16);
    // Texto plano. Nunca resolver un enlace de la crónica de origen por coincidencia de título.
    const body = text(p.body ?? "", 50000).replace(/\[\[([^\]]+)\]\]/g, (_, target) => target.split("|").at(-1));
    return { id:id(p.id), ...point(p), shown_to_players:bool(p.shown_to_players), data, body };
  });
  const pinIds = unique(pins);
  for (const rule of list(d.discoveries)) {
    requireField(rule.kind === "pin" && pinIds.has(rule.target), "disparador sin POI");
    pins.find(p=>p.id===rule.target).mode = choice(rule.mode, ["notify","pause","none"]);
  }
  unique(list(d.props));
  const props = new Map(list(d.props).map(p => [id(p.id), p.blocks]));
  const assets = new Map();
  const instances = list(d.instances).map(i => {
    const key = id(i.assetId);
    const a = d.assets?.[key];
    requireField(a && a.assetId === key, "decorado ausente");
    const defaults = a.defaults ?? {};
    choice(defaults.kind ?? "prop", ["prop","decor","poi","light"]);
    if (!assets.has(key)) assets.set(key, {
      key, name: text(a.name).trim() || "Decorado", image: text(a.image, 300),
      size: pair(a.sizeMeters, positive), pivot: pair(a.pivot ?? [.5,.5],num),
      pixels: optional(a.pixels,v=>pair(v,positive)),
    });
    const asset = assets.get(key);
    const scale = pair(i.scale ?? [1,1],positive);
    const angle = num(i.rotation ?? 0);
    const t = angle * Math.PI / 180;
    const [w,h] = asset.size.map((n,index) => positive(n * scale[index] * scene.grid_size / scene.grid_meters_per_cell));
    const dx = (.5-asset.pivot[0])*w, dy = (.5-asset.pivot[1])*h;
    const blocks = props.get(i.id) ?? defaults;
    return {
      id:id(i.id), key, parent:optional(i.parent,id), z:num(i.z ?? 0), rotation:angle,
      x:num(num(i.x)+dx*Math.cos(t)-dy*Math.sin(t)), y:num(num(i.y)+dy*Math.cos(t)+dx*Math.sin(t)),
      width:w/scene.grid_size, aspect:w/h, locked:bool(i.locked), hidden:bool(i.hidden),
      movement:bool(blocks.move), sight:bool(blocks.sight), light:bool(blocks.light),
    };
  }).sort((a,b)=>a.z-b.z);
  unique(instances);
  const tree = new Map(instances.map(i=>[i.id,i.parent]));
  for (const i of instances) {
    const seen = new Set([i.id]);
    for (let p=i.parent; p; p=tree.get(p)) {
      requireField(tree.has(p) && !seen.has(p) && seen.size < 16, "vínculo entre piezas");
      seen.add(p);
    }
  }
  requireField(assets.size <= 256, "más de 256 piezas distintas");
  return { name:text(d.name ?? ""), image:text(d.image,300), width,height, assets,
    plan:{scene,walls,lights,pins,instances,fog:list(d.map_fog).map(fog)} };
}
