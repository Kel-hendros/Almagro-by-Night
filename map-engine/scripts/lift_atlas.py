#!/usr/bin/env python3
"""Copia de Atlas VTT los archivos que usa el motor de mapa.

Uso:  python3 scripts/lift_atlas.py /ruta/al/checkout/de/atlas-vtt

Lee las entradas de scripts/atlas-entries.txt (rutas relativas a src/app de Atlas),
sigue sus imports relativos (también los de solo tipos) y copia el cierre completo a
src/atlas/ conservando las rutas. Volver a correrlo contra un checkout más nuevo trae
las actualizaciones de Atlas. Los archivos de src/atlas/ no se editan a mano.

Reemplazos: un archivo de atlas-shims/ va a src/atlas/ en lugar del de Atlas que tiene esa
misma ruta. Son nuestros (se editan en atlas-shims/) y existen para los pocos archivos de
Atlas que arrastran toda su aplicación, como su estado: el código de Atlas que los importa
encuentra ahí lo nuestro. Los recortes de archivos compartidos están en MAP_EDITS.

Paquetes: un archivo de atlas-modules/ (obsidian.ts) ocupa el lugar del paquete de ese nombre
(vite.config.ts y tsconfig.json lo apuntan ahí). Tiene solo lo que el código traído nombra de
ese paquete; lo que falte no compila. Sin ese archivo, llegar a importar "obsidian" es un error.

Estilos: las entradas de scripts/atlas-style-entries.txt (rutas relativas a la raíz de Atlas) y
todo lo que nombran con @use, @forward o @import. Los de src/app van a src/atlas/ con su ruta,
como el código; los de la carpeta styles/ de Atlas van a styles/, al lado de src/, así las rutas
relativas entre unos y otros siguen valiendo. styles/ tampoco se edita a mano.
"""
import filecmp
import os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.normpath(os.path.join(HERE, '..', 'src', 'atlas'))
SHIMS = os.path.normpath(os.path.join(HERE, '..', 'atlas-shims'))
MODULES = os.path.normpath(os.path.join(HERE, '..', 'atlas-modules'))
IMPORT = re.compile(r"""(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]""")
STYLES = os.path.normpath(os.path.join(HERE, '..', 'styles'))
STYLE_USE = re.compile(r"""@(?:use|forward|import)\s+['"]([^'"]+)['"]""")
DYNAMIC = re.compile(r"""import\(\s*['"]([^'"]+)['"]\s*\)""")


