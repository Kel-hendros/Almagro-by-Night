# Atlas Online en el mapa de encuentros

Revisión del 12 de diciembre de 2026 sobre ABN `b94335c` y [Atlas 0.23.0, código de Online](https://github.com/atlas-vtt/atlas-vtt/tree/601aa3d3def9c4282959ff7f1a2d078655002c16/src/app/online). Se revisaron los módulos del narrador, el protocolo y el movimiento disponibles en el repositorio. No se probó el servicio alojado.

**Estado de la integración**. El [motor de movimiento](../map-engine/src/engine/tokenMovement.ts) limita cada tramo del arrastre de jugadores antes de actualizar el dibujo, la regla, la visión y las coordenadas compartidas. Al soltar el token comprueba qué centros de la grilla puede alcanzar. El narrador puede atravesar las paredes, también al previsualizar la vista de jugadores.

El bloqueo se aplica en el cliente con la última geometría recibida, incluso con iluminación desactivada o grilla al 0 %. El servidor sigue comprobando el acceso y la propiedad del token. Por decisión de la mesa se conserva el envío actual de datos. La validación de recorridos en el servidor y el filtrado de datos en origen quedan fuera de esta entrega.

## Bloqueos de un muro

Con **Iluminación → Dibujar muros**, hacer clic derecho en la selección y entrar en **Bloquea**. Cada casilla cambia solo esa propiedad. Un guion indica valores distintos entre los tramos y el primer clic activa el bloqueo para todos. Se puede deshacer cada cambio.

| Ejemplo | Paso | Visión | Luz |
|---|---|---|---|
| Pared común | Sí | Sí | Sí |
| Barrotes o ventana | Sí | No | No |
| Cortina opaca | No | Sí | Sí |

Una puerta se cruza al abrirla. Cambiar el paso de un grupo de muros deja las puertas intactas. Un tramo con solo **Paso** comparte el ícono de ventana. Sin casillas sigue siendo editable.

Antes de usar esta versión, aplicar [map_walls_lights_details.sql](../sql/map_walls_lights_details.sql) también en instalaciones existentes. El campo `passable` de `map_walls` permite cruzar el muro y vale `false` por defecto. El campo `blocks` conserva los valores ópticos de Atlas.

## Pedir que se abra una puerta

Con el encuentro en juego, el jugador hace clic en el ícono de una puerta común cerrada que su personaje tiene a mano. Se usa la visión actual, la niebla y la distancia al tramo desde el borde del token (hasta 1,5 casillas). Si hay varios PJ propios se elige el más cercano. No se distingue desde el jugador si tiene llave. Las puertas secretas y las ventanas quedan fuera.

El narrador ve un **!** sobre el ícono de cada puerta con un pedido pendiente. Si hay varios pedidos en la misma puerta, la marca indica cuántos hay. Cuando la puerta queda fuera de vista, la marca se apoya en el borde y al pulsarla se centra la cámara. Al tocar la marca aparece el nombre del primer PJ con las acciones **Rechazar** y **Abrir**. Escape o un clic afuera cierra la tarjeta y conserva el pedido. Rechazar da paso al siguiente PJ. Ante una cerradura el botón dice **Destrabar y abrir**. La apertura se guarda como un único cambio del muro que puede deshacerse. La llave o cualquier tirada se resuelven en la mesa.

Los [pedidos](../map-engine/src/engine/doorRequests.ts) usan el canal privado de la escena. El jugador renueva cada pedido cada 25 segundos. El narrador retira la marca tras 90 segundos sin recibir una renovación. Los pedidos también se retiran al alejarse, perder el token, salir del encuentro o abrirse la puerta. El jugador recibe la confirmación de apertura cuando se sincroniza el muro. Las solicitudes son transitorias y requieren que el narrador esté conectado. Se usa la propiedad de las fichas del cliente para elegir al PJ. El permiso para guardar los muros sigue en Supabase.

## La puerta del cuarto cerrado

En una escena de 300 × 300 px, el PJ arranca en (50, 150) y el cursor salta a (250, 150). Una pared vertical en x = 150 separa al personaje del punto (280, 150). Con el cursor como origen de visión, ese punto se ve en todos los casos. Usando el recorrido de Atlas antes de calcular la visión, obtuvimos lo siguiente.

| Obstáculo | Posición final del centro | ¿Ve el interior? |
|---|---:|---|
| Pared, puerta cerrada, trabada o secreta cerrada | x = 145,5 | No |
| Ventana | x = 145,5 | Sí |
| Puerta abierta | x = 250 | Sí |

El margen depende del mapa. Atlas calcula el contacto con el **centro** del token y el grosor efectivo del muro. El dibujo puede sobresalir. No usa el radio completo de la miniatura para determinar si cabe en un pasillo. También probamos el deslizamiento en diagonal y un rodeo válido de tres tramos cuyo atajo recto cruza una pared.

[Prueba reproducible](../map-engine/scripts/atlas-online.mjs) desde `map-engine`, con las dependencias del motor instaladas. Para comparar contra otro checkout de Atlas se puede pasar su ruta como argumento.

```sh
node scripts/atlas-online.mjs
```

La prueba usa nuestro [adaptador de paredes](../map-engine/src/engine/wallSegments.ts) y la visión que ya está en el motor. Calcula línea de visión geométrica. No simula la interfaz, la persistencia de la niebla ni dos navegadores. En una copia temporal, sumar `online/movement/movementWalls.ts` y `online/movement/wallCollision.ts` a [las entradas](../map-engine/scripts/atlas-entries.txt) y ejecutar [el importador](../map-engine/scripts/lift_atlas.py) agregó solo esos dos archivos (803 → 805), sin paquetes nuevos. Pasaron `npm run typecheck` y la misma prueba sin argumento usando la copia importada. Mantener `src/atlas` generado.

## Comparación y propuestas de la revisión inicial

| Tema | Atlas Online | Decisión propuesta para ABN |
|---|---|---|
| Identidad y control | El narrador verifica escena, token compartido, dueño, pausa y turno en `gm/moveCheck.ts`. | Conservar [el rol de escena y la función de movimiento](../sql/map_scenes.sql) y [las fichas propias](../map-engine/src/engine/sceneDb.ts). Un jugador accede al encuentro en juego y puede controlar varios PJ propios. |
| Paredes | `movementWalls` sella uniones pequeñas. `movePath` detecta el primer choque y desliza por la pared. `reaches` comprueba un tramo. `gm/FloorShare.ts` activa estas paredes con la iluminación dinámica. | Aplicar las paredes dibujadas también con iluminación apagada y grilla invisible. Dejar pasar por puertas abiertas. En Atlas también frenan los muros bajos, unidireccionales en ambos sentidos y los de solo luz o vista. Revisar esos tipos en mapas existentes antes de adoptar esa regla. |
| Arrastre | `gm/playerDrags.ts` parte de la última posición aceptada. `gm/playerMoves.ts` y `dropPlace` comprueban destino, bordes y ajuste a la grilla. | Adaptar el recorrido al [arrastre local](../map-engine/src/engine/TokenLayer.ts), a la [vista remota](../map-engine/src/engine/MapView.ts) y a la confirmación en Supabase. El cliente anticipa el resultado. La base decide qué posición persiste. |
| Puertas | [PlayerDoorAsks](https://github.com/atlas-vtt/atlas-vtt/blob/601aa3d3def9c4282959ff7f1a2d078655002c16/src/app/online/gm/doors/PlayerDoorAsks.ts) permite pedir apertura de una puerta común cerrada a distancia de radio del token más 1,5 casillas del segmento. Aceptar también quita la traba. | El jugador puede pedir apertura cerca de una puerta conocida. El narrador conserva el control. El narrador decide si la llave sirve y cuándo destrabar. Una secreta cerrada se comporta como pared, sin icono, pedido ni mensaje especial. Esto difiere de la [interacción directa del mapa viejo](ENCOUNTER_VISIBILITY_RULES.md). |
| Visión | `gm/floorEyes.ts` distingue visión propia y compartida. `gm/scenePicture.ts` y `gm/TokenShare.ts` envían una selección de tokens con identificadores de sesión. | Partir de visión propia. Separar quién aporta visión de quién puede actuar. Hoy `MapView.seesFor` depende de `canMove`. Si se agrega ahí el turno, el jugador perdería la vista al terminarlo. Revisar también la [memoria explorada por escena](../sql/map_explored.sql) para evitar compartir descubrimientos privados. |
| Iniciativa y ficha | `gm/turnShare.ts` permite restringir a los participantes en combate. `gm/playerTurnMoves.ts` cuenta el desplazamiento. | Usar [la iniciativa del encuentro](../features/map-scene/encounter.js) y [el vínculo con la ficha](../features/active-character-sheet/encounter-bridge.js). Resolver la instancia activa y la original en acciones extra de Celeridad. Mantener exploración libre fuera del combate y recuperar después poderes y gasto de movimiento en metros desde la ficha. |
| Otras herramientas | `gm/playerMeasures.ts`, `gm/playerDrawings.ts` y `gm/moveShare.ts` separan autores y destinatarios. | Más adelante, medición personal, recorrido compartido y marcas con permisos propios. Las [chinchetas](../sql/map_pins.sql) ya tienen revelación explícita. Falta combinarla con niebla y visión del PJ. Siguen fuera dados, tablas, grupos y un segundo sistema de fichas. |

## Hallazgos de la revisión inicial

**Información durante el arrastre.** [MapView](../map-engine/src/engine/MapView.ts) entrega las coordenadas locales y remotas a `lighting.hold`. [Lighting](../map-engine/src/engine/Lighting.ts) puede grabar lo explorado antes de soltar. Por eso la colisión se calcula antes de emitir las coordenadas. Se corrigió también la visibilidad de los tokens que el narrador oculta cuando la iluminación está apagada o falla.

**Información que recibe el navegador.** Con los SQL del repositorio en PostgreSQL local en memoria, un jugador autorizado pudo leer la fila de un PNJ oculto y los campos `secret` y `locked` de una puerta. También pudo mover su PJ de (10, 15) a (25, 35) atravesando esa puerta cerrada en x = 18, entre y = 0 e y = 100. La misma prueba rechazó mover un PNJ o una ficha ajena y mover fuera de juego. Se usaron identidades simuladas y datos ficticios. No se verificó una base remota.

Hoy [sceneDb](../map-engine/src/engine/sceneDb.ts) pide las filas completas al abrir y reconectar. [Las políticas de paredes](../sql/map_walls_lights.sql) y las de tokens permiten leer según acceso a la escena. Para resguardar los secretos hay que filtrar en origen tanto la carga como las actualizaciones. Enviar al jugador una pared común en lugar de la puerta secreta, excluir tokens ocultos y depurar la iniciativa. Para PNJ que aparecen y desaparecen según la visión, hace falta calcular qué se comparte con cada jugador. Conservar el mismo criterio al reconectar y al retirar algo que antes se veía.

## Plan original de la revisión

1. **Movimiento y visión durante el arrastre (implementado en el cliente).** Aplicar `movePath` a cada tramo antes de dibujar, medir, calcular visión o emitir coordenadas. Validar también el salto final al centro de la casilla. Si la casilla queda al otro lado, elegir una alcanzable o conservar la última posición válida. Nunca grabar exploración por una posición remota sin validar.
2. **Confirmación en Supabase (opcional).** Enviar un recorrido acotado desde la posición confirmada con sus cambios de dirección. Validar identidad, escena, propiedad, visibilidad, límites y cada tramo contra las paredes vigentes, incluido el ajuste final. Evitar que la llamada anterior permita saltarse la validación. Si cambió la puerta, el turno o la posición, devolver el estado confirmado y descartar la previsualización. Comparar cliente y base con los mismos casos de geometría.
3. **Filtrado de secretos en origen (descartado por ahora).** Separar la información de narrador y jugador en lecturas, cambios en vivo y reconexiones. Verificar también el modo sin luces. Los mensajes transitorios del canal de escena no deben otorgar visión ni modificar de forma permanente la memoria.
4. **Permisos de juego.** Los pedidos de puerta ya están integrados. Quedan pausa, turnos y acciones extra. Después recuperar el uso de poderes de la ficha. Separar el permiso de mover del de medir, mirar o pedir una apertura.

**Prueba de aceptación con dos sesiones pendiente.** Un jugador arrastra rápido, en diagonal y con ajuste a la grilla contra una puerta trabada. No cruza, no ve el interior ni queda memoria de la sala. El narrador puede atravesarla y cerrarla durante un arrastre. Al abrirla el jugador pasa y conserva su posición al reconectar. Repetir con una ventana, una puerta secreta, iluminación desactivada, grilla al 0 %, un rodeo y un cambio de turno. Verificar que el otro jugador conserva su propia vista.

## Evidencia de Atlas

En una copia aislada de Atlas 0.23.0 pasaron 192 pruebas en 21 archivos de Vitest del proyecto `unit`. La selección cubrió colisiones, arrastres, ubicación final, permisos, puertas, turnos, visión, memoria, capas, medición y dibujos. Se usó `npm install --ignore-scripts` en esa copia porque `npm ci` encontró versiones de ESLint desalineadas. Son pruebas de Atlas y no certifican la integración completa en ABN.

- [Geometría y colisiones](https://github.com/atlas-vtt/atlas-vtt/tree/601aa3d3def9c4282959ff7f1a2d078655002c16/src/app/online/movement)
- [Validación de movimientos, permisos y escenas compartidas](https://github.com/atlas-vtt/atlas-vtt/tree/601aa3d3def9c4282959ff7f1a2d078655002c16/src/app/online/gm)
- [Pruebas de Online](https://github.com/atlas-vtt/atlas-vtt/tree/601aa3d3def9c4282959ff7f1a2d078655002c16/tests/unit/online)
