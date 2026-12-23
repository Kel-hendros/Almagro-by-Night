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

## Puntos de interés (POI)

El Narrador usa **POI** (P) y hace clic en el mapa para crear un punto de interés.
Puede abrir la nota con un clic, mover el POI arrastrándolo o editarlo desde el menú de clic derecho.

Al activar **Revelar a los jugadores**, **Distancia máxima** admite metros con coma o punto.
Los POI nuevos proponen 10 m. El campo vacío y los POI anteriores quedan sin límite de distancia.
Ocultar un POI conserva su valor. El radio se mide desde el centro de un personaje o seguidor
con visión del punto, según la escala de la escena. La niebla y la visión actual siguen vigentes.
Al salir de alcance desaparecen ícono y nombre, y se cierra la nota. La vista previa usa la misma regla.

El cliente guarda `revealMeters` en `map_pins.data`. El alcance limita la presentación y los avisos
de los POI revelados en la mesa. Supabase sigue entregando al jugador los POI publicados.
Los disparadores privados siguen evaluando solo el punto, sin publicar la nota.
La tecla D permite comprobar cómo se ve en la vista de jugador.
Atlas aporta el dibujo, los íconos y el menú (`PinRenderer`). La edición y la lectura están en
`engine/Pins.ts` y `pin-note.js`. Cada POI se guarda en `map_pins` (`sql/map_pins.sql`, aplicada el 2026-12-08).

Los POI y los sellos del lápiz comparten **Íconos**, **Urbano**, **Gobierno**, **Mundo de Tinieblas** e **Interior**.
Los POI también tienen **Secuencias**. Las siluetas nuevas están en `engine/poiIcons.ts`.
Se conserva el id `signpost` para Cartel. Los símbolos retirados se siguen dibujando en las
escenas guardadas y se pueden conservar al editar el POI. Verificar con `node scripts/poi-icons.mjs` desde `map-engine`.

Según la decisión del 8 de diciembre de 2026, la nota pertenece al POI y al
encuentro. Admite Markdown y enlaces a documentos de la
crónica entre corchetes dobles, `[[Carta de Zarlanga]]`. Sin Mundo instalado, un enlace busca una Revelación
con ese título en la crónica de la escena y la abre. Con Mundo (`sql/world_documents.sql`, sin aplicar en producción al
22 de diciembre de 2026), busca una ficha de Mundo con ese título: PNJ, lugar, objeto, grupo o conocimiento. Las
revelaciones anteriores son conocimientos y siguen abriendo. Las notas del Diario quedan fuera. A un jugador, abrir
el enlace desde un POI revelado lo suma como lector, solo si la ficha es de un narrador o del creador de la crónica.
Verificar con `sql/tests/map_pin_world_link.sql` en una base local.

Con Mundo, al escribir `[[` en la nota se elige la ficha de una lista (el autocompletado de Mundo,
`features/shared/world-mentions.js`) y se guarda su ID: `[[doc:UUID|Título]]`. Renombrar la ficha no rompe el enlace y dos
fichas con el mismo título no se confunden. La lista ofrece las fichas que quien escribe puede leer, sin las notas del
Diario. El enlace por ID lo abre `open_map_pin_doc`. Los enlaces escritos a mano siguen buscando por título.
Al abrir una ficha la nota del POI se cierra, porque la ficha se dibuja en una capa por debajo.

### POI con ficha de Mundo (23 de diciembre de 2026)

Decisión de Gabriel: un POI no es una ficha, es su ubicación en el mapa. No hay tipos de POI: es
siempre un punto con nombre, ícono y nota, y puede llevar enganchada **una ficha de Mundo**
(`docId` en `map_pins.data`). En el editor, «Ficha de Mundo» busca entre las fichas que el narrador
puede leer o crea ahí mismo un Objeto con el nombre escrito; el POI toma el nombre de la ficha si no
tenía uno. Las fichas no tienen ícono propio: el del POI se elige como siempre.

Quien interactúa con el POI pasa a conocer la ficha, solo esa persona (`open_map_pin_doc`, que ahora
acepta también la ficha enganchada aunque la nota no la nombre). Un jugador que abre un POI sin nota
va directo a la ficha; con nota, ve la nota y el botón de la ficha.