# Adaptaciones puntuales a los archivos compartidos de Atlas.
# Se comprueba cada cambio: si cambia el original, revisar antes de regenerar.
PIN_TEXT = [(rf"^  'pin\.encounters\.{key}': [^\n]*\n", '') for key in ('rolled', 'empty', 'failed')]
MAP_EDITS = {
    # La regla 3D usa el mismo gesto y los mismos atajos. El visor entrega
    # el punto del piso por separado de los píxeles del puntero.
    'pixi/measure/MeasureRenderer.ts': [
        (r'private readonly input: MeasureInput;', 'readonly input: MeasureInput;'),
    ],
    'pixi/measure/MeasureInput.ts': [
        (r'  private readonly onPointerDown =', """  private surface: EventTarget | null = null;

  projected(e: FederatedPointerEvent, floor: Point): void {
    if (!this.enabled) return;
    if (e.type === 'pointerdown') this.surface = e.nativeEvent.target;
    if (e.type === 'pointerdown') this.onPointerDown(e, floor);
    else if (e.type === 'pointermove') this.onPointerMove(e, floor);
    else if (e.type === 'pointerup') this.onPointerUp(e, floor);
  }

  private readonly onPointerDown ="""),
        *[(rf'(onPointer{name} = \(e: FederatedPointerEvent)\)', r'\1, floor?: Point)') for name in ('Down', 'Move', 'Up')],
        # Pixi escucha también pointerupoutside en window antes que el canvas 3D.
        *[(rf'(onPointer{name} = .*?floor\?: Point\): void => \{{)', r'\1\n    if (!floor && this.surface && e.nativeEvent.target === this.surface) return;') for name in ('Move', 'Up')],
        *[(rf'(onPointer{name} = [\s\S]*?)this.viewport.toWorld\(e.global\)', r'\1(floor ?? this.viewport.toWorld(e.global))') for name in ('Down', 'Move', 'Up')],
        (r'event.target !== this.canvas &&', 'event.target !== this.canvas && event.target !== this.surface &&'),
        (r'private release\(\): void \{', 'private release(): void {\n    this.surface = null;'),
    ],
    # El plano de Atlas puede estar inclinado por la cámara ortográfica.
    'pixi/lighting/LightInteraction.ts': [
        (r'event.clientY - rect.top', '(event.clientY - rect.top) * viewport.screenHeight / rect.height'),
    ],
    'pixi/measure/MeasureHandleInteraction.ts': [
        (r'event.clientY - rect.top', '(event.clientY - rect.top) * viewport.screenHeight / rect.height'),
    ],
    # El catálogo de POI y sellos se mantiene en el motor. Registrar también los
    # lugares retirados para que las escenas guardadas conserven sus siluetas.
    'types/pinIconPaths.ts': [
        (r'^import \{ WIDGET_ICON_PATHS \}', "import { POI_PATHS } from '../../engine/poiIcons';\nimport { WIDGET_ICON_PATHS }"),
        (r'^export const PIN_ICON_PATHS = \{', 'export const PIN_ICON_PATHS = {\n  ...POI_PATHS,'),
    ],
    'types/pinIcons.ts': [
        (r'^import \{ PIN_ICON_PATHS,', "import { poiPlaces } from '../../engine/poiIcons';\nimport { PIN_ICON_PATHS,"),
        (r'^export const PIN_PLACE_GROUPS:', 'const ATLAS_PLACE_GROUPS:'),
        (r'^export const PIN_PALETTE:', 'export const PIN_PLACE_GROUPS = poiPlaces(ATLAS_PLACE_GROUPS, TONES);\n\nexport const PIN_PALETTE:'),
        (r"^  \{ kind: 'icon', icon: icon\('secret', [^\n]+$", r"\g<0>\n  { kind: 'icon', icon: icon('clue', 'Pista', TONES.sea) },"),
        (r"t\('pin\.group\.marks'\)", "'Íconos'"),
        (r'^    \.\.\.PIN_PLACE_GROUPS\.flatMap', '    ...ATLAS_PLACE_GROUPS.flatMap((group) => group.places),\n    ...PIN_PLACE_GROUPS.flatMap'),
    ],
    # Una regla momentánea no deja una chincheta ni conserva nada con Mayús.
    'pixi/measure/LiveMeasuring.ts': [
        (r'if \(measureToolInUse\(this.deps.store.getState\(\)\).keep !== shift',
         'if (this.deps.store.getState().heldRulerFrom === undefined && measureToolInUse(this.deps.store.getState()).keep !== shift'),
        (r'    this\.deps\.layer\.placePin\(\);\n    this\.deps\.parts\.pinned\(true\);',
         '    if (this.deps.store.getState().heldRulerFrom === undefined) {\n      this.deps.layer.placePin();\n      this.deps.parts.pinned(true);\n    }'),
    ],
    # Las auras siguen el centro real del token y se ajustan en forma radial,
    # incluso cuando los tokens se mueven con ajuste a la grilla.
    'pixi/measure/AuraPlaces.ts': [
        (r'snapToGrid: look\.map\.cells', 'snapToGrid: false'),
        (r'dragSetting\(measure: KeptMeasure, \{ grid, map, settings \}', 'dragSetting(measure: KeptMeasure, { grid, settings }'),
        (r'snapToGrid: map\.cells', 'snapToGrid: false'),
    ],
    # El relleno y la selección de tokens usan el mismo círculo recortado por los muros.
    'measure/auraArea.ts': [
        (r'return \{ hidden: measure\.hidden, origin: \{ tokenIds: \[measure\.follows\]', 'return { auraId: measure.id, hidden: measure.hidden, origin: { tokenIds: [measure.follows]'),
        (r'shapeOnMap\(placed\.shaped, map, stopsAtWalls\)', 'shapeOnMap(placed.shaped, { ...map, cells: false }, stopsAtWalls)'),
    ],
    # Conservar el círculo y mostrar el radio solo al Narrador que edita esa aura.
    'vision/measureOrigin.ts': [
        (r'export interface MeasureAudience \{', 'export interface MeasureAudience {\n  readonly auraId?: string;'),
    ],
    'pixi/measurePartsVisibility.ts': [
        (r'export interface MeasurePlayersView \{', 'export interface MeasurePlayersView {\n  selectedAura(): string | null;'),
        (r'    return \[\{ layer: parts\.shape, visible \}, \{ layer: parts\.label, visible \},',
         '    const showLabel = !audience.auraId || (viewer.seen === null && !viewer.picture && this.view()?.selectedAura() === audience.auraId);\n'
         '    return [{ layer: parts.shape, visible }, { layer: parts.label, visible: visible && showLabel },'),
    ],
    # Con el catálogo reducido puede no haber ni una sola variante táctil o móvil.
    'i18n/index.ts': [
        (rf"^type {variant}Key = Extract<[^\n]+\nexport type {key}Key = [^\n]+",
         "export type " + key + "Key = { [K in MessageKey]: `${K}." + suffix + "` extends MessageKey ? K : never }[MessageKey];")
        for variant, key, suffix in [('Touch', 'Pointer', 'touch'), ('Mobile', 'Platform', 'mobile')]
    ],
    'lighting/lightSelection.ts': [(r'\n+\Z', '\n')],
    'keyboard/textEntry.ts': [(r'event\.targetNode\?\.ownerDocument', '(event.target as Node | null)?.ownerDocument')],
    # MapImage.window reduce el recorte exacto, sin la pirámide de mosaicos de Atlas.
    'pixi/lighting/roomBucket.ts': [
        (r'^  // The window is a cut[^\n]+\n  const factor = [^\n]+\n  const origin = [^\n]+',
         '  const factor = rect.width / image.width;\n  const origin = rect;'),
    ],
    # La propiedad de paso no afecta los cálculos de visión o luz.
    'types/wallTypes.ts': [
        (r"^  blocks\?: WallBlocks .*;$", r"\g<0>\n  passable?: boolean | undefined;\n  elevation?: number | undefined;\n  wallHeight?: number | undefined;"),
    ],
    'lighting/segments.ts': [
        (r"'blocks' \| 'limited' \| 'floor'", r"'blocks' | 'passable' | 'elevation' | 'wallHeight' | 'limited' | 'floor'"),
        (r"^    \.\.\.\(wall\.blocks !== undefined .*,$", r"\g<0>\n    ...(wall.passable && { passable: true }),\n    ...(wall.elevation !== undefined && { elevation: wall.elevation }),\n    ...(wall.wallHeight !== undefined && { wallHeight: wall.wallHeight }),"),
        (r'else if \(wall.direction\) oneWay.push\(wall\);', "else if (wall.direction || (channel === 'light' && (wall.elevation !== undefined || wall.wallHeight !== undefined))) oneWay.push(wall);"),
    ],
    # Los muros de altura variable comparten el campo GPU por fuente de los unidireccionales.
    'pixi/lighting/lightEdits.ts': [
        (r"'hidden' \| 'activeBelowAmbient' \| 'rotation'", "'hidden' | 'activeBelowAmbient' | 'rotation' | 'elevation'"),
    ],
    'types/lightingTypes.ts': [
        (r"^export interface LightSource extends OnLevels \{", r"\g<0>\n  elevation?: number;"),
    ],
    'pixi/lighting/engine/types.ts': [
        (r"^export interface EngineLight \{", r"\g<0>\n  elevation?: number;"),
    ],
    'lighting/wallChanges.ts': [
        (r'a.type === b.type &&', 'a.elevation === b.elevation && a.wallHeight === b.wallHeight && a.type === b.type &&'),
    ],
    'pixi/lighting/engine/SceneMaps.ts': [
        (r'return x.key === y.key &&', 'return x.elevation === y.elevation && x.key === y.key &&'),
    ],
    'pixi/lighting/engine/TileCache.ts': [
        (r'\A', "import { section } from '../../../../engine/heights';\n"),
        (r'return a.x === b.x &&', 'return a.elevation === b.elevation && a.x === b.x &&'),
        (r'if \(entry.tile && touches\(entry.tile.rect, changed\)\)', 'if (entry.tile && (entry.light.elevation !== light.elevation || touches(entry.tile.rect, changed)))'),
        (r'const build = this.begin\(light, blocking, walls, near\);', '''const slice = section(walls, light.elevation ?? 0);
      const build = slice === walls ? this.begin(light, blocking, walls, near)
        : this.begin(light, splitBlocking(slice, 'light'), slice, lightSegmentsNear(slice));'''),
    ],
    'vision/lightReaches.ts': [
        (r'\A', "import { section } from '../../engine/heights';\n"),
        (r'    for \(const light of lights\) \{', r'    const allWalls = walls;\n    for (const light of lights) {\n      const walls = section(allWalls, light.elevation ?? 0);'),
    ],
    'lighting/wallCarving.ts': [
        (r"&& !wall\.blocks && !wall\.limited;", r"&& !wall.blocks && !wall.limited && !wall.passable && wall.wallHeight === undefined && wall.elevation === undefined;"),
    ],
    'online/movement/movementWalls.ts': [
        (r"every wall but\n \* an open door", "every wall but\n * a passable wall or an open door"),
        (r"    const stopping = sealedWalls\(walls, texel\)",
         "    const solid = walls.some((wall) => wall.passable) ? walls.filter((wall) => !wall.passable) : walls;\n    const stopping = sealedWalls(solid, texel)"),
    ],
    # Una ventana se coloca como una puerta, pero se guarda como muro que solo frena el movimiento.
    'pixi/lighting/wallEdits.ts': [
        (r"^  const shared = keptByParts\(wall\);$", r"\g<0>\n  const { passable: _passable, ...frame } = shared;"),
        (r"doorType: 'door' \| 'secret-door'", r"\g<0> | 'window'"),
        (r"^    (\{ type: doorType, .* )\.\.\.shared \},$",
         "    doorType === 'window'\n      ? { type: 'solid', p1: from, p2: to, ...frame, blocks: 'movement' }\n      : " + r"\1...frame },"),
    ],
    'pixi/vision/DoorPlacement.ts': [
        (r"^type DoorType = 'door' \| 'secret-door'", r"\g<0> | 'window'"),
        (r"piece\.type === placing\.doorType", r"placing.doorType === 'window' ? piece.blocks === 'movement' && !piece.passable : \g<0>"),
    ],
    'pixi/vision/WallPreview.ts': [
        (r"^    // Door segment preview line$", r'''    if (doorType === 'window') {
      drawDashedLine(g, from.x, from.y, to.x, to.y, color, 4, 3, 5);
      return;
    }

\g<0>'''),
    ],
    # Al quitar una puerta contigua no extender el vidrio sobre el resto del muro.
    'pixi/lighting/wallJoints.ts': [
        (r"other\.type !== 'solid' \|\| !collinear", r"other.type !== 'solid' || other.blocks === 'movement' || !collinear"),
    ],
    'pixi/lighting/lightingMenus.ts': [
        (r"^import type \{ WallChannel \} from .*;\n", ""),
        (r"^  // What the selected walls block[\s\S]*?^  // A hedge", "  entries.push(context.blockingMenu(selected), context.heightMenu(selected));\n  // A hedge"),
        (r"^  if \(segment\?\.type === 'solid'\) \{$", r'''  if (segment?.type === 'solid') {
    const isWindow = () => {
      const current = levelObjects(store.getState()).walls[segment.id];
      return current?.blocks === 'movement' && !current.passable;
    };
    entries.push({ type: 'item', visible: isWindow, label: t('wall.removeWindow'), icon: 'brick-wall', onClick: () => {
      walls.selectSegment(segment.id);
      walls.updateSelected({ blocks: undefined });
    } });
    const canPlace = () => !isWindow();'''),
        (r"label: t\('wall\.placeDoor'\)", r"visible: canPlace, \g<0>"),
        (r"label: t\('wall\.placeSecretDoor'\)", r"visible: canPlace, \g<0>"),
        (r"^      \{ type: 'item', visible: canPlace, label: t\('wall\.placeSecretDoor'\).*$",
         r"\g<0>" + "\n      { type: 'item', visible: canPlace, label: t('wall.placeWindow'), icon: 'panels-top-left', onClick: () => context.doors.start(segment.id, 'window', at) },"),
        # Al insertar un punto después de usar las casillas, partir el muro actualizado.
        (r"onClick: \(\) => walls.apply\(\{ remove: \[hitSegment.id\], add: halves \}\)", """onClick: () => {
    const current = levelObjects(store.getState()).walls[hitSegment.id];
    const pieces = current?.type === 'solid' && splitWall(current, { x: worldX, y: worldY });
    if (pieces) walls.apply({ remove: [hitSegment.id], add: pieces });
  }"""),
        (r'^  lightAt: .*;$', r'\g<0>\n  duplicateLight(lightId: string): void;\n  blockingMenu(ids: string[]): ContextMenuEntry;\n  heightMenu(ids: string[]): ContextMenuEntry;'),
        (r'^  const entries = lightMenuEntries\(context.store, lightId\);$',
         r"\g<0>" + "\n  if (entries.length) entries.splice(-1, 0, { type: 'item', label: t('common.duplicate'), icon: 'files', onClick: () => context.duplicateLight(lightId) });"),
    ],
    'types.ts': [(r"^  \| 'dice'\n", '')],
    'types/widgetIcons.ts': [(rf"^  '{icon}':\n    '[^'\n]+',\n", '') for icon in ('d6', 'd20')],
    'pixi/pinFace.ts': [
        (r"^import \{ isEncounterFolderLink \} from '[^']+';\n", ''),
        (r', createRollMark', ''),
        (r'a folder of encounters, a pin shown', 'a pin shown'),
        (r'^    if \(isEncounterFolderLink\(pin.notePath\)\) full.addChild\(createRollMark\(badgeRadius, colors\)\);\n    else if', '    if'),
    ],
    'pixi/pinBadgeMarks.ts': [
        (r'\n/\*\*\n \* The sign that a click on the pin rolls an encounter:[\s\S]*?^export function createRollMark\b[\s\S]*?^\}\n', ''),
    ],
    'styles/_tokens.scss': [
        (r"^// The dice numerals' face:[^\n]*\n\$font-dice-display: [^\n]*\n", ''),
        (r'^// Rolls shown inside a surface[^\n]*\n//[^\n]*\n\$z-atlas-dice-rolls: [^\n]*\n(?://[^\n]*\n)+\$z-atlas-dice-rolls-front: [^\n]*\n', ''),
        (r'\$font-dice-scifi', '$font-scifi'),
    ],
    'packages/components/toolbar/tool-options-bar.scss': [(r'\$font-dice-scifi', '$font-scifi')],
    'styles/_main-rules.scss': [
        (r'\.atlas-dice-tray \*, ', ''),
        (r" the dice tray's Roll and Clear,", ''),
        (r"the toolbar's menus and\n  // the dice tray open", "the toolbar's menus\n  // open"),
    ],
}
for language in ('en', 'es'):
    place, remove = ('Colocar ventana', 'Quitar ventana') if language == 'es' else ('Place window', 'Remove window')
    passage, sight, light = ('Paso', 'Visión', 'Luz') if language == 'es' else ('Movement', 'Sight', 'Light')
    MAP_EDITS[f'i18n/locales/{language}/wall.ts'] = [
        (r"^  'wall\.blocksBoth': .*\n  'wall\.blocksSight': .*\n  'wall\.blocksLight': .*$",
         f"  'wall.blocksMovement': '{passage}',\n  'wall.blocksSight': '{sight}',\n  'wall.blocksLight': '{light}',"),
        (r"^  'wall\.placeSecretDoor': .*$", r"\g<0>" + f"\n  'wall.placeWindow': '{place}',\n  'wall.removeWindow': '{remove}',"),
    ]
    MAP_EDITS[f'i18n/locales/{language}/pin.ts'] = PIN_TEXT.copy()
    MAP_EDITS[f'i18n/locales/{language}/pinMenu.ts'] = [(r"^  'pinMenu\.rollEncounter': [^\n]*\n", '')]


