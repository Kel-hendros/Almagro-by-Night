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
//
// Como en Atlas, una herramienta con modos puede mostrar en la barra el modo en uso: `face` nombra
// esa elección, y el botón toma el ícono de la opción elegida y su nombre (o su `faceLabel`).
// `key` es la tecla de Atlas, tal como la escribe en sus carteles.
(function initMapSceneToolbarCatalog(global) {
  const ns = (global.ABNMapScene = global.ABNMapScene || {});

  // Hacia dónde sopla el viento: los grados y la flecha más cercana, de arriba del mapa en el
  // sentido del reloj (`windText` de Atlas, SceneWeatherSection.tsx).
  const ARROWS = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
  const windText = (degrees) => `${degrees}° ${ARROWS[Math.round(degrees / 45) % 8]}`;

  // Lo que tiene todo dibujo, primero en la barra de cada modo; después, lo propio del modo
  // (`drawToolChoices.ts` y `DrawModeTools.tsx` de Atlas). Un interruptor (`toggle`) se prende y se
  // apaga; un botón con `menu` abre sus opciones, y uno con `menuFrom` las pide a la pantalla.
  const choiceRows = (id, choices) => [{ rows: choices.map(([value, label, icon]) => ({ item: `${id}.${value}`, label, icon, ready: true })) }];
  // Los colores de lo que se pone en el mapa (`MAP_COLOR_SWATCHES` de Atlas).
  const DRAW_COLOURS = [
    ["#ffffff", "Blanco"],
    ["#000000", "Negro"],
    ["#e93147", "Rojo"],
    ["#ec7500", "Naranja"],
    ["#e0ac00", "Amarillo"],
    ["#08b94e", "Verde"],
    ["#086ddd", "Azul"],
    ["#7852ee", "Morado"],
  ];
  const DRAW_TOOLS = {
    color: { icon: "palette", label: "Color", ready: true, menu: [{ rows: DRAW_COLOURS.map(([value, label]) => ({ item: `draw.color.${value}`, swatch: value, label, ready: true })) }] },
    size: { icon: "circle", label: "Tamaño", ready: true, menu: choiceRows("draw.size", [["s", "Pequeño"], ["m", "Mediano"], ["l", "Grande"], ["xl", "Muy grande"]]) },
    players: { toggle: "draw.players", icon: "eye", label: "Los jugadores lo ven", ready: true },
    layer: { toggle: "draw.layer", icon: "layers-2", label: "Bajo los tokens", tip: "Dibujado en el suelo: bajo la grilla y los tokens", ready: true },
    seeThrough: { toggle: "draw.seeThrough", icon: "blend", label: "Translúcido", ready: true },
    dash: { icon: "minus", label: "Línea", ready: true, menu: choiceRows("draw.dash", [["none", "Continua", "minus"], ["dashed", "Discontinua", "ellipsis"], ["dotted", "Punteada", "grip-horizontal"]]) },
    ends: { icon: "move-up-right", label: "Extremos", ready: true, menu: choiceRows("draw.ends", [["none", "Sin flecha", "slash"], ["end", "Flecha", "move-up-right"], ["both", "Flechas en ambos extremos", "move-diagonal"]]) },
    curved: { toggle: "draw.curved", icon: "spline", label: "Curva", ready: true },
    fill: { icon: "paint-bucket", label: "Relleno", ready: true, menu: choiceRows("draw.fill", [["none", "Sin relleno", "square"], ["soft", "Suave", "square-dashed"], ["solid", "Sólido", "square-stack"]]) },
    font: { icon: "type", label: "Fuente", ready: true, menu: choiceRows("draw.font", [["medieval", "Medieval", "type"], ["scifi", "Ciencia ficción", "type"], ["mono", "Monoespaciada", "type"]]) },
    look: { icon: "type-outline", label: "Aspecto", ready: true, menu: choiceRows("draw.look", [["outline", "Contorno", "type-outline"], ["plate", "Placa", "captions"], ["plain", "Simple", "type"]]) },
    icon: { icon: "stamp", label: "Símbolo", ready: true, menuFrom: "draw.icon" },
    cellsLayer: { toggle: "draw.cellsLayer", icon: "layers-2", label: "Bajo los tokens", tip: "Dibujado en el suelo: bajo la grilla y los tokens", ready: true },
    cellsFill: { toggle: "draw.cellsFill", icon: "grid-2x2-plus", label: "Rellenar", ready: true },
    cellsUnfill: { toggle: "draw.cellsUnfill", icon: "grid-2x2-x", label: "Vaciar", tip: "Vacía casillas de cualquier color", ready: true },
    eraseWhole: { toggle: "draw.eraseWhole", icon: "shapes", label: "Dibujos enteros", tip: "Quita cada dibujo que toca", ready: true },
    clear: { icon: "trash-2", label: "Borrar", ready: true, menu: choiceRows("draw.clear", [["above", "Dibujos sobre los tokens", "trash-2"], ["level", "Todo en este mapa", "trash-2"]]) },
  };
  const COMMON_DRAW = ["color", "size", "players", "layer"];
  const drawBar = (...groups) => groups.map((ids) => ({ actions: ids.map((id) => ({ id: `draw.${id}`, ...DRAW_TOOLS[id] })) }));

  const MEMORY_BAR = [
    {
      pick: "memoryAction",
      choices: [
        { value: "reveal", icon: "eye", label: "Revelar", tip: "Marcar una zona como explorada para los jugadores", ready: true },
        { value: "forget", icon: "eye-off", label: "Olvidar", tip: "Hacer que los jugadores olviden una zona", ready: true },
      ],
    },
    {
      pick: "memoryShape",
      choices: [
        { value: "brush", icon: "brush", label: "Pincel", ready: true },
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
      moveMode: "move",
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

    // El jugador cambia de herramienta o de cámara sin editar la escena.
    playerTools: [
      { id: "move", icon: "hand", label: "Mover", key: "V", tip: "Doble clic para señalar en el mapa", ready: true },
      { id: "measure", icon: "ruler", label: "Regla", key: "M", tip: "Solo vos ves la medida. Con Alt medís sin ajustar a la grilla.", ready: true },
      { id: "center", icon: "locate-fixed", label: "Centrar en mi personaje", action: true, ready: true },
      { id: "fit", icon: "maximize", label: "Ver mapa completo", action: true, ready: true },
    ],

    tools: [
      {
        id: "move",
        icon: "hand",
        label: "Mover/seleccionar",
        key: "V",
        ready: true,
        // La cara del botón es la de lo elegido: la mano o el láser (`moveToolFace` de Atlas).
        face: "moveMode",
        faces: [
          { value: "move", icon: "hand", label: "Mover/seleccionar" },
          { value: "laser", icon: "flashlight", label: "Puntero láser" },
        ],
        menuLabel: "Opciones de la herramienta de mover",
        menu: [
          {
            rows: [
              { item: "move.select", icon: "hand", label: "Mover/seleccionar", key: "V", ready: true },
              { item: "move.laser", icon: "flashlight", label: "Puntero láser", key: "V", ready: true },
            ],
          },
          {
            rows: [
              { toggle: "move.lasso", label: "Selección con lazo", ready: true },
              { toggle: "move.selectMore", label: "Seleccionar más", ready: true },
              { toggle: "move.snap", label: "Ajustar", ready: true },
            ],
          },
          { rows: [{ item: "move.selectAll", icon: "square-dashed-mouse-pointer", label: "Seleccionar todo", key: "Ctrl/Cmd + A", ready: true }] },
          {
            // El color y el tamaño del láser (`LaserPointerOptions` y `laserPointerSettings.ts` de Atlas).
            rows: [
              {
                swatches: "move.laserColour",
                label: "Color del láser",
                hint: "El celeste, el azul y el blanco se distinguen bien para jugadores daltónicos.",
                options: [
                  { value: "#ff0059", label: "Rojo" },
                  { value: "#ff9f2e", label: "Naranja" },
                  { value: "#fff133", label: "Amarillo" },
                  { value: "#66ffa9", label: "Menta" },
                  { value: "#00a9ff", label: "Celeste" },
                  { value: "#3d6bff", label: "Azul" },
                  { value: "#e85aa8", label: "Rosa" },
                  { value: "#ffffff", label: "Blanco" },
                ],
                ready: true,
              },
              { slider: "move.laserSize", label: "Tamaño del láser", min: 8, max: 100, ready: true },
            ],
          },
        ],
      },
      {
        id: "fog",
        icon: "cloud",
        label: "Herramienta de niebla",
        key: "F",
        face: "fogMode",
        ready: true,
        modes: {
          label: "Niebla",
          pick: "fogMode",
          choices: [
            { value: "fog", icon: "cloud", label: "Niebla", faceLabel: "Herramienta de niebla", tip: "Mantené Alt para borrar", ready: true },
            { value: "eraser", icon: "eraser", label: "Borrador", faceLabel: "Borrador de niebla", tip: "Mantené Alt para añadir niebla en su lugar", ready: true },
          ],
        },
        bar: [
          {
            pick: "fogShape",
            choices: [
              { value: "brush", icon: "paintbrush", label: "Pincel", ready: true },
              { value: "rectangle", icon: "square", label: "Rectángulo", tip: "Mantené Shift para un cuadrado", ready: true },
              { value: "polygon", icon: "pentagon", label: "Polígono", tip: "Hacé clic en las esquinas. Enter lo cierra", ready: true },
              { value: "lasso", icon: "lasso", label: "Lazo", ready: true },
              { value: "cells", icon: "grid-3x3", label: "Casillas", tip: "Arrastrá sobre las casillas de la grilla", ready: true },
              { value: "room", icon: "door-open", label: "Sala", tip: "Hacé clic dentro de los muros para rellenar la sala", ready: true },
            ],
            // El tamaño del pincel: un punto que crece con él y abre su deslizador encima (`BrushSize` de Atlas).
            actions: [
              {
                id: "fog.brushSize",
                icon: "circle",
                label: "Tamaño del pincel",
                sizeDot: { slider: "fog.brushSize", min: 10, max: 200 },
                align: "center",
                ready: true,
                menu: [{ rows: [{ slider: "fog.brushSize", label: "Tamaño del pincel", min: 10, max: 200, ready: true }] }],
              },
            ],
          },
          {
            actions: [
              { id: "fog.coverAll", icon: "paint-bucket", label: "Cubrir todo", tip: "Oculta todo el mapa", ready: true },
              { id: "fog.deleteAll", icon: "cloud-off", label: "Eliminar toda la niebla", tip: "Quita toda la niebla de este mapa", ready: true },
            ],
          },
          {
            actions: [
              {
                // El menú "Más" de Atlas (`MoreMenu`); el aspecto de la niebla es `FogLookSection`, con texturas nuestras.
                id: "fog.more",
                icon: "more-horizontal",
                label: "Más",
                align: "right",
                ready: true,
                menu: [
                  {
                    rows: [
                      {
                        segmented: "fog.look",
                        label: "Aspecto de la niebla",
                        options: [
                          { value: "plain", label: "Lisa" },
                          { value: "picture", label: "Textura" },
                        ],
                        ready: true,
                      },
                      // Nuestro, no de Atlas: en vez de elegir una imagen propia, seis texturas ya listas (`images/map-fog/`).
                      {
                        pictures: "fog.texture",
                        label: "Textura de la niebla",
                        options: [
                          { value: "humo", label: "Humo" },
                          { value: "nubes", label: "Nubes" },
                          { value: "bruma", label: "Bruma" },
                          { value: "pergamino", label: "Pergamino" },
                          { value: "cemento", label: "Cemento" },
                          { value: "tinieblas", label: "Tinieblas" },
                        ],
                        ready: true,
                      },
                      { slider: "fog.tileSize", label: "Tamaño de la textura", min: 10, max: 400, step: 10, unit: "%", ready: true },
                    ],
                  },
                  { rows: [{ slider: "fog.gmOpacity", label: "Opacidad de la niebla en la vista del narrador", min: 10, max: 100, step: 5, unit: "%", ready: true }] },
                  {
                    rows: [
                      { toggle: "fog.snap", label: "Ajustar", ready: true },
                      { toggle: "fog.constrain", label: "Restringir", ready: true },
                    ],
                  },
                  { rows: [{ item: "fog.hideRooms", icon: "layout-grid", label: "Ocultar todas las salas", ready: true }] },
                ],
              },
            ],
          },
        ],
      },
      {
        id: "draw",
        icon: "pencil",
        label: "Lápiz",
        key: "B",
        face: "drawMode",
        ready: true,
        modes: {
          label: "Modos de dibujo",
          pick: "drawMode",
          choices: [
            { value: "pen", icon: "pencil", label: "Lápiz", ready: true },
            { value: "line", icon: "slash", label: "Línea", tip: "Arrastrá para una línea, o hacé clic punto a punto", ready: true },
            { value: "rectangle", icon: "square", label: "Rectángulo", ready: true },
            { value: "ellipse", icon: "circle", label: "Elipse", ready: true },
            { value: "text", icon: "type", label: "Texto", tip: "Hacé clic y escribí, o arrastrá para fijar un ancho", ready: true },
            { value: "stamp", icon: "stamp", label: "Sello", ready: true },
            { value: "cells", icon: "paint-bucket", label: "Casillas", tip: "Arrastrá para colorear las casillas de la grilla", ready: true },
            { value: "eraser", icon: "eraser", label: "Borrador", ready: true },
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
        key: "M",
        face: "measureMode",
        ready: true,
        menuLabel: "Opciones de la herramienta de medición",
        // El menú de la regla (`MeasureToolGroup` de Atlas). Su "en combate" espera a que el mapa sepa de combates.
        menu: [
          {
            rows: [
              {
                segmented: "measure.dragDistance",
                label: "Distancia al mover tokens",
                options: [
                  { value: "always", label: "Siempre" },
                  { value: "never", label: "Nunca" },
                ],
                ready: true,
              },
              { toggle: "measure.snap", label: "Ajustar", ready: true },
            ],
          },
          { rows: [{ item: "measure.rules", icon: "settings", label: "Reglas de medición…" }] },
        ],
        modes: {
          label: "Modos de medición",
          pick: "measureMode",
          choices: [
            { value: "ruler", icon: "ruler", label: "Regla", ready: true },
            { value: "circle", icon: "circle", label: "Círculo", ready: true },
            { value: "cone", icon: "triangle", label: "Cono", ready: true },
            { value: "square", icon: "square", label: "Cuadrado", ready: true },
            { value: "line", icon: "slash", label: "Línea", ready: true },
            { value: "ranges", icon: "target", label: "Alcances", tip: "Hacé clic en un token o un lugar para ver sus alcances", ready: true },
          ],
        },
        bar: [
          {
            actions: [
              { id: "measure.keep", toggle: "measure.keep", icon: "pin", label: "Conservar", key: "K", tip: "Las mediciones se quedan en el mapa", ready: true },
              { id: "measure.players", toggle: "measure.players", icon: "eye", iconOff: "eye-off", label: "Visible para jugadores", ready: true },
              // Los colores de una medición (`MEASURE_COLOR_SWATCHES` de Atlas): el del tema, y los del mapa sin el negro.
              {
                id: "measure.look",
                icon: "palette",
                label: "Aspecto",
                ready: true,
                menu: [
                  {
                    rows: [
                      { item: "measure.color.default", swatch: "var(--interactive-accent)", label: "Predeterminado", ready: true },
                      ...DRAW_COLOURS.filter(([value]) => value !== "#000000").map(([value, label]) => ({ item: `measure.color.${value}`, swatch: value, label, ready: true })),
                    ],
                  },
                ],
              },
              { id: "measure.clear", icon: "trash-2", label: "Borrar", tip: "Quita lo que se conserva en este mapa", ready: true },
            ],
          },
        ],
      },
      {
        id: "lighting",
        icon: "lightbulb",
        label: "Iluminación",
        key: "W",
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
              { slider: "lighting.ambient", label: "Luz ambiental", min: 0, max: 100, unit: "%", ready: true, colour: { id: "lighting.ambientColour", label: "Color ambiental", ready: true } },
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
                ready: true,
              },
              {
                group: "atlas-scene-weather__wind",
                rows: [
                  { slider: "lighting.windDirection", label: "Dirección del viento", min: 0, max: 355, step: 5, format: windText, ready: true },
                  { slider: "lighting.windSpeed", label: "Velocidad del viento", min: 0, max: 100, unit: "%", ready: true },
                ],
              },
              { slider: "lighting.weatherDensity", label: "Densidad", min: 0, max: 100, unit: "%", ready: true },
            ],
          },
          {
            rows: [
              { item: "lighting.revealAll", icon: "eye", label: "Marcar todo como explorado", ready: true },
              { item: "lighting.forgetAll", icon: "eye-off", label: "Olvidar todo", ready: true },
              { item: "lighting.settings", icon: "sliders-horizontal", label: "Ajustes de iluminación…", ready: true },
            ],
          },
          { rows: [{ toggle: "lighting.dynamic", label: "Iluminación dinámica", ready: true }] },
        ],
        modes: {
          label: "Modos de iluminación",
          pick: "lightingMode",
          choices: [
            { value: "rooms", icon: "house", label: "Dibujar salas", ready: true },
            { value: "draw", icon: "brick-wall", label: "Dibujar muros", ready: true },
            { value: "place-light", icon: "lightbulb", label: "Colocar luces", ready: true },
            { value: "light-zone", icon: "sun-moon", label: "Zonas de luz", ready: true },
            { value: "level-surface", icon: "arrow-down-to-dot", label: "Aberturas", tip: "Agregá primero una planta a la escena" },
            { value: "explored-memory", icon: "footprints", label: "Zonas exploradas", tip: "Lo que los jugadores ya vieron del mapa. Necesita la iluminación dinámica", ready: true },
          ],
          switches: [{ toggle: "lighting.snap", icon: "magnet", label: "Ajustar", ready: true }],
        },
        bars: {
          rooms: [
            {
              pick: "roomAction",
              choices: [
                { value: "carve", icon: "pickaxe", label: "Excavar", tip: "Alt rellena mientras se aprieta", ready: true },
                { value: "fill", icon: "paint-bucket", label: "Rellenar", tip: "Alt excava mientras se aprieta", ready: true },
                { value: "door", icon: "door-open", label: "Puerta", ready: true },
              ],
            },
            {
              pick: "roomShape",
              choices: [
                { value: "rectangle", icon: "square", label: "Rectángulo", ready: true },
                { value: "polygon", icon: "pen-tool", label: "Puntos", ready: true },
                { value: "lasso", icon: "lasso", label: "Lazo", ready: true },
                { value: "brush", icon: "brush", label: "Pincel", ready: true },
                { value: "bucket", icon: "paint-bucket", label: "Cubo", tip: "Hacé clic o arrastrá sobre el piso para detectar los muros de la imagen", ready: true },
              ],
            },
            {
              actions: [
                {
                  id: "rooms.more",
                  icon: "more-horizontal",
                  label: "Más",
                  align: "right",
                  ready: true,
                  menu: [
                    {
                      rows: [
                        { slider: "rooms.brushSize", label: "Tamaño del pincel", min: 10, max: 300, ready: true },
                        { slider: "rooms.bucketRadius", label: "Radio del cubo", min: 50, max: 1500, step: 10, ready: true },
                        { slider: "rooms.bucketSensitivity", label: "Sensibilidad de bordes", min: 1, max: 10, unit: "", ready: true },
                        { toggle: "rooms.stabilize", label: "Estabilización", ready: true },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
          draw: [
            {
              pick: "wallDraw",
              choices: [
                { value: "point", icon: "mouse-pointer-2", label: "Punto a punto", ready: true },
                { value: "freeform", icon: "pencil", label: "A mano alzada", ready: true },
              ],
            },
          ],
          "place-light": [
            {
              pick: "lightKind",
              choices: [
                { value: "candle", icon: "flame", label: "Vela", ready: true },
                { value: "torch", icon: "flame-kindling", label: "Antorcha", ready: true },
                { value: "lantern", icon: "lamp", label: "Linterna", ready: true },
                { value: "magical", icon: "sparkles", label: "Luz mágica", ready: true },
                { value: "darkness", icon: "moon", label: "Oscuridad", ready: true },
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
        label: "POI",
        key: "P",
        tip: "Hacé clic en el mapa para crear un punto de interés.",
        ready: true,
      },
      { id: "assets", icon: "library", label: "Recursos", key: "A", ready: true },
      {
        // NUESTRO, no de Atlas: qué marcas tiene a la vista el narrador. El botón las prende o apaga todas;
        // el menú, de a una. Una capa nueva (POI, objetos altos) es una fila más acá y un id en `MAP_LAYERS`.
        id: "layers",
        icon: "layers",
        label: "Capas",
        key: "L",
        tip: "Mostrar u ocultar las marcas del mapa. Ocultas, no se pueden tocar.",
        action: true,
        pressed: "layers.any",
        ready: true,
        menuLabel: "Capas a la vista",
        menu: [{ rows: [{ toggle: "layers.lights", label: "Luces", ready: true }] }],
      },

    ],

    side: [
      { id: "undo", icon: "undo-2", label: "Deshacer", key: "Ctrl/Cmd + Z", ready: true },
      { id: "redo", icon: "redo-2", label: "Rehacer", key: "Ctrl/Cmd + Shift + Z", ready: true },
    ],

    // Las barras propias del rincón de abajo a la derecha: la de la chuleta de teclas queda en la punta.
    end: [{ id: "help", icon: "circle-help", label: "Ayuda de la herramienta", key: "?", ready: true }],
  };
})(window);
