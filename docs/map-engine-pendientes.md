# Mapa nuevo (map-engine): lo que falta atar

Lo que ya está hecho en el mapa nuevo pero quedó con un cabo suelto, y cómo quedó preparado para
atarlo. Se va sumando a medida que se trae cada parte de Atlas. Cuando algo se ata, se saca de acá.

Última puesta al día: 2026-12-13.

## Movimiento

Los jugadores ya frenan ante paredes y puertas cerradas durante el arrastre y al soltar. El narrador conserva el movimiento libre. Ver [Atlas Online](atlas-online.md) para el alcance de la validación local y las pruebas pendientes con dos sesiones.

| Falta | Cómo quedó listo |
|---|---|
| **Velocidades fuera de combate.** Las fichas antiguas pueden carecer de `movement.speeds`. | El movimiento en combate se calcula directamente a partir de Destreza, sus aumentos temporales y la salud. La regla general fuera de combate aún puede mostrar 7 m hasta el primer guardado de la ficha. |
| **Probar ficha → token con una ficha real.** Se probó poniéndole las velocidades a mano a un token. | El trigger `map_tokens_follow_sheet_speeds` copia `data.movement.speeds` al token cuando cambian; `map_tokens_take_sheet_speeds` las pone al sumar el token (`sql/map_tokens_movement.sql`, aplicada). |
| **La ficha no muestra sus velocidades**, solo las guarda. | `ABNSheetMovement.getMovementData()` devuelve la lista lista para dibujar. Falta el lugar en la ficha. |
| **Celeridad.** | Cada acción extra empieza su propio recorrido. El gasto de sangre se conserva hasta el próximo turno normal del personaje. |
| **Contar lo movido por turno.** Hoy cada arrastre se mide desde cero. | Atlas ya lo sabe hacer (`countPerTurn` en las reglas, `countDrop` de `DragRuler`). Acá está apagado: `MOVEMENT_RULES.countPerTurn = false`, y el estado dice `initiative: undefined` y `countTurnMove` no hace nada (`engine/atlasStore.ts`). Se prende cuando el mapa conozca los turnos del encuentro. |
| **La regla del arrastre la ve solo quien arrastra.** | `DragRuler.path()` da el camino que se muestra; Atlas lo comparte con `online/gm/moveShare.ts`. Acá ya viaja el arrastre en vivo (`onTokenDrag` / `showRemoteDrag`): falta mandar el camino por ahí. |
| **El color de la línea casi no se ve en una escena oscura.** | Está como en Atlas: debajo de la iluminación. La etiqueta con los metros sí se lee. A decidir si se sube de capa. |
| **La altura no cuenta en la distancia.** | Los tokens ya tienen `elevation`; falta pasársela a la medición. |

## Auras y mediciones

| Falta | Cómo quedó listo |
|---|---|
| **Probar que el aura se va al borrar su token**, y cómo la ve un jugador. | El store la saca con el token (`removeToken`), y en la tabla `map_measures.token_id` borra en cascada. |

## Mover y puntero láser

El menú de la manito quedó completo como en Atlas: Mover/seleccionar, Puntero láser, lazo,
Seleccionar más, Ajustar, Seleccionar todo, color y tamaño del láser. Probado: el láser propio, el
de otra pantalla llegando en vivo, y el menú.

| Falta | Cómo quedó listo |
|---|---|
| **Sin probar: soltar un token con "Ajustar" apagado.** | El interruptor cambia `selectSnap` de Atlas (`MapView.setSelectSnap`), que es lo que ya miran el arrastre y la regla (`placesFreely`, `DragRuler`). Se comprobó que el valor cambia, no el token suelto. |
| **"Ajustar" no se guarda**: vuelve a prendido al reabrir la escena. | En Atlas tampoco se guarda entre sesiones. El color y el tamaño del láser sí, en el equipo (`localStorage`, clave `abn-map-laser`, en `features/map-scene/index.js`); en Atlas van en los ajustes del narrador. |
| **El láser rápido de un jugador** (botón del medio) también corre el mapa. | Los jugadores corren el mapa con cualquier botón (`SceneTools.applyPan`). El láser en sí les funciona y se comparte (`Laser.ts`); no tienen barra, así que solo tienen el rápido. Sin probar con un jugador real. |
| **Quién ve el láser de quién.** Hoy todos ven el de todos los que están en la escena. | Cada pantalla cuenta el suyo por el canal de la escena (evento `laser` en `sceneDb.ts`); en Atlas lo reparte el narrador y puede callar el de un jugador. |

## Regla

La regla es ahora el director de Atlas entero (`MeasureRenderer`, envuelto en `engine/Measuring.ts`):
mide, conserva, dibuja las manijas de lo conservado y los anillos de Alcances. La barra quedó como
`MeasureToolBar`: Conservar (K), Visible para jugadores, Aspecto (color) y Borrar; el menú, como
`MeasureToolGroup`. El panel de una medición conservada es `engine/MeasurePanel.ts`, sobre el mismo
panel de las luces. Probado como narrador: medir, conservar regla y círculo (se guardan en
`map_measures` y llegan en vivo), abrir el panel desde la manija, cambiar el color, "Sigue al
token", "Seleccionar tokens", Alcances sobre un token, y que la vista de jugador muestra lo
conservado sin manijas.