# En la mesa, los NotePin de Atlas son puntos de interés (POI).
MAP_EDITS['i18n/locales/es/pin.ts'] += [
    (r"^  'pin\.icon\.pin': .*$", "  'pin.icon.pin': 'Punto de interés',"),
    (r"^  'pin\.crossCollection': .*$", "  'pin.crossCollection': 'Este POI enlaza a una escena de otra colección. Elegí una escena de esta colección.',"),
    (r"^  'pin\.needsGmView': .*$", "  'pin.needsGmView': 'Cambiá a la vista del Narrador ({key}) para colocar POI',"),
    (r"^  'pin\.iconGroup': .*$", "  'pin.iconGroup': 'Ícono del POI',"),
]
MAP_EDITS['i18n/locales/es/pinMenu.ts'] += [
    (r"^  'pinMenu\.edit': .*$", "  'pinMenu.edit': 'Editar POI',"),
    (r"^  'pinMenu\.renameTitle': .*$", "  'pinMenu.renameTitle': 'Nombre del POI',"),
]


def map_source(relative, source):
    # En el VTT de la crónica usamos «grilla» en todos los mensajes en español.
    if relative.startswith('i18n/locales/es/'):
        source = source.replace('cuadrícula', 'grilla').replace('Cuadrícula', 'Grilla')
    for pattern, replacement in MAP_EDITS.get(relative, []):
        source, count = re.subn(pattern, replacement, source, flags=re.M)
        if count != 1:
            raise SystemExit(f'Revisar el recorte de {relative}: {count} coincidencias de {pattern!r}, se esperaba una.')
    return source


