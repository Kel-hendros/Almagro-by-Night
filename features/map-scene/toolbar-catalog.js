// La barra de herramientas del mapa: qué botones tiene, en qué orden y con qué sub botones.
//
// Es la organización de la barra de Atlas VTT (toolbar/toolbarCatalog.ts y
// packages/components/toolbar/*ToolChoices.ts), con sus nombres en español
// (i18n/locales/es). Acá no hay comportamiento: cada botón dice si su función ya está
// conectada al motor (`ready`) y la pantalla (index.js) decide qué hace.
//
// Un menú es una lista de secciones, cada una con sus filas (`rows`) y, si Atlas le da una clase
// propia, su nombre (`look`). Una barra es una lista de grupos. Un grupo es una elección entre varias (`pick` nombra qué
// se elige, `choices` las opciones), una fila de acciones sueltas (`actions`) o un deslizador
// (`slider` nombra el valor, entre `min` y `max`).
(function initMapSceneToolbarCatalog(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});

  // Lo que tiene todo dibujo, primero en la barra de cada modo; después, lo propio del modo.
  const DRAW_TOOLS = {
    color: { icon: "palette", label: "Color" },
    size: { icon: "circle", label: "Tamaño" },
    players: { icon: "eye", label: "Los jugadores lo ven" },
    layer: { icon: "layers", label: "Bajo los tokens", tip: "Dibujado en el suelo: bajo la cuadrícula y los tokens" },
    seeThrough: { icon: "waves", label: "Translúcido" },
    dash: { icon: "minus", label: "Línea" },
    ends: { icon: "navigation", label: "Extremos" },
    curved: { icon: "spline", label: "Curva" },
    fill: { icon: "paint-bucket", label: "Relleno" },
    font: { icon: "type", label: "Fuente" },
    look: { icon: "sliders-horizontal", label: "Aspecto" },
    icon: { icon: "stamp", label: "Símbolo" },
    cellsLayer: { icon: "layers", label: "Bajo los tokens" },
    cellsFill: { icon: "grid", label: "Rellenar" },
    cellsUnfill: { icon: "eraser", label: "Vaciar", tip: "Vacía casillas de cualquier color" },
    eraseWhole: { icon: "shapes", label: "Dibujos enteros", tip: "Quita cada dibujo que toca" },
    clear: { icon: "trash-2", label: "Borrar" },
  };
  const COMMON_DRAW = ["color", "size", "players", "layer"];
  const drawBar = (...groups) => groups.map((ids) => ({ actions: ids.map((id) => ({ id: `draw.${id}`, ...DRAW_TOOLS[id] })) }));

  const MEMORY_BAR = [
    {
      pick: "memoryAction",
      choices: [
        { value: "reveal", icon: "eye", label: "Revelar", tip: "Marcar una zona como explorada para los jugadores", ready: true },
        { value: "forget", icon: "eraser", label: "Olvidar", tip: "Hacer que los jugadores olviden una zona", ready: true },
      ],
    },
    {
      pick: "memoryShape",
      choices: [
        { value: "brush", icon: "paintbrush", label: "Pincel", ready: true },
        { value: "lasso", icon: "lasso", label: "Lazo", ready: true },
        { value: "rectangle", icon: "square", label: "Rectángulo", ready: true },
      ],
    },
    { slider: "memory.brushSize", icon: "circle", label: "Tamaño del pincel", min: 10, max: 200, ready: true },
  ];

  ns.toolbarCatalog = {
    /** Lo elegido al abrir una escena. */
    defaults: {
      tool: "move",
      fogMode: "fog",
      fogShape: "brush",
      drawMode: "pen",
      measureMode: "ruler",
      lightingMode: "draw",
      wallDraw: "point",
      roomAction: "carve",
      roomShape: "rectangle",
      lightKind: "torch",
      memoryAction: "reveal",
      memoryShape: "brush",
    },

    tools: [
      {
        id: "move",
        icon: "mouse-pointer-2",
        label: "Mover/seleccionar",
        key: "V",
        ready: true,
        menuLabel: "Opciones de la herramienta de mover",
        menu: [
          {
            rows: [
              { item: "move.select", icon: "mouse-pointer-2", label: "Mover/seleccionar", key: "V", ready: true },
              { item: "move.laser", icon: "pointer", label: "Puntero láser" },
            ],
          },
          {
            rows: [
              { toggle: "move.lasso", label: "Selección con lazo" },
              { toggle: "move.selectMore", label: "Seleccionar más" },
              { toggle: "move.snap", label: "Ajustar" },
            ],
          },
          { rows: [{ item: "move.selectAll", icon: "box-select", label: "Seleccionar todo" }] },
        ],
      },
      {
        id: "fog",
        icon: "cloud",
        label: "Herramienta de niebla",
        ready: true,
        modes: {
          label: "Niebla",
          pick: "fogMode",
          choices: [
            { value: "fog", icon: "cloud", label: "Niebla", tip: "Mantené Alt para borrar", ready: true },
            { value: "eraser", icon: "eraser", label: "Borrador", tip: "Mantené Alt para añadir niebla en su lugar", ready: true },
          ],
        },
        bar: [
          {
            pick: "fogShape",
            choices: [
              { value: "brush", icon: "paintbrush", label: "Pincel", ready: true },
              { value: "rectangle", icon: "square", label: "Rectángulo", tip: "Mantené Shift para un cuadrado", ready: true },
              { value: "polygon", icon: "shapes", label: "Polígono", tip: "Hacé clic en las esquinas. Enter lo cierra", ready: true },
              { value: "lasso", icon: "lasso", label: "Lazo", ready: true },
              { value: "cells", icon: "grid", label: "Casillas", tip: "Arrastrá sobre las casillas de la cuadrícula", ready: true },
              { value: "room", icon: "door-open", label: "Sala", tip: "Hacé clic dentro de los muros para rellenar la sala", ready: true },
            ],
          },
          { slider: "fog.brushSize", icon: "circle", label: "Tamaño del pincel", min: 10, max: 200, ready: true },
          {
            actions: [
              { id: "fog.coverAll", icon: "paint-bucket", label: "Cubrir todo", tip: "Oculta todo el mapa", ready: true },
              { id: "fog.deleteAll", icon: "cloud-off", label: "Eliminar toda la niebla", tip: "Quita toda la niebla de este mapa", ready: true },
              { id: "fog.more", icon: "more-horizontal", label: "Más", tip: "Opacidad, ajustar, restringir, ocultar todas las salas" },
            ],
          },
        ],
      },
      {
        id: "draw",
        icon: "pencil",
        label: "Dibujar",
        modes: {
          label: "Modos de dibujo",
          pick: "drawMode",
          choices: [
            { value: "pen", icon: "pencil", label: "Lápiz" },
            { value: "line", icon: "minus", label: "Línea", tip: "Arrastrá para una línea, o haz clic punto a punto" },
            { value: "rectangle", icon: "square", label: "Rectángulo" },
            { value: "ellipse", icon: "circle", label: "Elipse" },
            { value: "text", icon: "type", label: "Texto", tip: "Hacé clic y escribe, o arrastrá para fijar un ancho" },
            { value: "stamp", icon: "stamp", label: "Sello" },
            { value: "cells", icon: "paint-bucket", label: "Casillas", tip: "Arrastrá para colorear las casillas de la cuadrícula" },
            { value: "eraser", icon: "eraser", label: "Borrador" },
          ],
        },
        bars: {
          pen: drawBar(COMMON_DRAW, ["seeThrough"]),
          line: drawBar(COMMON_DRAW, ["dash", "ends", "curved", "fill", "seeThrough"]),
          rectangle: drawBar(COMMON_DRAW, ["dash", "fill"]),
          ellipse: drawBar(COMMON_DRAW, ["dash", "fill"]),
          text: drawBar(COMMON_DRAW, ["font", "look"]),
          stamp: drawBar(COMMON_DRAW, ["icon"]),
          cells: drawBar(["color", "players", "cellsLayer"], ["cellsFill", "cellsUnfill"]),
          eraser: drawBar(["size"], ["eraseWhole"], ["clear"]),
        },
      },
      {
        id: "measure",
        icon: "ruler",
        label: "Regla",
        ready: true,
        menuLabel: "Opciones de la herramienta de medición",
        menu: [{ rows: [{ item: "measure.rules", icon: "settings", label: "Reglas de medición…" }] }],
        modes: {
          label: "Modos de medición",
          pick: "measureMode",
          choices: [
            { value: "ruler", icon: "ruler", label: "Regla", ready: true },
            { value: "circle", icon: "circle", label: "Círculo", ready: true },
            { value: "cone", icon: "triangle", label: "Cono", ready: true },
            { value: "square", icon: "square", label: "Cuadrado", ready: true },
            { value: "line", icon: "minus", label: "Línea", ready: true },
            { value: "ranges", icon: "target", label: "Alcances" },
          ],
        },
        bar: [
          {
            actions: [
              { id: "measure.keep", icon: "pin", label: "Conservar", tip: "Las mediciones se quedan en el mapa" },
              { id: "measure.players", icon: "eye", label: "Visible para jugadores" },
              { id: "measure.clear", icon: "trash-2", label: "Borrar", tip: "Quita lo que se conserva en este mapa" },
              { id: "measure.look", icon: "palette", label: "Aspecto" },
            ],
          },
        ],
      },
      {
        id: "lighting",
        icon: "lightbulb",
        label: "Iluminación",
        ready: true,
        menuLabel: "Opciones de iluminación",
        menu: [
          {
            look: "atlas-scene-lighting",
            rows: [
              {
                segmented: "lighting.timeOfDay",
                label: "Hora del día",
                ready: true,
                options: [
                  { value: "day", label: "Día" },
                  { value: "dusk", label: "Anochecer" },
                  { value: "night", label: "Noche" },
                  { value: "dark", label: "Oscuridad total" },
                ],
              },
              // Con el color de la luz ambiental al lado, como en Atlas.
              { slider: "lighting.ambient", label: "Luz ambiental", min: 0, max: 100, unit: "%", ready: true, colour: { id: "lighting.ambientColour", label: "Color ambiental" } },
            ],
          },
          {
            look: "atlas-scene-weather",
            rows: [
              {
                segmented: "lighting.weather",
                label: "Clima",
                options: [
                  { value: "none", icon: "sun", label: "Despejado" },
                  { value: "snow", icon: "snowflake", label: "Nieve" },
                  { value: "rain", icon: "cloud-rain", label: "Lluvia" },
                  { value: "embers", icon: "flame", label: "Brasas" },
                  { value: "sand", icon: "wind", label: "Tormenta de arena" },
                  { value: "clouds", icon: "cloud", label: "Nubes" },
                  { value: "mist", icon: "cloud-fog", label: "Niebla" },
                ],
              },
            ],
          },
          {
            rows: [
              { item: "lighting.revealAll", icon: "eye", label: "Marcar todo como explorado", ready: true },
              { item: "lighting.settings", icon: "sliders-horizontal", label: "Ajustes de iluminación…" },
            ],
          },
          { rows: [{ toggle: "lighting.dynamic", label: "Iluminación dinámica", ready: true }] },
        ],
        modes: {
          label: "Modos de iluminación",
          pick: "lightingMode",
          choices: [
            { value: "rooms", icon: "home", label: "Dibujar salas", ready: true },
            { value: "draw", icon: "minus", label: "Dibujar muros", key: "W", ready: true },
            { value: "place-light", icon: "lightbulb", label: "Colocar luces", key: "L", ready: true },
            { value: "light-zone", icon: "sun-moon", label: "Zonas de luz" },
            { value: "level-surface", icon: "arrow-down-to-dot", label: "Aberturas", tip: "Agregá primero una planta a la escena" },
            { value: "explored-memory", icon: "footprints", label: "Zonas exploradas", tip: "Lo que los jugadores ya vieron del mapa. Necesita la iluminación dinámica", ready: true },
          ],
          switches: [{ toggle: "lighting.snap", icon: "magnet", label: "Ajustar", tip: "En salas, las esquinas caen en la cuadrícula (Mayús hace lo contrario). En muros, se pegan al extremo de un muro cercano (Alt hace lo contrario)", ready: true }],
        },
        bars: {
          rooms: [
            {
              pick: "roomAction",
              choices: [
                { value: "carve", icon: "hammer", label: "Excavar", tip: "Alt rellena mientras se aprieta", ready: true },
                { value: "fill", icon: "paint-bucket", label: "Rellenar", tip: "Alt excava mientras se aprieta", ready: true },
                { value: "door", icon: "door-open", label: "Puerta", key: "D", ready: true },
              ],
            },
            {
              pick: "roomShape",
              choices: [
                { value: "rectangle", icon: "square", label: "Rectángulo", ready: true },
                { value: "polygon", icon: "pen-tool", label: "Puntos", ready: true },
                { value: "lasso", icon: "lasso", label: "Lazo", ready: true },
                { value: "brush", icon: "paintbrush", label: "Pincel", ready: true },
                { value: "bucket", icon: "wand-2", label: "Cubo", tip: "Hacé clic o arrastrá dentro de una sala para excavar su suelo hasta los muros dibujados" },
              ],
            },
            { actions: [{ id: "rooms.more", icon: "more-horizontal", label: "Más", tip: "Tamaño del pincel, radio del cubo, sensibilidad de bordes, estabilización" }] },
          ],
          draw: [
            {
              pick: "wallDraw",
              choices: [
                { value: "point", icon: "mouse-pointer-2", label: "Punto a punto", ready: true },
                { value: "freeform", icon: "pencil", label: "A mano alzada" },
              ],
            },
          ],
          "place-light": [
            {
              pick: "lightKind",
              choices: [
                { value: "candle", icon: "flame", label: "Vela", ready: true },
                { value: "torch", icon: "flame", label: "Antorcha", ready: true },
                { value: "lantern", icon: "lamp", label: "Linterna", ready: true },
                { value: "magical", icon: "sparkles", label: "Luz mágica", ready: true },
                { value: "darkness", icon: "moon", label: "Oscuridad", ready: true },
                { value: "custom", icon: "lightbulb", label: "Personalizada" },
              ],
            },
          ],
          "light-zone": [],
          "level-surface": [],
          "explored-memory": MEMORY_BAR,
        },
      },
      {
        id: "pin",
        icon: "map-pin",
        label: "Herramienta de chincheta de nota",
        menuLabel: "Opciones de chincheta",
        menu: [
          {
            rows: [
              { item: "pin.note", icon: "map-pin", label: "Herramienta de chincheta de nota" },
              { item: "pin.stairs", icon: "milestone", label: "Escaleras" },
            ],
          },
          { rows: [{ toggle: "pin.snap", label: "Ajustar" }] },
        ],
      },
      { id: "dice", icon: "dices", label: "Bandeja de dados" },
      { id: "loot", icon: "table-2", label: "Tablas aleatorias" },
      { id: "assets", icon: "folder-open", label: "Gestor de recursos" },
      { id: "palette", icon: "command", label: "Paleta de comandos" },
    ],

    side: [
      { id: "undo", icon: "undo-2", label: "Deshacer", key: "Ctrl+Z", ready: true },
      { id: "redo", icon: "redo-2", label: "Rehacer", key: "Ctrl+Mayús+Z", ready: true },
      { id: "help", icon: "help-circle", label: "Ayuda" },
    ],
  };
})(window);
