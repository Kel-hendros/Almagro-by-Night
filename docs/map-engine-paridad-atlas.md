# Mapa nuevo: qué falta para empatar con Atlas VTT

Pasada del 2026-12-08, al cerrar Chinchetas. Compara la barra y las carpetas de Atlas
(`atlas-vtt/src/app`) con lo que ya está en `map-engine/` y `features/map-scene/`. Es un mapa
para decidir qué sigue, no una lista cerrada: lo de "Fuera de la barra" se miró por encima, por el
nombre de cada carpeta y sus archivos, sin leer el código.

Los cabos sueltos de cada herramienta ya hecha están en `docs/map-engine-pendientes.md`.

Cada cosa de acá tiene su tarea en Backlog.md, con la etiqueta `mapa`: ABN-1 a ABN-4 (las de "Para que
lo use la mesa") y ABN-6 a ABN-29. Las que dicen "decidir" esperan una decisión de Gabriel.

## Ya está

La barra de Atlas, en su orden, salvo los botones del final:

| Herramienta | Estado |
|---|---|
| Mover / puntero láser | Hecha. Selección con recuadro y lazo, girar, copiar, pegar, duplicar, Editar token. |
| Niebla | Hecha. Con texturas propias en vez de imagen subida (decisión de Gabriel). |
| Lápiz (dibujos, textos, sellos) | Hecha. |
| Regla (medir, alcances, conservar, auras) | Hecha, menos los efectos de área y "Reglas de medición…". |
| Iluminación (muros, salas, luces, zonas, explorado, hora, clima, ajustes) | Hecha, menos Aberturas (necesita plantas). |
| Chinchetas | Hechas, con nota propia y enlaces a revelaciones (decisión de Gabriel). |
| Deshacer / rehacer, vista de jugadores, menú de clic derecho | Hechos. |

## Falta en la barra

Lo que se ve en la barra y todavía no hace nada.

| Botón | Qué es en Atlas | Para decidir |
|---|---|---|
| **Bandeja de dados** (R) | Tirador con dados 3D (`dice3d`, `react/components/dice`, `dice-log`), y las tiradas quedan en un registro que ven todos. | La app ya tiene tiradas en la ficha (V20, reserva contra dificultad). ¿Usar la nuestra, la de Atlas, o la de Atlas con las reglas de V20? |
| **Tablas aleatorias** (L) | Tablas y botín (`randomTables`, `loot`), leídas de notas de Obsidian. | Habría que guardarlas en Supabase. ¿Hacen falta para la crónica? |
| **Gestor de recursos** (A) | Biblioteca de imágenes para tokens, fondos y objetos sueltos del mapa (`assets`, herramienta `asset`). | Hoy el fondo se sube por la escena y los retratos vienen de las fichas. Lo que falta de verdad es poner imágenes sueltas (muebles, objetos) sobre el mapa. |
| **Paleta de comandos** (Espacio) | Buscador de todo: herramientas, escenas, ajustes (`CommandPalette`). | Ver qué de su contenido aplica acá. |
| **Chuleta** (?) | Las teclas de cada herramienta (`HotkeyHelpButton`). | Fácil: los atajos ya están en `toolbar-catalog.js`. |
| **Ajustar** de las chinchetas | Pega la chincheta a la cuadrícula. | Ojo con la regla de `CLAUDE.md` (sin grilla en la lógica). |
| **Aberturas y Escaleras** | Unen plantas de una misma escena. | Dependen de que haya plantas: ver "Plantas" abajo. |
| **Sonido** (herramienta `audio`) | Fuentes de sonido puestas en el mapa, que se oyen según dónde están los tokens. | No está en nuestra barra. ¿Lo queremos? |

## Fuera de la barra

Partes de Atlas que no son botones de la barra. Ninguna está traída.

| Parte | Qué es (por encima) | Comentario |
|---|---|---|
| **Iniciativa y turnos** (`initiative`, `InitiativeTracker`, `turnMovesSlice`) | Orden de combate, turno activo, lo que se movió cada token en su turno. | Es lo que más se cruza con lo nuestro: el encuentro viejo y la barra de la ficha (`encounter-bridge.js`) ya llevan turnos y rondas. Hay que decidir de quién es la iniciativa. |
| **Plantas** (`levels`, `sceneLevelsSlice`) | Varios pisos en una escena, con aberturas y escaleras entre ellos. | Destraba Aberturas y Escaleras. Es grande. |
| **Pestañas de escenas** (`SceneTabBar`, `scene-switcher`) | Tener varias escenas abiertas y pasar de una a otra. | Hoy se elige la escena de una lista arriba del mapa. |
| **Pantalla del narrador** (`DMScreen`) y **widgets** (reloj, contador, temporizador) | Panel con notas y contadores a mano durante la partida. | ¿Se superpone con la Sesión activa de la app? |
| **Fichas de criaturas** (`statblocks`, `creatures`, `encounters`) | Fichas de monstruos de D&D y grupos de encuentro listos para poner. | Es de D&D. Lo equivalente acá son nuestras fichas y PNJs: probablemente no se trae. |
| **Ventana de jugadores y modo mesa** (`local-player-view`, `tableMode`, `perception`, `playerFramesSlice`) | Una segunda ventana o pantalla de mesa con lo que ven los jugadores. | Acá cada jugador entra con su sesión, así que quizás no hace falta. Lo que sí sirve de ahí: cómo calcula Atlas lo que ven los jugadores (`perception`), que hoy las chinchetas aproximan solo con la niebla. |
| **Generador de mazmorras** (`dungeons`, `dungeon-generator-view`) | Arma mapas solo. | De fantasía; a decidir si sirve para algo urbano. |
| **Copias de la escena** (`snapshots`) | Guardar y volver a un estado de la escena. | Útil para preparar una escena y reiniciarla. |
| **Líquidos** (`liquids`) y **detalles del mapa** (`mapFeatures`) | Sin revisar qué hacen exactamente. | A mirar. |
| **Sonido ambiente** (`sound*`, `audio`) | Música y sonidos de la escena, para todos. | La app tiene la banda sonora con Strudel aparte: ¿se conecta acá? |
| **Nombres de tokens numerados** (`tokenInstanceNumbers`), **condiciones** (`CardConditions`) | Varios tokens iguales numerados; estados sobre un token. | Chicos. Las condiciones podrían salir de la ficha (heridas, sangre). |

No se traen porque son de Obsidian o del producto Atlas en sí: cuenta, actualizaciones, descargas,
plugin, importación, onboarding, novedades, soporte.

## Lo grande que quedó suelto en lo ya hecho

Resumen de `docs/map-engine-pendientes.md`; el detalle está allá.

- **Casi nada se probó con un jugador de verdad**, en otra pantalla: chinchetas, dibujos, niebla con textura, ajustes de iluminación, el enlace que entrega una revelación.
- **Deshacer** no cubre cambios de tokens ni de chinchetas.
- **Lo que mide un jugador** no lo ven los demás (en Atlas, sí).
- **Regla:** efectos de área y "Reglas de medición…".
- **Para que lo use la mesa:** no hay cómo llegar al mapa desde la app, no está atado a los encuentros, falta decidir cómo se publica el compilado y falta mostrar el crédito de Atlas (AGPL).
- **Íconos y fuentes** de fantasía (chinchetas, sellos, textos): adaptarlos a la modernidad y al Mundo de Tinieblas.

## Un orden posible

Mi propuesta; la decide Gabriel.

1. **Chuleta**: es chica y cierra la barra.
2. **Para que lo use la mesa**: entrada desde la app, publicación y crédito. Sin esto, todo lo demás no llega a una partida.
3. **Una prueba con un jugador real** de todo lo hecho, para vaciar los "sin probar".
4. **Iniciativa y turnos**, decidiendo antes qué queda del encuentro viejo.
5. **Dados**, decidiendo antes si son los de la ficha.
6. Lo demás según lo que pida la crónica: imágenes sueltas en el mapa, plantas, copias de escena, sonido.
