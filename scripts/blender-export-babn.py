# Exporta la escena abierta en Blender a un escenario .babn (docs/escenarios-babn.md).
#
# Convención de la escena, vista desde arriba (X al este, Y al norte, en metros):
#   Fondo      un plano con la imagen de fondo como textura; sus bordes definen el encuadre.
#   Muros      mallas de aristas. Propiedades del objeto: elevation, wall_height (metros).
#   Puertas    una arista por objeto. wall_height = alto de la hoja. locked, secret, is_open.
#   Ventanas   una arista por objeto: frena el paso y deja ver.
#   Biombos    muros bajos: wall_height por debajo de los ojos frena el paso y deja ver.
#   Cortinas   frenan luz y visión, dejan pasar (passable).
#   Luces      empties, en subcolecciones. Propiedades: color [r,g,b], potencia (W) o radio (m), hidden.
# Todo objeto acepta "tags": etiquetas separadas por coma. Una colección desactivada no se exporta.
# Propiedades de la escena: name, grid_m (metros por casilla, 1.5), ambient, ambient_color.
#
# Uso, dentro de Blender:  exec(open(".../blender-export-babn.py").read()); exportar("/ruta/salida.babn")
import bpy, json, math, os, re, zipfile

LIGHT_Z = 1.5   # El mapa recorta cada luz contra los muros que están a su altura. A 1,5 m pasa sobre
                # biombos y antepechos y la frenan puertas y muros, que es lo que se espera en la mesa.

def _activas(nombre):
    """Objetos de una colección y sus hijas, salvo las desactivadas en la capa de vista."""
    def buscar(layer):
        if layer.collection.name == nombre: return layer
        for hijo in layer.children:
            r = buscar(hijo)
            if r: return r
    raiz = buscar(bpy.context.view_layer.layer_collection)
    salida = []
    def juntar(layer):
        if layer.exclude: return
        salida.extend(layer.collection.objects)
        for hijo in layer.children: juntar(hijo)
    if raiz: juntar(raiz)
    return salida

def _tags(ob, extra=()):
    crudas = [t.strip().lower() for t in str(ob.get("tags", "")).split(",")] + list(extra)
    return [t for i, t in enumerate(crudas) if t and re.match(r"^[\w][\w _-]{0,39}$", t) and t not in crudas[:i]][:16]

def exportar(salida, calidad_luz=0.9):
    escena = bpy.context.scene
    fondo = bpy.data.objects["Fondo"]
    esquinas = [fondo.matrix_world @ v.co for v in fondo.data.vertices]
    x0, x1 = min(p.x for p in esquinas), max(p.x for p in esquinas)
    y0, y1 = min(p.y for p in esquinas), max(p.y for p in esquinas)
    imagen = next(n.image for n in fondo.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE')
    ancho, alto = imagen.size
    k = ancho / (x1 - x0)                                  # píxeles por metro
    px = lambda p: (round((p.x - x0) * k, 1), round((y1 - p.y) * k, 1))
    grid_m = float(escena.get("grid_m", 1.5))

    def tramos(nombre):
        for ob in _activas(nombre):
            if ob.type != 'MESH': continue
            for e in ob.data.edges:
                a, b = (px(ob.matrix_world @ ob.data.vertices[i].co) for i in e.vertices)
                if a != b: yield ob, a, b

    def alturas(ob):
        d = {}
        if "elevation" in ob: d["elevation"] = round(float(ob["elevation"]), 2)
        if "wall_height" in ob: d["wall_height"] = round(float(ob["wall_height"]), 2)
        return d

    muros = []
    def muro(ob, a, b, **mas):
        fila = {"type": "solid", "x1": a[0], "y1": a[1], "x2": b[0], "y2": b[1], **alturas(ob), **mas}
        if _tags(ob): fila["tags"] = _tags(ob)
        muros.append(fila)
    for ob, a, b in tramos("Muros"): muro(ob, a, b)
    for ob, a, b in tramos("Biombos"): muro(ob, a, b)
    for ob, a, b in tramos("Cortinas"): muro(ob, a, b, passable=True)
    for ob, a, b in tramos("Ventanas"):
        fila = {"type": "solid", "blocks": "movement", "x1": a[0], "y1": a[1], "x2": b[0], "y2": b[1]}
        if _tags(ob): fila["tags"] = _tags(ob)
        muros.append(fila)
    for ob, a, b in tramos("Puertas"):
        llave = bool(ob.get("locked", False))
        muro(ob, a, b, type="door", locked=llave, secret=bool(ob.get("secret", False)), is_open=bool(ob.get("is_open", False)) and not llave)

    luces = []
    for i, ob in enumerate(o for o in _activas("Luces") if o.type in ('EMPTY', 'LIGHT')):
        metros = float(ob["radio"]) if "radio" in ob else max(1.5, min(15.0, calidad_luz * math.sqrt(float(ob.get("potencia", 40)))))
        color = list(ob.get("color", (1, 1, 1)))[:3]
        x, y = px(ob.matrix_world.translation)
        fila = {"id": "luz-%03d" % i, "x": x, "y": y, "dim": round(metros / grid_m, 2), "bright": round(metros * .4 / grid_m, 2),
                "color": "#%02x%02x%02x" % tuple(max(0, min(255, round(255 * c ** (1 / 2.2)))) for c in color),
                "elevation": LIGHT_Z, "hidden": bool(ob.get("hidden", False))}
        if _tags(ob): fila["tags"] = _tags(ob)
        luces.append(fila)

    nombre_imagen = "Fondo" + os.path.splitext(imagen.filepath)[1].lower()
    manifiesto = {
        "format": "babn.scenario/1", "name": str(escena.get("name", escena.name)),
        "image": nombre_imagen, "width": ancho, "height": alto,
        "grid": {"grid_size": round(k * grid_m, 4), "grid_meters_per_cell": grid_m, "grid_offset_x": 0, "grid_offset_y": 0},
        "lighting": {"enabled": True, "ambient": float(escena.get("ambient", .3)),
                     **({"ambientColor": escena["ambient_color"]} if escena.get("ambient_color") else {})},
        "map_walls": muros, "map_lights": luces,
    }
    with zipfile.ZipFile(salida, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("escena.json", json.dumps(manifiesto, ensure_ascii=False))
        z.write(bpy.path.abspath(imagen.filepath), nombre_imagen, zipfile.ZIP_STORED)
    return {"muros": len(muros), "luces": len(luces), "imagen": [ancho, alto], "px_por_metro": round(k, 3)}