| Falta | Cómo quedó listo |
|---|---|
| **Efectos de un área** (Fuego, Escarcha, Relámpago, Niebla, Resplandor, Sombra), en Aspecto y en el panel (`MeasureLook`). | `MeasureRenderer` recibe un `ViewPlayback` para `AreaEffects`; acá se arma sin él y las áreas quedan con su relleno liso. `measureTool.effect` ya está en el estado. Falta armar el playback y las filas del menú. |
| **"Reglas de medición…"** del menú. | En Atlas abre los ajustes de la colección (diagonales, unidades, bandas de alcance). Acá las distancias son metros reales (`diagonalRule: 'euclidean'` en `Measuring.ts`); la fila está, apagada. |
| **"En combate"** en "Distancia al mover tokens". | Solo Siempre y Nunca (`MapView.setShowsDragDistance`, guardado en el navegador: `abn-map-drag-distance`). La tercera opción mira `initiative.isActive`, que el mapa todavía no conoce. |
| **El ancho de una línea es un deslizador**, no el contador de Atlas (`Stepper`). | `MeasurePanel.width`: mismos límites (1 a `MAX_LINE_WIDTH` celdas) y también deja ese ancho en la regla. |
| **El panel de una medición es más ancho que el de Atlas.** | Con nuestra letra sus dos botones no entran en 272 px: `.atlas-measure-popover` en `map-scene.css` toma el ancho de su contenido. |
| **Sin probar:** Borrar (y deshacerlo), arrastrar y girar una medición por sus manijas, Suprimir sobre una manija, "Se detiene en los muros", "Visible para jugadores" de una sola medición vista por un jugador de verdad, el ancho de una línea, el color elegido en Aspecto, Ajustar, y "Nunca" en la distancia al mover. | Todo pasa por el código de Atlas (`MeasureHandles`, `PointedMeasures`, `RangeRings`) y por `atlasStore.ts` (`addMeasure`, `clearMeasures`, `patchObject('measures')`). Borrar no se probó porque en la escena de prueba había mediciones de Gabriel. |
| **Sin ver con el mouse: una medición que sigue a un token mientras se lo arrastra**, y cuando el token gira. | Al soltar la escribe `followTokensWithMeasures` de Atlas (`MapView.create`). Durante el arrastre, `Measuring.wrap` le da a la regla la medición ya acomodada con `followerMoves`. Comprobado en el estado y forzando `hold`, no arrastrando a mano. |
| **Un área que sigue a un token no queda centrada en él si se la empezó en su borde.** | Así es Atlas: el origen de un área se pega al centro, las esquinas o el medio de los lados de una celda (`snapAreaOrigin`), y "Sigue al token" la lleva como se dibujó. Centrada: empezarla en el centro del token, o usar un aura. |

La barra del jugador y **Ver como** ofrecen **Mover**, **Regla**, **Centrar en mi personaje** y **Ver mapa completo**. La regla es privada y temporal. Se activa con M, mide en metros incluso por tramos y con Alt permite medir sin ajuste a la grilla. V vuelve a Mover. Medir no mueve tokens, consume metros ni revela el mapa. El Narrador conserva las áreas, la edición y la opción de guardar mediciones.

Con **Mover**, un doble clic en la imagen señala el punto a toda la mesa en juego. El ankh muestra el color del jugador y el nombre de la ficha, o «Narrador» en dorado. Viaja por el canal privado de la escena y desaparece a los 2,8 segundos. Si queda fuera de la cámara, aparece en el borde con una flecha.

## Iluminación

Con Atlas 0.23.0, Mayús + clic sobre las luces permite elegir varias. Un clic en una de
las elegidas abre el panel con la cantidad. Se pueden editar, apagar o eliminar juntas,
y copiar, cortar, pegar o duplicar con Ctrl o ⌘ y C, X, V o D. El menú de clic derecho
conserva Duplicar. Las copias mantienen la posición relativa de las luces.

En Dibujar salas, el Cubo lee los píxeles del fondo para detectar el contorno de una sala.
El menú Más regula el radio, la sensibilidad de bordes, el pincel y la estabilización.
Se probó el trazado de dos salas y deshacer en un mapa sintético.