Un jugador abre un POI solo con un personaje suyo **al lado**: a 1,5 m o menos medidos desde el borde
de su ficha (`INTERACT_METERS` en `MapView.ts`) y sin una pared, ventana o puerta cerrada que corte el
paso entre los dos. Fuera de ese alcance el POI se ve pero no responde, sin aviso (pedido de Gabriel).
La distancia de ver sigue siendo «Distancia máxima». El narrador abre cualquiera desde donde sea.

| Falta | Cómo quedó listo |
|---|---|
| **POI como capa** del botón Capas. | Sumar el id a `MAP_LAYERS` y a `MapLayerId`, como dice «Capas del narrador». |
| **El alcance de 1,5 m solo lo mira la pantalla del jugador.** La base entrega la ficha a quien la pida desde un POI revelado, sin medir distancia; pasa lo mismo con «Distancia máxima». | Validarlo en `open_map_pin_doc` necesitaría la posición de la ficha y los muros en la base. |
| **Sin probar con un jugador de verdad en la pantalla.** Se probó en «Ver como» y, aparte, la función con un jugador de prueba en la base local. | — |
| ~~`open_map_pin_doc` nueva sin aplicar en producción.~~ Aplicada el 23 de diciembre de 2026. | — |

### El tacto: percibir lo que se tiene pegado (23 de diciembre de 2026)

Toda ficha que ve tiene además un sentido de tacto (`engine/v20Senses.ts`), sin que nadie se lo
cargue. Es un sentido de Atlas como cualquier otro (`SenseDefinition`): las paredes lo frenan, anda
sin luz y muestra el mapa en blanco y negro. Con eso, en oscuridad total se ve un disco chico
alrededor de la ficha, aparece el ícono de la puerta que se toca y se percibe a quien está pegado.
Lo que se toca queda como explorado, igual que lo que se ve.

Dos desviaciones de Atlas, a propósito:

- **El alcance se cuenta desde el borde de la ficha**, no desde el centro: al alcance se le suma el
  radio dibujado de la ficha, así el tamaño no lo cambia.
- **A otra ficha se la percibe de borde a borde**: alcanza con que su borde más cercano esté a menos
  del alcance del borde propio y sin pared en el medio (Atlas mira el centro). A esa ficha se le
  muestra la huella entera, como a las fichas propias (`spots`). Vale solo para el tacto; la vista
  normal sigue con la regla de Atlas.

Probado en local como jugador, con luz ambiente 0 y un personaje sin luz propia: el disco en blanco
y negro cortado por la pared, el ícono de una puerta a oscuras, un enemigo a 0,6 m de borde a borde
(aparece) y a 0,9 m (no aparece).

#### El sistema de sentidos de Vampiro V20

Los sentidos salen de una lista propia (`V20_SENSES`), armada como Atlas arma la de cada sistema de
juego (`sensesOf`, ids `v20-…` que no se cambian porque las fichas los guardan):

| Sentido | Qué hace | Alcance |
|---|---|---|
| Vista normal | Ve lo iluminado. Es la de Atlas (`NORMAL_SIGHT`), no va en la lista. | Sin límite, o el de la ficha |
| Tacto (`v20-touch`) | Lo pegado, sin luz, en blanco y negro. Lo tiene toda ficha que ve. | 0,8 m desde el borde |
| Ojos de la Bestia (`v20-eyes-of-the-beast`) | La penumbra cuenta como plena luz; en oscuridad total, nada. | Sin límite |
| Sentidos aumentados (`v20-heightened-senses`) | Como el tacto, más lejos. | 1,3 m desde el borde |
| Visión en la oscuridad (`v20-darkvision`) | Ve en oscuridad, en grises. | 18 m |

Cada ficha guarda los suyos en `vision.senses`, y el narrador los elige en la sección Sentidos de
«Editar token»: el alcance del tacto, y un interruptor por cada uno de los otros, con su distancia.

Probado en local como narrador: el diálogo, guardar Sentidos aumentados y Visión en la oscuridad a
5 m, y en «Ver como» el disco gris de 5 m con un enemigo adentro. Ojos de la Bestia no se probó en
pantalla (hace falta una zona en penumbra).