def check_map_dependency(relative):
    # Restringir los módulos de tiradas, sin afectar al modo mesa (tableMode) ni a los sellos.
    if re.search(r'(^|/)(?:dice|[^/]*Dice)(?:[A-Z0-9./-]|$)', relative):
        feature = 'los dados'
    elif (re.search(r'(^|/)(?:loot|[^/]*Loot|random[Tt]ables?|random-tables?|[^/]*RandomTables?)(?:[A-Z0-9./-]|$)', relative)
          or re.fullmatch(r'i18n/locales/[^/]+/tables\.ts', relative)):
        feature = 'las tablas aleatorias y el botín'
    else:
        return
    raise SystemExit(f'{relative} trae {feature} de Atlas. Revisar sus imports o agregar un reemplazo en atlas-shims/.')


def resolve(base, spec):
    if not spec.startswith('.'):
        return None
    # Sufijos de Vite ('./worker?worker&inline'): el archivo es lo que va antes del '?'.
    spec = spec.split('?', 1)[0]
    path = os.path.normpath(os.path.join(os.path.dirname(base), spec))
    for candidate in (path, path + '.ts', path + '.tsx', path + '.d.ts', os.path.join(path, 'index.ts'), os.path.join(path, 'index.tsx')):
        if os.path.isfile(candidate):
            return candidate
    raise SystemExit(f'No se resuelve {spec!r} desde {base}')