| Falta | Cómo quedó listo |
|---|---|
| **Sin probar: el efecto de cada ajuste de iluminación** en lo que ve un jugador (visión de los tokens, recordar lo explorado, actualizar al soltar, el umbral, los colores, el aspecto y el tono en la oscuridad) y "Olvidar zonas exploradas" desde la pantalla. | La pantalla es `engine/LightingSettings.ts` (lo de `LightingSettingsPanel` de Atlas) dibujada por `lighting-settings.js`; se abre desde el menú de Iluminación. Se guardan en `map_scenes.lighting_settings` (`sql/map_scenes_lighting_settings.sql`, aplicada el 2026-12-07) y `sceneDb.ts` los lee con `readSceneLighting`. Probado: abre, un interruptor y el aspecto cambian la escena y quedan guardados. El motor de luz ya leía todo de `lighting`. |
| **Aberturas** (`level-surface`). | Son de los mapas con plantas, que el mapa nuevo no tiene. |
| **Los ajustes del pincel y el cubo de las salas no se guardan al cerrar.** | En Atlas es de la escena y va en su archivo (`roomSizes`). Acá vive en `atlasStore` mientras la escena está abierta; después vuelve al que da la grilla (`roomSizesOf`). |
| **Sin probar:** pintar una sala con el pincel más grande y con Estabilización, y un muro a mano alzada con curvas. | `MapView.setRoomBrush` y `setWallDraw` solo le pasan lo elegido a Atlas (`setRoomTool`, `setLightingTool({ drawMode })`). |

## Chinchetas

Las dibuja, las arrastra y les abre el menú la pieza de Atlas (`PinRenderer`), traída entera, con
sus íconos y su nombre debajo. La herramienta de Atlas (`NotePinTool`) no se trajo: enlaza archivos
de Obsidian. En su lugar está `engine/Pins.ts` (poner, abrir, editar) y la pantalla `pin-note.js`.
Se guardan en `map_pins` (`sql/map_pins.sql`, aplicada el 2026-12-08). Probado como narrador en la
escena de prueba: poner una con P y clic, nombre, ícono y nota; se dibuja con su nombre y queda
guardada; clic la abre, arrastrarla la mueve, el menú de clic derecho, revelarla, verla y leerla en
la vista de jugadores (tecla D), y eliminarla.

**Decisión de Gabriel, distinta de Atlas (2026-12-08):** la nota es de la chincheta y del
encuentro, no un documento aparte: un texto (con Markdown) que puede nombrar documentos de la
crónica entre corchetes dobles, `[[Carta de Zarlanga]]`. Por ahora un enlace busca una Revelación
con ese título en la crónica de la escena y la abre.

| Falta | Cómo quedó listo |
|---|---|
| **Sin probar: una chincheta desde la pantalla de un jugador de verdad** (que le llegue al revelarla, que se le vaya al dejar de revelarla, que no reciba las demás). | Los permisos de `map_pins` solo le dan a un jugador las reveladas (`shown_to_players`). Como no le llega el aviso de la que deja de ver, el narrador se lo dice por el canal de la escena (`pins-hidden` en `sceneDb.ts`). Solo se probó con la vista previa del narrador. |
| **Sin probar: un enlace que sí encuentra su revelación.** La crónica de prueba no tiene revelaciones. | `openLink` en `pin-note.js` busca en `revelations` por título (sin distinguir mayúsculas) y abre con `ABNShared.revelationScreen.showForPlayer`. Probado solo el aviso de que no existe. |
| **Sin probar: que abrir el enlace le entregue la revelación a un jugador de verdad.** Decisión de Gabriel (2026-12-08): abrir el enlace desde una chincheta revelada le entrega esa revelación al jugador. `sql/map_pins_open_link.sql` está aplicada (2026-12-08); solo se comprobó que responde sin error a una chincheta que no existe. | La función `open_map_pin_link` la entrega solo si la chincheta está revelada y su nota nombra ese título; `openLink` en `pin-note.js` ya la llama, y sin ella busca entre lo que quien mira ya puede ver. Entregarla dispara el aviso de siempre de "nueva revelación". |
| **Enlazar cualquier otro documento de la crónica** (pedido de Gabriel, 2026-12-08). | Hoy solo Revelaciones. Los otros tipos que existen están en `features/shared/document-types/`: notas, recuentos, objetos (`character_objects`) y contactos. Cada uno tiene su propio acceso: hay que ver qué significa "entregar" en cada caso. |
| **Enlazar con autocompletado, guardando el id y no el título** (pedido de Gabriel, 2026-12-08): al escribir `[[` se elige el documento de una lista, y por los cables viaja solo su id, para no enlazar por nombre algo no revelado. | Hoy el enlace es el título escrito a mano: `openLink` en `pin-note.js` y `open_map_pin_link` buscan por título, y la función comprueba que la nota lo nombre. Con ids, la nota guardaría algo como `[[rev:<id>|Carta de Zarlanga]]` y la función recibiría el id; un título repetido o cambiado dejaría de ser un problema. |
| **Adaptar los íconos a la modernidad y al Mundo de Tinieblas** (pedido de Gabriel, 2026-12-08). Vale para las chinchetas y para los sellos del lápiz: son los mismos. | Hoy son los 76 íconos de pines de Atlas, de fantasía (`PIN_ICON_GROUPS`, `PIN_ICON_PATHS`). Ver también "Revisar los símbolos del sello" en Lápiz. |
| **Lo que ve un jugador cuenta solo la niebla.** En Atlas una chincheta revelada se ve donde los jugadores ven el mapa (niebla y visión de sus tokens). | `Pins.ts` le da a `setPlayerSight` lo que la niebla no tapa (`getCommittedCoverage`). Falta sumarle lo que ven los tokens con la iluminación dinámica. |
| **Distancia a la que se ve cada chincheta** (decisión de Gabriel, 2026-12-08, distinta de Atlas). Cada chincheta define desde qué distancia se la ve: un post-it en una computadora, de cerca; un cartel de "Bienvenidos a Castelar", desde lejos. La distancia decide cuándo se ve el ícono, y por lo tanto quién la ve: un jugador ve una chincheta revelada solo si alguno de sus tokens está a esa distancia. Al abrirla, lo que enlaza se le revela solo al personaje de quien la abrió, y en la misma ventana elige a mano si lo comparte y con qué PJs de la crónica; nada se comparte solo. Más adelante: un botón para llevarse algunas cosas (la chincheta desaparece para los demás, sin aviso). Detalles (decision-6): se mide desde el centro del token; los tokens ocultos de un PJ cuentan; el editor propone 10 m; filtra la base; una chincheta que no se ve no se puede abrir. | La distancia va en metros (1 unidad = 1,5 m, sin grilla: ver `CLAUDE.md`). Hoy la chincheta revelada se ve en todo el mapa salvo donde tapa la niebla. Se suma a la fila anterior (niebla y visión) y a ABN-29; el revelado de bloques es de Entidades de la crónica (ABN-38). |
| **"Ajustar"** del menú de la herramienta. | Está en el menú sin conectar. Una chincheta se pone donde se hace clic, sin grilla. |
| **Escaleras.** | Unen pisos, que el mapa nuevo no tiene: se sacaron del menú. |
| **Mover una chincheta no se deshace.** | Las chinchetas no están en el historial de la escena (`UNDO_DEPTHS`). En Atlas, sí. |
| **Vista previa de la nota** al pasar con Ctrl, **duplicar** y **renombrar** desde el menú. | En Atlas salen de `pinActions`, atado a Obsidian. Acá el menú es `atlas-shims/pixi/pinMenu.ts`: abrir, editar, revelar, mostrar nombre y eliminar. |
| **Sin revisar:** la pantalla de la nota que se lee quedó más angosta después de la última prueba, y el color del ícono en el título. | `.map-scene__pin-modal--read` en `map-scene.css`. |