#### Sentidos que se encienden con una disciplina

En el menú de la ficha, «Poderes» suma dos que se prenden y apagan como Ofuscación o el Manto:
**Sentidos aumentados** (Auspex 1) y **Ojos de la Bestia** (Protean 1). Aparecen solo si el
personaje tiene la disciplina en ese nivel; el narrador puede encenderlos igual. Quedan en los
efectos del participante (`effects.senses`, por id de sentido), la pantalla se los pasa al motor
(`view.setSenses`) y el motor los suma a los que la ficha ya tiene mientras duren.

`sql/map_senses.sql` vuelve a definir `actor_levels`, `follower_powers` y `change_map_trait` de
`map_magic.sql` con eso sumado. No cambia tablas ni datos. **Hay que aplicarlo en producción antes
de subir el código**: sin eso, el poder aparece en el menú y falla al tocarlo.

Probado en local como narrador: el poder aparece con Auspex 1 y no aparece Ojos de la Bestia sin
Protean; al encenderlo, en «Ver como» el disco crece y se percibe a un enemigo a 1,1 m; al
apagarlo vuelve al tacto. No se probó como jugador, ni Ojos de la Bestia en pantalla.

#### La ficha que se percibe sin verse

Una ficha que se toca a oscuras y que ningún sentido preciso alcanza a ver se dibuja lisa y gris:
sin imagen, iniciales, color, nombre, cartel de altura ni las marcas de la mesa (número, estados).
En cuanto un sentido preciso la ve (hay luz, o Visión en la oscuridad), vuelve a dibujarse entera.
`Lighting` arma la lista (`onSensed`) y `TokenLayer.setSensed` las redibuja.

Probado en local como jugador, a oscuras y pegado a un enemigo: disco gris sin letras; con la
linterna encendida, la ficha de siempre. No se probó con retrato ni con ficha grande.

| Pendiente | Cómo quedó listo |
|---|---|
| Sentidos según quién es la ficha | Hoy se cargan a mano por ficha. Falta que una ficha nazca con los de su personaje o arquetipo (mortal: tacto 0,5 m; vampiro: 0,8 m). Los arquetipos (`templates`) hoy no dicen qué son: hay que sumarles sus sentidos. Los PJ tienen generación y disciplinas en la hoja. |
| Más sentidos por disciplina | Hoy hay dos (ver abajo). Otro se suma en tres lugares: el sentido en `V20_SENSES`, el poder en `MAP_POWERS` con `mapAction.type: "toggleSense"`, y su caso en `change_map_trait` (`sql/map_senses.sql`). |

### La ficha propia se ve a oscuras (23 de diciembre de 2026)

Un jugador siempre ve sus fichas, también paradas donde no ve el mapa. Es lo que hace Atlas con
`seenSpots` (`atlas/vision/perception.ts`): muestra solo la huella de la ficha, cortada por las
paredes. Nuestro `Lighting.ts` no le pasaba esas huellas (`spots`) al motor de luz, así que la ficha
quedaba tapada por la oscuridad. Vale igual en «Ver como». Probado en local con un personaje sin luz
propia y luz ambiente 0, comparando con la versión anterior.

### «Llevar» el objeto de un POI (23 de diciembre de 2026)

Un POI con ficha de **Objeto** tiene en el editor la casilla «Se puede llevar» (`takeable` en
`map_pins.data`), apagada por defecto: es decisión del narrador, objeto por objeto. Con otra clase de
ficha la casilla no aparece.

Al jugador que abre ese POI (con su personaje al lado, como siempre) le aparece el botón «Llevar»,
solo con el encuentro en juego. El pedido queda guardado en el encuentro (`takes` en `encounters.data`,
por POI) y el narrador lo ve en una tarjeta arriba del mapa, con «Centrar», «Rechazar» y «Aprobar».
Mientras haya un pedido sin responder:

- En exploración la mesa queda en pausa (y «Continuar» no la levanta).
- En combate no se puede salir del turno del personaje activo: avisa «Antes de pasar el turno, respondé
  el pedido de llevar».

