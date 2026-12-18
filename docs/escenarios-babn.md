# Escenarios BABN v1

En **Crónica → Encuentros → Importar escenario**, el Narrador elige el archivo, revisa las piezas y confirma el nombre. Cada importación crea un encuentro **En diseño**. El encuentro en juego sigue activo. La vista previa compone el plano y los decorados. Las luces, los bloqueos y los POI se prueban dentro de la mesa.

## Preparar un archivo desde Blender

Renderizar en vista cenital ortográfica el fondo sin las piezas móviles. Preparar una imagen transparente por modelo, en orientación neutra y sin la sombra del piso. Conservar el identificador de cada modelo entre exportaciones y asignar otro identificador estable a cada aparición. Para generar el paquete a partir de la biblioteca de Blender 0.3, usar Python 3.9 o posterior desde la raíz de este repositorio.

```sh
python3 scripts/package-scenario.py "Biblioteca de piezas/Escena.babn.json" "Despacho de Liandra.babn"
```

La salida debe ser un archivo nuevo. El empaquetador toma el JSON de escenario y las imágenes referenciadas, nunca la carpeta completa. Revisar el texto y los metadatos del JSON antes de compartir. La importación omite las fichas, los tokens de juego, la iniciativa y el historial de exploración. Los enlaces a Revelaciones quedan como texto.

## Contrato de exportación

Un `.babn` es un ZIP clásico, sin cifrado, con entradas almacenadas o Deflate, nombres UTF-8 y rutas relativas. En la raíz debe estar `escena.json`. Se admite también `Escena.babn.json` con formato `babn.blender/0.3`. Las imágenes son PNG, JPEG o WebP. El límite es de 128 MiB comprimidos, 256 MiB descomprimidos, 64 MiB por imagen y 4 MiB para el JSON. El plano y el conjunto de la biblioteca tienen un máximo de 64 megapíxeles cada uno.

Ejemplo con una mesa, una lámpara y una puerta. Los archivos indicados en `image` deben estar en el ZIP.

```json
{
  "format": "babn.scenario/1",
  "name": "Despacho",
  "image": "Fondo.png", "width": 1400, "height": 1200,
  "grid": {"grid_size": 200, "grid_meters_per_cell": 1, "grid_offset_x": 100, "grid_offset_y": 100},
  "assets": {
    "mesa-v1": {
      "assetId": "mesa-v1", "name": "Mesa", "image": "Piezas/mesa.png",
      "sizeMeters": [2, 1], "pivot": [0.5, 0.5], "defaults": {"move": true}
    },
    "lampara-v1": {
      "assetId": "lampara-v1", "name": "Lámpara", "image": "Piezas/lampara.png",
      "sizeMeters": [0.3, 0.3]
    }
  },
  "instances": [
    {"id": "mesa", "assetId": "mesa-v1", "x": 600, "y": 500, "rotation": 20, "scale": [1, 1], "z": 0},
    {"id": "lampara", "assetId": "lampara-v1", "x": 670, "y": 530, "parent": "mesa", "z": 0.8}
  ],
  "map_walls": [
    {"type": "solid", "x1": 100, "y1": 100, "x2": 600, "y2": 100},
    {"type": "door", "x1": 600, "y1": 100, "x2": 800, "y2": 100, "locked": true}
  ],
  "map_lights": [
    {"id": "lampara", "x": 670, "y": 530, "bright": 1, "dim": 3, "color": "#ffcc88", "hidden": false}
  ],
  "map_pins": [
    {"id": "carta", "x": 400, "y": 300, "shown_to_players": true,
     "body": "Hay una carta.", "data": {"icon": "clue", "name": "Carta", "revealMeters": 1}}
  ],
  "discoveries": [{"kind": "pin", "target": "carta", "mode": "pause"}]
}
```

- Las posiciones son absolutas en píxeles del fondo, con origen arriba a la izquierda, X a la derecha e Y hacia abajo. Los giros se miden en grados horarios. Convertir desde metros con `grid_size / grid_meters_per_cell`. La opacidad de la grilla admite 0, 33, 67 o 100.
- En Blender, proyectar las aristas auxiliares invisibles al mismo plano que el fondo. Cada segmento aporta sus extremos. Para una ventana usar `type: solid` y `blocks: movement`. Para un muro opaco omitir `blocks`. Se puede bloquear solo `light` o `sight`. El paso se permite con `passable: true`. Las puertas admiten `is_open`, `locked` y `secret`.
- Cada recurso define ancho y alto en metros, y el pivote normalizado respecto de la esquina superior izquierda. El centro es el valor predeterminado. La posición de cada instancia ubica su pivote. La escala se aplica por eje antes de girar. La altura `z` ordena la composición. Los bloqueos `move`, `sight` y `light` vienen de `defaults` o de `props[].blocks` para un ID concreto. Se calculan sobre la silueta.
- Al mover o girar un soporte se actualizan sus hijos. Desplazar un hijo por separado lo desvincula. Para que una luz o un POI siga a una pieza, usar el mismo `id` de instancia en su lista. Los radios de luz y de revelación se expresan en metros. Una luz apagada usa `hidden: true`. Los disparadores admiten `notify`, `pause` y `none`.
- Se reutiliza el decorado del mismo narrador y crónica si coinciden ID de recurso, píxeles, tamaño y pivote. Cambiar posición, giro o escala de instancia no crea versiones. Cada encuentro guarda su propio fondo. Se generan nuevos identificadores de base de datos.
- Campos opcionales de ambiente, clima y niebla manual en `lighting`, `weather` y `map_fog`. El validador completo está en [manifest.js](../features/chronicle-detail/scenario/manifest.js).

## Instalación y pruebas

Aplicar [map_heights.sql](../sql/map_heights.sql) y luego [map_import_scenario.sql](../sql/map_import_scenario.sql) sobre la base de encuentros actualizada antes de habilitar la interfaz. Ejecutar `node tests/map-encounters/scenario.mjs` desde la raíz. Para probar en una crónica local, importar, volver a seleccionar el archivo y comprobar que el contador de nuevos sea cero. Cancelar la segunda vista previa. Mover la mesa, verificar la lámpara y su luz, separar la lámpara y volver a mover la mesa.