## Niebla

La barra quedó como en Atlas: el tamaño del pincel es un botón con un punto que crece y abre su
deslizador (en casillas), y el menú de los tres puntos tiene el aspecto de la niebla, la opacidad
para el narrador, Ajustar, Restringir y "Ocultar todas las salas". Probado como narrador: el punto
y su deslizador, que se apaga con otra forma, la opacidad, los dos interruptores, ocultar salas
(con deshacer), y la textura dibujada, guardada y llegando en vivo desde otra pantalla.

**Decisión de Gabriel, distinta de Atlas (2026-12-07):** el aspecto es "Lisa / Textura", y en vez
de elegir una imagen propia hay seis texturas ya listas (humo, nubes, bruma, pergamino, cemento,
tinieblas), siempre en mosaico. La columna `map_scenes.fog_look` está aplicada
(`sql/map_scenes_fog_look.sql`) y guarda `texture:<nombre>` en el formato de Atlas.

| Falta | Cómo quedó listo |
|---|---|
| **Revisar las texturas.** Están hechas por código, como primera prueba. | Son `images/map-fog/<nombre>.jpg` (512 px, encajan en mosaico); las genera `map-engine/scripts/fog_textures.py`. Cambiar una es pisar su archivo; sumar otra, agregarla a `FOG_TEXTURES` (`features/map-scene/index.js`) y a la fila `fog.texture` del catálogo. |
| **Subir una imagen propia para la niebla, y estirarla sobre el mapa.** Atlas lo tiene; acá se sacó. | El motor ya lee cualquier dirección (`fogPictureUrl` en `MapView`) y el formato guardado admite `fit: "stretch"`. Falta la fila del menú y la subida (`uploadImage` en `index.js` ya sirve). |
| **Sin probar: cómo ve la textura un jugador.** | La lee de la misma columna y por el mismo aviso que el narrador (`applySceneRow` en `sceneDb.ts`). |
| **Elegir el borde de la niebla.** Hoy es fijo: el de arranque de Atlas, agrietado y de 15 píxeles del mapa. | En Atlas es un ajuste del narrador ("Borde de la niebla": Suave / Agrietado y hasta dónde llega, de 0 a 300), para él y sus jugadores. Acá se lo da `SceneTools.ts` con `fog.setEdge(DEFAULT_FOG_EDGE)`; `readFogEdge` de Atlas ya lee uno guardado. Falta dónde elegirlo y guardarlo. |
| **Sin probar: qué cambian "Ajustar" y "Restringir" al pintar.** | Cambian `fogSnap` y `fogConstrain` de Atlas (`MapView.setFogSnap`, `setFogConstrain`), que es lo que mira su código de niebla. Se comprobó que el valor cambia, no el trazo. No se guardan entre sesiones, como en Atlas. |
| **La opacidad de la niebla del narrador** queda en el equipo, no en la escena. | Como en Atlas (`localStorage`, clave `abn-map-fog-opacity`). |
| **Las formas Casillas y Sala no se apagan** en un mapa sin grilla o sin muros. | En Atlas quedan apagadas con su motivo ("Este mapa no tiene grilla / muros"). `MapView.hasRoomWalls` ya lo dice para los muros; "Ocultar todas las salas" sí se apaga. |
| **El pincel de "Explorado"** sigue con el deslizador a la vista. | En Atlas esa barra no usa el botón del punto; quedó como estaba. |