def resolve_style(base, spec):
    folder, name = os.path.split(os.path.normpath(os.path.join(os.path.dirname(base), spec)))
    for candidate in (name, name + '.scss', '_' + name + '.scss', name + '.css', os.path.join(name, '_index.scss')):
        if os.path.isfile(os.path.join(folder, candidate)):
            return os.path.join(folder, candidate)
    raise SystemExit(f'No se resuelve el estilo {spec!r} desde {base}')


def style_closure(entries):
    """Las hojas de estilo de las entradas y todas las que nombran (menos los módulos propios de Sass)."""
    seen, queue = set(), list(entries)
    while queue:
        path = queue.pop()
        if path in seen:
            continue
        if not os.path.isfile(path):
            raise SystemExit(f'Atlas no tiene el estilo {path}')
        seen.add(path)
        for spec in STYLE_USE.findall(open(path, encoding='utf-8').read()):
            if not spec.startswith('sass:'):
                queue.append(resolve_style(path, spec))
    return seen


def scss_statements(text):
    """Parte un bloque de SCSS en sus sentencias de primer nivel, cada una con los comentarios que la preceden."""
    out, start, depth, i, n = [], 0, 0, 0, len(text)
    while i < n:
        two = text[i:i + 2]
        if two == '//':
            i = text.find('\n', i)
            i = n if i < 0 else i
        elif two == '/*':
            i = text.find('*/', i) + 2
        elif text[i] in '\'"':
            i = text.find(text[i], i + 1) + 1
        elif two == '#{':
            # Una interpolación: sus llaves no abren ni cierran una regla.
            i = text.find('}', i) + 1
        elif text[i] == '{':
            depth += 1
            i += 1
        elif text[i] == '}':
            depth -= 1
            i += 1
            if depth == 0:
                out.append(text[start:i])
                start = i
        elif text[i] == ';' and depth == 0:
            i += 1
            out.append(text[start:i])
            start = i
        else:
            i += 1
    return out


