# Mapa nuevo (map-engine): lo que falta atar

Lo que ya está hecho en el mapa nuevo pero quedó con un cabo suelto, y cómo quedó preparado para
atarlo. Se va sumando a medida que se trae cada parte de Atlas. Cuando algo se ata, se saca de acá.

Última puesta al día: 2026-12-07.

## Movimiento

| Falta | Cómo quedó listo |
|---|---|
| **Las fichas que ya existen no tienen velocidades guardadas.** Hasta que una ficha se guarde una vez, su token camina 7 m y no ofrece el submenú Movimiento. | La ficha las calcula y las guarda sola en cada guardado (`features/character-sheets/modules/movement.js` → `data.movement.speeds`). Falta decidir si se recorren las fichas una vez para llenarlas, o se espera a que cada jugador abra la suya. |
| **Probar ficha → token con una ficha real.** Se probó poniéndole las velocidades a mano a un token. | El trigger `map_tokens_follow_sheet_speeds` copia `data.movement.speeds` al token cuando cambian; `map_tokens_take_sheet_speeds` las pone al sumar el token (`sql/map_tokens_movement.sql`, aplicada). |
| **La ficha no muestra sus velocidades**, solo las guarda. | `ABNSheetMovement.getMovementData()` devuelve la lista lista para dibujar. Falta el lugar en la ficha. |
| **Celeridad no cuenta.** | La regla vive toda en `speedsFor(destreza, nivelDeSalud)` de `movement.js`: es el único lugar a tocar. El mapa no sabe de V20. |
| **Contar lo movido por turno.** Hoy cada arrastre se mide desde cero. | Atlas ya lo sabe hacer (`countPerTurn` en las reglas, `countDrop` de `DragRuler`). Acá está apagado: `MOVEMENT_RULES.countPerTurn = false`, y el estado dice `initiative: undefined` y `countTurnMove` no hace nada (`engine/atlasStore.ts`). Se prende cuando el mapa conozca los turnos del encuentro. |
| **La regla del arrastre la ve solo quien arrastra.** | `DragRuler.path()` da el camino que se muestra; Atlas lo comparte con `online/gm/moveShare.ts`. Acá ya viaja el arrastre en vivo (`onTokenDrag` / `showRemoteDrag`): falta mandar el camino por ahí. |
| **El color de la línea casi no se ve en una escena oscura.** | Está como en Atlas: debajo de la iluminación. La etiqueta con los metros sí se lee. A decidir si se sube de capa. |
| **La altura no cuenta en la distancia.** | Los tokens ya tienen `elevation`; falta pasársela a la medición. |

## Auras y mediciones

| Falta | Cómo quedó listo |
|---|---|
| **Probar que el aura se va al borrar su token**, y cómo la ve un jugador. | El store la saca con el token (`removeToken`), y en la tabla `map_measures.token_id` borra en cascada. |
| **Mediciones de la regla que quedan en el mapa.** Hoy solo se guardan auras. | La tabla `map_measures` guarda cualquier `KeptMeasure` de Atlas, no solo auras (`sql/map_measures.sql`), y `sceneDb.ts` ya las lee, las guarda y las recibe en vivo. Falta que la herramienta de medir las conserve: en `engine/Measuring.ts`, `full: () => undefined` con el comentario "Todavía no se conservan mediciones". |

## Tokens

| Falta | Cómo quedó listo |
|---|---|
| **Deshacer cambios de un token** (tamaño, altura, giro, luz). | Los cambios pasan todos por `changeTokens` de `MapView`; no entran al historial de la escena. |
| **Duplicar un token con ficha** deja dos tokens de la misma ficha. | `map_tokens.character_sheet_id` no es único, así que se guarda bien. A decidir si la copia debería quedar sin ficha. |
| **Copiar arrastrando con Alt.** | No se trajo. Duplicar y copiar/pegar ya usan las piezas de Atlas (`engine/TokenClipboard.ts`). |
| **Sin probar:** cortar, pegar en otra escena, y cómo ve un jugador el giro y la placa de altura. | El código está; faltó la prueba. |
| **Editar token: recursos y lista de sentidos.** | El diálogo se arma en `engine/TokenDialog.ts` con las funciones de Atlas; son dos secciones más. |

## Menú de clic derecho

| Falta | Cómo quedó listo |
|---|---|
| **Sin probar:** submenús dentro de submenús, y el menú de la niebla con el menú nuevo. | El código es recursivo (`openContextSubmenu` en `features/map-scene/index.js`); hoy ningún menú tiene más de un nivel. |

## Para que lo use la mesa

| Falta | Cómo quedó listo |
|---|---|
| **No hay cómo llegar al mapa nuevo desde la aplicación.** Se entra con la dirección `#map-scene?id=…`. | La ruta existe; falta el enlace y decidir desde dónde (la crónica, el encuentro). |
| **Atarlo a los encuentros** (turnos, iniciativa, la barra de la ficha). | El mapa nuevo vive aparte del encuentro viejo. De acá sale también lo de contar el movimiento por turno. |
| **Publicarlo.** | `map-engine/dist/` no se sube al repositorio y GitHub Pages no compila: hay que decidir cómo llega el compilado. |
| **Crédito de Atlas VTT (AGPL).** | `map-engine/src/atlas/UPSTREAM.md` dice de qué versión de Atlas es cada archivo. Falta mostrarlo en la aplicación. |
| **La regla "sin grilla en la lógica" de `CLAUDE.md`.** Los tokens se ajustan a la grilla al soltarlos, como en Atlas. | A revisar: o se cambia la regla para el mapa nuevo, o se apaga el ajuste. |