## Lápiz (dibujos y textos)

La tabla `map_annotations` está aplicada (`sql/map_annotations.sql`). Probado como narrador: lápiz,
línea con flecha, rectángulo, elipse, texto, sello, casillas, goma, elegir, mover, menú, color,
suprimir, deshacer y volver a abrir la escena.

| Falta | Cómo quedó listo |
|---|---|
| **Revisar las fuentes de los textos.** Las de Atlas (Medieval, Ciencia ficción, Monoespaciada) no están: el texto sale con la letra del equipo. A decidir también si son esas u otras de la aplicación. | El texto ya guarda la fuente de Atlas (`Atlas Fantaisie Artistique`, `Atlas Oxanium`, `Atlas Courier Prime`). Faltan los `@font-face` de `styles/main.scss` de Atlas y sus `.ttf` (`src/app/assets/fonts/`): `scripts/lift_atlas.py` hoy no copia archivos que no sean código o estilos. |
| **Revisar los símbolos del sello.** Hoy son los 76 íconos de pines de Atlas, con sus grupos y nombres (Marcas, etc.), pensados para fantasía. | Salen de `PIN_ICON_GROUPS` y `PIN_ICON_PATHS` de Atlas por `MapView.stampIcons`; el menú los arma `barMenu` en `features/map-scene/index.js`. A revisar junto con las fuentes: cuáles sirven para la crónica y si se suman propios. |
| **Lo dibujado casi no se ve en la parte oscura del mapa**, tampoco para el narrador. | Está como en Atlas: debajo de la iluminación, que lo ilumina como al piso (`MAP_LAYER_Z.annotations`, `Drawing.place`). Es lo mismo que pasa con la línea del arrastre. A decidir junto con esa. |
| **Sin probar: cómo lo ve un jugador**, y que un dibujo llegue en vivo a otra pantalla. | Los jugadores leen la tabla y reciben los avisos (`sceneDb.ts`); lo oculto (`hidden`) no se les dibuja (`audience.showsPlayers` en `Drawing.ts`). Ojo: lo oculto igual les llega, solo no se dibuja; si importa, el permiso de lectura de `map_annotations` tiene que mirar `data->>'hidden'`. |
| **Los jugadores no dibujan.** | Los permisos de escritura son del narrador, y `Drawing.works()` pide `canEdit`. |
| **Copiar y pegar dibujos con el teclado**, y duplicar dibujos y tokens juntos. | `insertMapObjects` y `duplicateMapObjects` de `atlasStore.ts` ya copian dibujos y textos (el menú "Duplicar" los usa); los tokens quedan afuera, y Ctrl+C / Ctrl+V siguen siendo solo de tokens (`TokenClipboard.ts`). |
| **Arrastrar tokens y dibujos elegidos juntos tomándolos de un dibujo.** | Tomándolos de un token ya van juntos (`dragAlong` en `Drawing.onPress`). Al revés falta pasarle `dragTokens` a `AnnotationsRenderer`. |
| **Una manija de un dibujo que cae sobre un token.** | El token toma el clic antes (`Drawing.onPress` mira las manijas primero, pero el arrastre del token también arranca). Sin probar. |
| **Filas del menú lado a lado.** En Atlas "Agrupar / Desagrupar" y "Traer al frente / Enviar al fondo" van de a dos por fila. | Acá cada una es una fila (`atlas-shims/selection/selectionMenu.tsx`): el menú de la pantalla no dibuja filas partidas. |
| **Sin probar:** agrupar, bloquear, girar y cambiar de tamaño por las manijas, la línea punto a punto, el relleno, y "Borrar → Todo en este mapa". | Es todo código de Atlas sin tocar (`AnnotationsRenderer`); faltó la prueba. |

## Partida y fichas

**En juego** permite abrir la mesa sobre la hoja. La iniciativa tiene su propio ciclo. Cada PJ queda vinculado por el identificador de su ficha, aunque haya varias copias del token. Los PNJ de Mundo y las copias de arquetipos participan por separado. Objetos y decorados no participan. Al colocar, ocultar, mostrar o retirar tokens se actualiza la lista de participantes en `encounters.data.instances`. La ficha envía su iniciativa directamente al encuentro activo. El resultado 0 es válido. La notificación de tirada sigue su recorrido habitual.