Al aprobar, la ficha pasa a manos del personaje (`world_move`, que se la comparte a su jugador como
lector), el POI sale del mapa y los demás pedidos por ese POI quedan rechazados. A cada jugador le
llega solo su respuesta; no se anuncia quién se lo llevó. El jugador puede retirar su pedido.

Todo está en `sql/map_pin_take.sql` (función `map_pin_take` y dos disparadores nuevos, sin tocar
tablas), `features/map-scene/takes.js` y `pin-note.js`. Los avisos del narrador (descubrimientos y
pedidos) ahora se apilan en `.map-alert-stack`.

| Falta | Cómo quedó listo |
|---|---|
| **`sql/map_pin_take.sql` sin aplicar en producción.** Hasta aplicarla, «Llevar» avisa que no se pudo enviar. | Es aditiva: funciones y disparadores nuevos. |
| **Sin probar en pantalla: rechazar, retirar el pedido, dos jugadores pidiendo lo mismo y el bloqueo de turno en combate.** En pantalla se probó pedir, la pausa y aprobar, con un jugador y el narrador a la vez. El resto se probó contra la base local. | — |
| **La base no mide si el personaje está al lado** al pedir: lo mira la pantalla, igual que al abrir el POI. El narrador aprueba cada pedido, así que no se entrega nada solo. | Ver la fila del alcance de 1,5 m más arriba. |
| **Las respuestas (`takeResults`) viajan en el encuentro**, que leen todos los jugadores: la app no las muestra, pero no son secretas para quien mire los datos. | Para ocultarlas habría que sacarlas de `encounters.data` a una tabla con permisos por jugador. |
| **Un jugador que recarga justo cuando le responden no ve el aviso.** La ficha le queda compartida igual y le llega la notificación de Mundo. | `answers()` en `takes.js` solo avisa las respuestas que llegan con la pantalla abierta. |
| **En «Ver como» el botón «Llevar» se ve pero no envía.** | `offer()` en `takes.js` devuelve `preview`. |


| Falta | Cómo quedó listo |
|---|---|
| **Sin probar: un enlace que sí encuentra su revelación.** La crónica de prueba no tiene revelaciones. | `openLink` en `pin-note.js` busca en `revelations` por título (sin distinguir mayúsculas) y abre con `ABNShared.revelationScreen.showForPlayer`. Probado solo el aviso de que no existe. |
| **Sin probar: que abrir el enlace le entregue la revelación a un jugador de verdad.** Decisión de Gabriel (2026-12-08): abrir el enlace desde un POI revelado le entrega esa revelación al jugador. `sql/map_pins_open_link.sql` está aplicada (2026-12-08); solo se comprobó que responde sin error a un POI que no existe. | La función `open_map_pin_link` la entrega solo si el POI está revelado y su nota nombra ese título; `openLink` en `pin-note.js` ya la llama, y sin ella busca entre lo que quien mira ya puede ver. Entregarla dispara el aviso de siempre de "nueva revelación". |
| **Enlazar recuentos, y los objetos y contactos anteriores de la hoja.** | Con Mundo el enlace ya abre cualquier ficha de Mundo (`open_map_pin_link` en `sql/world_documents.sql`, `openLink` en `pin-note.js`). Quedan fuera los recuentos y las tablas anteriores `character_objects` y `character_contacts`, que no son fichas de Mundo. |
| **Sin probar en el mapa: elegir una ficha de la lista y abrirla como jugador.** | Como narrador está probado en local: la lista, el guardado con ID, el título vigente después de renombrar y la apertura. Los permisos del jugador están probados en `sql/tests/map_pin_world_link.sql`. |
| **Volver a la nota del POI al cerrar la ficha.** | Hoy la nota se cierra al abrir la ficha (`openLink` en `pin-note.js`). La capa de diálogos del mapa (`.map-scene__dialog-layer`, 2000) queda por encima de la ficha (`.ds-overlay`, 1100). |
| **Compartir y retirar objetos de los POI** (decisión del 8 de diciembre de 2026, `decision-6`). | Pendiente elegir con qué otros PJ compartir una revelación y retirar objetos para que desaparezcan para los demás. También queda pendiente validar en la base el alcance al abrir enlaces. |
| **Escaleras.** | Unen pisos, que el mapa nuevo no tiene: se sacaron del menú. |
| **Mover un POI no se deshace.** | Los POI no están en el historial de la escena (`UNDO_DEPTHS`). En Atlas, sí. |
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