SCSS_COMMENT = re.compile(r'/\*.*?\*/|//[^\n]*', re.S)
MAIN_SCOPE = re.compile(r'^\.atlas-vtt-plugin \{\n(.*?)^\}', re.M | re.S)


def main_rules(main, names):
    """De `styles/main.scss` de Atlas, las reglas de `.atlas-vtt-plugin` que nombran algo de `names`, sin tocarlas."""
    kept = []
    for scope in MAIN_SCOPE.findall(open(main, encoding='utf-8').read()):
        for statement in scss_statements(scope):
            code = SCSS_COMMENT.sub('', statement).strip()
            head = re.split(r'(?<!#)\{', code, maxsplit=1)[0] if not code.startswith('@media') else code
            # Las variables que las reglas usan van siempre; de lo demás, lo que nombra algo de la lista.
            if re.match(r'\$[\w-]+\s*:', code) or ('{' in code and not code.startswith('&') and any(name in head for name in names)):
                kept.append(statement.strip('\n'))
    return kept


def shims():
    """Los reemplazos: ruta relativa (la del archivo de Atlas que reemplazan) -> nuestro archivo."""
    found = {}
    for folder, _, names in os.walk(SHIMS):
        for name in names:
            if name.endswith(('.ts', '.tsx')):
                path = os.path.join(folder, name)
                found[os.path.relpath(path, SHIMS)] = path
    return found