Los PJ siempre están en iniciativa. Cada PNJ nuevo queda fuera hasta que el narrador hace clic derecho en su token y elige **Agregar**. En combate iniciado puede elegir **Tirar iniciativa** o **Al final** (0, detrás de los empates). **Seguir en iniciativa** aparece al entrar. Los seguidores acompañan a su líder. **Remover** retira al PNJ y su rama de la lista y avanza si les tocaba actuar. El token conserva sus datos, visibilidad y efectos. La selección de participantes se mantiene al volver a exploración.

El panel flotante muestra la salud del personaje propio y de los participantes que controla el narrador. El puntero sobre una fila atenúa el mapa y destaca el token, y el clic en la identidad centra la cámara local sin cambiar el zoom. El aro y la flecha del turno comparten el color de la fila activa. Para Celeridad se sigue al personaje de origen. No se marca ni se centra un token fuera de la visión del jugador.

La flecha abre acciones del narrador en vez de repetir la ficha. Permite ocultar o mostrar el token y tirar por un PNJ pendiente. La flecha a la derecha de la ronda inicia el combate y avanza el turno incluso con la lista plegada. El dado permite tirar por los PNJ pendientes. Las tiradas de los PJ siguen saliendo de sus hojas. Los datos de ficha se consultan por separado. La vista de jugador y la previsualización ocultan a los participantes ocultos y sus acciones adicionales. El narrador puede corregir resultados, tirar por los PNJ pendientes, iniciar combate, pasar de turno y reiniciar la iniciativa. Los participantes con iniciativa y en condiciones de actuar siguen el mismo orden, visibles u ocultos. Ocultar o revelar conserva la tirada, el turno y la ronda. Si actúa alguien oculto, el jugador ve la ronda sin una fila activa. Las acciones de Celeridad caducan al cambiar la ronda. Reiniciar conserva los tokens y sus fichas.

### Movimiento en combate

Al seleccionar al participante activo se ven dos radios con los metros que le quedan. El verde llega hasta la mitad del máximo de carrera y el naranja hasta el máximo. Desde Herido desaparece el verde y se usan 7, 3, 1 y 0 m según el nivel. Cada vez que se suelta el token se suma un tramo hasta la casilla de destino. Corregir el puntero antes de soltarlo es gratis. Si una pared obliga a doblar, se descuenta el recorrido hasta el giro y los radios restantes se centran ahí. Tanto **Acción utilizada** como **Velocidad superada** son avisos informativos. Se mantienen las reglas de paredes y de turno.

El jugador y el narrador tienen la barra del PJ con la distancia y la opción de deshacer. Los demás jugadores solo ven el aviso si ven al PJ. El recorrido, los radios y los avisos de un PNJ quedan reservados al narrador, incluso si delega el control. Las invocaciones tienen su propia acción y comparten la ayuda con su controlador.

Cuando el narrador desplaza al PJ, se conserva el gasto y se fija un nuevo punto de retorno. La base guarda solo el último recorrido de cada encuentro en `map_combat.turn_travel`. La acción se identifica por `moveTurnId` y la lectura se filtra en `map_turn_travel`.

### Resistencia y salud desde la iniciativa

En la fila de un PNJ, **Resistir** usa Resistencia a dificultad 6. Si tiene Fortaleza, se elige entre sumar la disciplina o tirar sólo Fortaleza. Se usa el conteo de la hoja. Las tiradas de los personajes visibles en juego generan la notificación habitual. Las de ocultos y preparación sólo se muestran en la pantalla del narrador. Los PJ siguen tirando desde su hoja.

El narrador puede **Aplicar daño** y **Curar** por tipo y cantidad, sin objetivo de ataque ni automatismos. El ajuste manual no gasta sangre. El PJ guarda los siete casilleros de su hoja, el PNJ de Mundo usa sus propiedades y cada copia de arquetipo conserva su propia salud. Para datos anteriores sin desglose, cada casillero perdido se cuenta como contundente. La revisión de salud evita que una hoja abierta sobrescriba un ajuste nuevo con el autoguardado.

### Exploración y combate

Al poner una escena en juego se explora por **rondas simultáneas**. El narrador cambia de modo desde la cabecera. En **Combate**, el movimiento espera a que se inicie la iniciativa con la flecha. Volver a **Exploración** pide confirmación, limpia los resultados de iniciativa y las acciones extra y abre la primera ronda simultánea. Se conservan posiciones, salud y efectos.

En exploración hay **un check por PJ principal**, con todos sus seguidores debajo. Cada token tiene su propio recorrido. Si Selene agota sus metros, todavía puede mover a su ghoul. **Terminar turno**, incluso con el ghoul seleccionado, cierra todo el grupo. El cierre también es automático cuando todos sus integrantes agotan sus recorridos. Los PNJ independientes se mueven a criterio del narrador y no cuentan para avanzar la ronda.