Con clic derecho sobre un PNJ o una copia de arquetipo, elegir **Al ser descubierto**. En un POI, elegir **Al ver este POI**. Si lo tapa un token, usar la herramienta **POI** (P). Cada objeto admite **Nada**, **Avisar al Narrador** o **Avisar y pausar**. La opción inicial es Nada. El disparador se consume una vez por encuentro para toda la mesa. **Volver a activar** lo habilita de nuevo, incluso si sigue a la vista.

El cliente de cada jugador evalúa lo que ve ahora con sus personajes y seguidores. Cuentan las posiciones confirmadas y los cambios de iluminación o visibilidad. La memoria del mapa, el arrastre y la vista previa del narrador quedan fuera. Con iluminación desactivada se respetan la niebla y el alcance de los POI revelados. Los POI mantienen su estado de publicación independiente. Para un POI privado se comparte la posición del disparador, sin el nombre ni la nota.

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

## Etiquetas de muros y luces

| Falta | Cómo quedó listo |
|---|---|
| **Aplicar en Supabase** `sql/map_tags.sql` y volver a correr `sql/map_import_scenario.sql`. | Las dos son agregados. El motor solo manda `tags` cuando la pieza las tiene, así que el código puede salir antes que la columna. |
| **Las etiquetas se pierden al partir un muro para poner una ventana y al deshacer un borrado.** | Las piezas nuevas salen de `fromSegment` (`engine/atlasStore.ts`) sin copiar `tags`; al mover, editar, apagar y duplicar se conservan (`wallToRow` / `lightToRow` en `engine/sceneDb.ts`). |
| **No se ven ni se editan desde la app.** Solo por MCP y por el `.babn`. | El dato ya viaja en `MapWall.tags` y `MapLight.tags`: falta un campo en el menú del muro y en el panel de la luz. |
| **Fichas y chinchetas sin etiquetas.** | Mismo patrón: columna `tags text[]` y el filtro por etiqueta de `tools/map.ts`. |

## Capas del narrador (marcas a la vista)

Hecho el 23-12-2026, rama `feature/mapa-capas-narrador`. Botón "Capas" al final de la barra (tecla L): el botón prende o apaga todas las capas, su menú de a una. Hoy hay una sola, Luces. Oculta, las marcas de luz no se ven ni toman el puntero; las luces siguen iluminando. Con la herramienta de iluminación se ven siempre.

- **Diferencia con Atlas, a propósito:** en Atlas las marcas de luz se ven siempre que la escena tiene iluminación. Con 100 luces tapan a los tokens.
- Lo elegido se guarda en el navegador (`abn-map-layers`), aparte para "en juego" y para el resto de los estados. En juego arrancan ocultas.
- Las marcas de ventana quedaron tenues (`WINDOW_ALPHA` en `windowIcons.ts`); no son una capa.
- **Para sumar una capa** (POI, objetos por encima de los tokens de ABN-53): un id más en `MapLayerId` (`SceneTools.ts`) y en `MAP_LAYERS` (`features/map-scene/index.js`), una fila en el menú del catálogo, y que quien dibuja esa capa consulte `layerShown`. Los POI hoy no lo consultan.
- Sin hacer: mostrar las marcas solo mientras se mantiene apretada una tecla.
- Sin probar: el arranque oculto con el encuentro en juego, y que un jugador no vea cambios.

## «Ver como» deja mover fuera de «En juego»

Mientras el encuentro no está «En juego», el narrador en «Ver como» puede arrastrar las fichas del
jugador elegido (y sus seguidores) para probar paredes, puertas a la vista y luces. El arrastre usa los
topes de pared del jugador y guarda la posición de verdad, como si la moviera el narrador. «En juego»
sigue igual que antes. El permiso está en `canMove` de `features/map-scene/index.js`.

- No se hizo: pedir abrir una puerta desde «Ver como» (sigue apagado); para abrirla hay que volver al narrador.
- No se probó: una ficha de seguidor, ni la «Vista general» sin personaje elegido.