def closure(entries, app, replaced):
    seen, external, queue = set(), set(), list(entries)
    while queue:
        path = queue.pop()
        if path in seen:
            continue
        seen.add(path)
        # De un reemplazo se siguen sus imports, no los del archivo de Atlas.
        relative = os.path.relpath(path, app)
        check_map_dependency(relative)
        if not path.endswith(('.ts', '.tsx')):
            continue
        source = map_source(relative, open(replaced.get(relative, path), encoding='utf-8').read())
        for spec in IMPORT.findall(source) + DYNAMIC.findall(source):
            # Los adaptadores BABN ya viven en src/engine, fuera del checkout de Atlas.
            local = os.path.normpath(os.path.join(os.path.dirname(relative), spec))
            if local in ('../engine/poiIcons', '../engine/heights'):
                continue
            target = resolve(path, spec)
            if target is None:
                external.add(spec)
            else:
                queue.append(target)
    return seen, external


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    atlas = os.path.abspath(sys.argv[1])
    app = os.path.join(atlas, 'src', 'app')
    entries = [line.strip() for line in open(os.path.join(HERE, 'atlas-entries.txt')) if line.strip() and not line.startswith('#')]
    replaced = shims()
    for relative in replaced:
        if not os.path.isfile(os.path.join(app, relative)):
            raise SystemExit(f'atlas-shims/{relative} no reemplaza nada: Atlas no tiene ese archivo.')
    files, external = closure([os.path.join(app, entry) for entry in entries], app, replaced)
    used = sorted(relative for relative in replaced if os.path.join(app, relative) in files)
    ours = sorted(spec for spec in external if os.path.isfile(os.path.join(MODULES, spec + '.ts')))
    if 'obsidian' in external and 'obsidian' not in ours:
        raise SystemExit('Una de las entradas llega a importar "obsidian": no se puede levantar tal cual.')
    # La carpeta se pone al día en el lugar, sin borrarla entera: el repo vive en iCloud, y borrar y
    # volver a crear cientos de archivos iguales le hace dejar copias "nombre 2.ts" al sincronizar.
    wanted = {os.path.join(DEST, os.path.relpath(path, app)): replaced.get(os.path.relpath(path, app), path) for path in files}
    style_entries = [line.strip() for line in open(os.path.join(HERE, 'atlas-style-entries.txt')) if line.strip() and not line.startswith('#')]
    styles = style_closure([os.path.join(atlas, entry) for entry in style_entries])
    shared = os.path.join(atlas, 'styles')
    wanted_shared = {}
    for path in styles:
        check_map_dependency(os.path.relpath(path, atlas))
        if os.path.commonpath([path, app]) == app:
            wanted[os.path.join(DEST, os.path.relpath(path, app))] = path
        elif os.path.commonpath([path, shared]) == shared:
            wanted_shared[os.path.join(STYLES, os.path.relpath(path, shared))] = path
        else:
            raise SystemExit(f'El estilo {path} no está en src/app ni en styles de Atlas.')
    wanted[os.path.join(DEST, 'LICENSE')] = os.path.join(atlas, 'LICENSE')
    wanted_shared[os.path.join(STYLES, 'LICENSE')] = os.path.join(atlas, 'LICENSE')
    # Validar los recortes antes de reemplazar o borrar archivos.
    wanted.update(wanted_shared)
    edited = {}
    for target, path in wanted.items():
        relative = ('styles/' + os.path.relpath(target, STYLES) if target in wanted_shared
                    else os.path.relpath(target, DEST))
        if relative in MAP_EDITS or relative.startswith('i18n/locales/es/'):
            edited[target] = map_source(relative, open(path, encoding='utf-8').read())
    rule_names = [line.strip() for line in open(os.path.join(HERE, 'atlas-main-rules.txt')) if line.strip() and not line.startswith('# ')]
    rules = main_rules(os.path.join(shared, 'main.scss'), rule_names)
    extract = ('// Reglas de `styles/main.scss` de Atlas VTT, extraídas por `scripts/lift_atlas.py`: las que nombran\n'
               '// algo de `scripts/atlas-main-rules.txt`. No se edita a mano. Como en Atlas, valen dentro de `.atlas-vtt-plugin`.\n'
               "@use './tokens' as *;\n@use './mixins' as *;\n\n" + '\n\n'.join(rules) + '\n')
    extract_path = os.path.join(STYLES, '_main-rules.scss')
    edited[extract_path] = map_source('styles/_main-rules.scss', extract)
    upstream = os.path.join(DEST, 'UPSTREAM.md')
    for folder, _, names in os.walk(DEST, topdown=False):
        for name in names:
            old = os.path.join(folder, name)
            if old not in wanted and old != upstream:
                os.remove(old)
        if folder != DEST and not os.listdir(folder):
            os.rmdir(folder)
    os.makedirs(STYLES, exist_ok=True)
    for name in os.listdir(STYLES):
        if os.path.join(STYLES, name) not in wanted_shared and name != '_main-rules.scss':
            os.remove(os.path.join(STYLES, name))
    for target, content in edited.items():
        os.makedirs(os.path.dirname(target), exist_ok=True)
        if not os.path.isfile(target) or open(target, encoding='utf-8').read() != content:
            open(target, 'w', encoding='utf-8').write(content)
    for target, path in sorted(wanted.items()):
        if target in edited:
            continue
        os.makedirs(os.path.dirname(target), exist_ok=True)
        if not (os.path.isfile(target) and filecmp.cmp(path, target, shallow=False)):
            shutil.copyfile(path, target)
    commit = subprocess.run(['git', '-C', atlas, 'log', '-1', '--format=%H %ad', '--date=short'], capture_output=True, text=True).stdout.strip()
    version = re.search(r'"version":\s*"([^"]+)"', open(os.path.join(atlas, 'package.json')).read()).group(1)
    with open(os.path.join(DEST, 'UPSTREAM.md'), 'w', encoding='utf-8') as out:
        out.write('# Código de Atlas VTT\n\n'
                  'Todo lo que hay en esta carpeta viene de [Atlas VTT](https://github.com/atlas-vtt/atlas-vtt), '
                  'de Fabian Urbanek y sus colaboradores, bajo la licencia GNU AGPL v3.0 (ver `LICENSE`).\n\n'
                  'Los archivos se traen desde `src/app/` de Atlas, con las mismas rutas. '
                  'No se editan a mano: los trae `scripts/lift_atlas.py`.\n\n'
                  f'- Versión de Atlas: {version}\n- Commit: {commit}\n- Archivos: {len(files)}\n'
                  f'- Paquetes externos que usan: {", ".join(sorted(external))}\n')
        out.write(f'\n## Estilos\n\n{len(styles)} hojas de estilo de Atlas: las de `src/app/` están acá con su ruta, '
                  'y las de la carpeta `styles/` de Atlas (sus medidas y sus mixins) en `map-engine/styles/`. '
                  'De `styles/main.scss`, la hoja de toda la aplicación de Atlas, solo las reglas que nombra '
                  f'`scripts/atlas-main-rules.txt` ({len(rules)}), extraídas a `styles/_main-rules.scss`. '
                  'Las compone `src/ui/atlas-ui.scss`, que es nuestro.\n')
        out.write('\n## Archivos compartidos\n\n'
                  'El mapa recibe el resultado de la ficha por las notificaciones de la app. '
                  'El importador excluye los dados, las tablas aleatorias y el generador de botín de Atlas. '
                  'También adapta los textos, el teclado, el cubo de salas, los bloqueos, las ventanas, las auras y el menú de las luces para la web (`MAP_EDITS`):\n\n'
                  + ''.join(f'- `{name}`\n' for name in sorted(MAP_EDITS)))
        if used:
            out.write('\n## Reemplazos\n\n'
                      'Estas adaptaciones ocupan el lugar del archivo de Atlas con esa ruta para evitar importar '
                      'toda su aplicación. Se editan en `atlas-shims/`, y el script los copia acá.\n\n'
                      + ''.join(f'- `{relative}`\n' for relative in used))
        if ours:
            out.write('\n## Paquetes reemplazados\n\n'
                      'El código de esta carpeta importa estos paquetes, que acá no existen: en su lugar se usa '
                      'nuestro archivo de `atlas-modules/`, que tiene solo lo que ese código nombra.\n\n'
                      + ''.join(f'- `{spec}`\n' for spec in ours))
    print(f'{len(files)} archivos copiados a {DEST} (Atlas {version}, {commit})')
    print(f'{len(styles)} hojas de estilo')
    print('Paquetes externos:', ', '.join(sorted(external)))


if __name__ == '__main__':
    main()