En exploración, la visión, las luces del token y la memoria del mapa permanecen en la última posición confirmada durante el arrastre, incluso en otras pantallas. Al soltar, la mesa guarda el destino y los metros juntos. Recién entonces se revela lo que se ve desde la casilla de llegada. Volver requiere otro movimiento.

El área verde indica hasta dónde se mantiene la acción. En naranja se puede seguir moviendo, pero ese token ya no puede pedir abrir una puerta. Pedir la apertura no gasta la acción. Al llegar al límite se frena al jugador. El narrador puede reubicar tokens libremente. Celeridad permite pasar al recorrido extra del mismo personaje sin renovar el gasto de sangre. El cupo se renueva al comenzar la ronda simultánea siguiente.

La última marca abre la ronda siguiente para todos. Si alguien se desconecta, el narrador puede marcar su turno y también reabrirlo mientras la ronda siga en curso. Los PJ visibles incorporados durante una ronda participan desde ese momento. Los metros y el cierre se guardan en el encuentro y se recuperan al recargar.

### Pausa y descubrimientos

El botón junto a la ronda pausa o reanuda la exploración con la iniciativa plegada o abierta. Mientras dura la pausa se bloquean los movimientos de los jugadores, los pedidos de puerta, el cierre de grupos y el paso a la siguiente acción de Celeridad. El narrador puede reubicar tokens. Continuar conserva los metros, las acciones y la ronda.

Con clic derecho sobre un PNJ o una copia de arquetipo, elegir **Al ser descubierto**. En una chincheta, elegir **Al ver este punto**. Si la tapa un token, usar la herramienta Chincheta (P). Cada objeto admite **Nada**, **Avisar al Narrador** o **Avisar y pausar**. La opción inicial es Nada. El disparador se consume una vez por encuentro para toda la mesa. **Volver a activar** lo habilita de nuevo, incluso si sigue a la vista.

El cliente de cada jugador evalúa lo que ve ahora con sus personajes y seguidores. Cuentan las posiciones confirmadas y los cambios de iluminación o visibilidad. La memoria del mapa, el arrastre y la vista previa del narrador quedan fuera. Con iluminación desactivada, los puntos sin niebla ya son visibles. Las chinchetas mantienen su estado de publicación independiente. Para una chincheta privada se comparte la posición del disparador, sin el nombre ni la nota.

El aviso identifica al grupo y permite centrar el mapa, dejar la exploración en pausa, continuar o pasar a combate. Al elegir **Dejar en pausa**, el aviso se cierra y la iniciativa indica **En pausa**. Desde ahí el narrador puede reanudar con ▶ o elegir **Combate** en el selector. La pausa manual solo se indica en la barra. Un movimiento confirmado antes de recibirlo conserva su resultado, incluso si se hizo en otra ventana.

### Memoria individual

Aplicar `sql/map_explored.sql` después de `sql/map_scenes.sql` y antes de publicar el motor. La máscara común anterior queda conservada en `map_explored` y solo la puede consultar el narrador. No se puede distinguir qué parte descubrió cada jugador.

Con iluminación dinámica y memoria activas, cada cuenta recuerda en `map_player_explored` las zonas vistas por sus PJ y los seguidores visibles que controla con visión habilitada. Perder el control de un seguidor conserva lo ya descubierto. Los personajes ajenos que queden fuera de vista no aparecen en las áreas recordadas.

El ojo de la barra o la tecla **D** abre **Ver como**. Toma el PJ seleccionado, el último que se consultó o el primer PJ visible de la escena. Se puede cambiar de personaje sin mover la cámara. La previsualización usa la visión de las fichas de esa cuenta y sus seguidores, con su memoria personal y las revelaciones manuales. La X, Esc o D devuelven las herramientas al narrador. Sin PJ visibles se mantiene la vista general.

El pincel del narrador y **Marcar todo como explorado** actúan sobre `map_revealed`. Solo se comparte esa capa manual. Al borrar una zona pintada se conserva lo que cada jugador descubrió por sí mismo.

## Biblioteca de recursos

En la crónica, solo el narrador ve Encuentros con Listado, Arquetipos y Decorados. La ficha del jugador muestra el encuentro en juego en su encabezado y lo despliega sobre la hoja. El gestor usa la crónica y el usuario del panel. Los arquetipos siguen siendo propios del usuario o del sistema.

El botón Recursos y el atajo A abren la biblioteca del narrador. Tiene búsqueda por nombre o etiqueta, selección múltiple y colocación en casillas libres alrededor del centro de la vista.
En instalaciones existentes, ejecutar `alter table public.map_tokens add column if not exists resource jsonb` de [map_scenes.sql](../sql/map_scenes.sql). La consulta de Mundo necesita `chronicle_entities`.
Los PJ, PNJ y objetos que ya están en el mapa se muestran deshabilitados. Los arquetipos y los decorados se pueden repetir.
Las altas, las subidas y la edición de nombres, imágenes y estadísticas se hacen en la crónica.
El narrador puede colocar tokens ocultos desde el inicio y revelarlos durante la partida.
Se descartan los grupos y las formaciones guardadas de Atlas.

- **PJ.** El token mantiene el vínculo con la ficha.
- **PNJ de Mundo.** Se busca por nombre. El token conserva el identificador de la entidad, igual que los objetos.
  **Pendiente en Mundo.** Solo si el PNJ no tiene ninguna estadística cargada, el
  narrador puede copiar las de un arquetipo desde Mundo. Los valores pasan a ser propios y
  editables. No se guarda un vínculo con el arquetipo. Editarlo o borrarlo después no afecta
  al PNJ. Si ya hay una sola estadística, la copia queda deshabilitada, incluso para completar
  campos vacíos.
- **Arquetipo genérico.** Elegir Policía × 3 crea tres instancias numeradas con salud independiente
  en el encuentro, sin crear entidades en Mundo. Cada token guarda una copia de los grupos de estadísticas, salud y salud máxima. El panel usa estos datos para salud e iniciativa.

### Decorados

Desde Crónica → Encuentros → Decorados se suben las imágenes. El editor permite ajustar los bordes a mano o quitar solo los márgenes completamente transparentes. Al recortar un decorado existente se crea una copia en PNG y se conservan el original y las imágenes de los mapas anteriores. Al subir uno nuevo, solo se guarda el resultado elegido.

Al subir o recortar una imagen se guarda su silueta en `encounter_design_assets.silhouette` junto con la relación de aspecto. Se analiza una muestra de hasta 192 px de lado, con un umbral alfa de 64/255 (o el máximo disponible si es menor), hasta cuatro contornos de 24 vértices cada uno y coordenadas normalizadas. Pueden perderse detalles pequeños. Si el recurso es anterior a la migración, la biblioteca calcula la silueta al colocarlo. Cada copia guarda sus contornos en `map_tokens.resource`.

Antes de desplegar, aplicar `sql/encounter_asset_silhouette.sql` y ejecutar `npm run build` en `map-engine` para generar también `dist/abn-decor.js`.

En la mesa, Recursos → Decorados reúne las categorías `decor` y `prop` de `encounter_design_assets`. Al subir o editar se puede indicar el lado mayor en metros (`length_meters`). La medida corresponde a la silueta visible, sin márgenes transparentes. Al colocar una copia se convierte a casillas según la grilla actual y se respeta la proporción original. Sin medida, la imagen empieza con una casilla de ancho. Editar la biblioteca no modifica las copias ya colocadas. Los recortes heredan la medida del formulario. El narrador la arrastra libremente por debajo de los personajes. Con Mayús y arrastre puede girarla.

El clic derecho permite ajustar el ancho de a ¼ de casilla, girar de a 15°, ocultar, bloquear la posición, duplicar y eliminar. El submenú Bloquea permite marcar Paso, Visión y Luz de forma independiente. Los tres empiezan apagados. Los bloqueos y la selección siguen la silueta al mover, girar o cambiar el tamaño del decorado. Las copias anteriores sin silueta conservan el rectángulo hasta que se vuelvan a colocar desde la biblioteca. Al ocultar la copia se suspenden sus bloqueos hasta volver a mostrarla.

La configuración queda en `map_tokens.resource`. El motor usa los contornos para movimiento, pedidos de puerta, luz y visión. No se crean filas en `map_walls`. Para probar las ocho combinaciones, ejecutar `node scripts/decor.mjs` desde `map-engine`.

### Tiradas

Las tiradas se hacen desde la hoja. El mapa solo recibe la notificación del resultado.
Quedan fuera la bandeja de dados y las tiradas de tablas de Atlas.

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
| **Aplicar y probar en Supabase** `sql/map_grid_scale.sql` (metros por casilla), `sql/map_grid_opacity.sql` (visibilidad) y `sql/map_encounters.sql` después de `sql/map_scenes.sql` y `encounter_bridge.sql`, antes de publicar el cliente. | Mesa crea juntos un encuentro y una escena. El encuentro controla el acceso. Los enlaces de la ficha también resuelven la escena por `encounter_id`. Los encuentros sin escena quedan fuera de la aplicación y se conservan sus datos y archivos. Ver [pruebas y permisos](../tests/map-encounters/README.md). |
| **Participantes e iniciativa.** | Después de `sql/map_encounters.sql` y `sql/map_tokens_vision_light.sql`, aplicar `sql/map_initiative.sql` y luego `sql/map_health.sql` y `sql/map_movement.sql` antes de publicar el cliente. La mesa local ya usa esta versión. |
| **La regla "sin grilla en la lógica" de `CLAUDE.md`.** Los tokens se ajustan a la grilla al soltarlos, como en Atlas. | A revisar: o se cambia la regla para el mapa nuevo, o se apaga el ajuste. |
