# Banda de sonido en vivo (Strudel) — Plan v3

> **2026-11-29 — Rediseño del narrador.** La barra flotante de las rondas 2 a 6 fue reemplazada
> por la tarjeta "Banda de sonido" de Sesión Activa y la ventana de preparar. Ver
> `2026-11-30-banda-de-sonido-rediseno-narrador.md` (decisiones) y
> `2026-11-30-banda-de-sonido-rediseno-plan.md` (plan y estado). Lo que este documento dice
> sobre la barra del narrador, la pausa general y "Lanzar / Terminar banda" ya no vale.

**Fecha:** 2026-11-29 (tercera versión: playlist, efectos y yeites)
**Rama:** `feature/banda-de-sonido` (base `main`). Ya contiene la v1; este plan la rehace encima.
**Estado:** borrador para aprobar por el usuario

## Objetivo

Los narradores de una crónica musicalizan la partida desde Sesión Activa y suena en el navegador
de cada jugador que se sume. El audio no viaja: viaja el código de las partituras y cada navegador
lo toca con [Strudel](https://codeberg.org/uzu/strudel).

## Cómo lo usa el narrador

**Antes de la partida.** Carga partituras en el repositorio de la crónica (subiendo un archivo o
pegando el código) y marca cuáles van "en la partida". Eso arma la playlist y las dos botoneras.

**Durante la partida.** En Sesión Activa tiene siempre a la vista:

| | Música | Efectos | Yeites |
|---|---|---|---|
| Se muestra como | Playlist ordenada | Botonera | Botonera aparte |
| Convivencia | Una sola a la vez: la nueva pisa a la anterior | Se suman a la música | Se suman a la música |
| Click | Reproducir para todos | Suena una vez, para todos | Suena una vez, para todos |
| Loop | Siempre | Botón de loop | Botón de loop |
| Click derecho o "⋯" | Reproducir para un jugador | Una vez / loop, para un jugador | Una vez / loop, para un jugador |

- La playlist **no avanza sola**: cada música queda en loop hasta que se elige otra.
- **Música personal:** si a un jugador se le manda una música, le pisa la general y la conserva
  aunque la general cambie, hasta que un narrador se la saca ("Volver a la música de todos").
- Efectos y yeites se comportan igual; se separan porque se muestran distinto. Un yeite es un
  motivo musical (tensión, hambre, el tema de un personaje o un clan).
- Cada cosa que suena tiene su **volumen**, visible mientras suena. Arranca al máximo.
- Cada partitura suena **a su propio tempo**, tal como está escrita, sin importar con qué se mezcle.

## Qué cambia respecto de la v1 implementada

- El estado pasa del navegador del Narrador (Broadcast) a **la base, con RLS**.
- Se eliminan `presets.js`, el dial de tensión, los broadcasts `soundtrack-state` /
  `soundtrack-sync-request` / `soundtrack-personal`, el canal por jugador y la presencia del
  narrador como fuente de verdad.
- Se conservan: la feature global `features/soundtrack/` (`ABNSoundtrack`), la carga perezosa de
  `@strudel/web@1.3.0`, el control de la barra lateral, `css/soundtrack.css`, `LICENSE`,
  `README.md` y `sql/soundtrack_notifications.sql`.

## Decisiones tomadas

- Dentro de Almagro; la crónica es la sala. Juego remoto. Web primero, sin recortes por móviles.
- Licencia AGPL-3.0 para todo el repo (ya agregada).
- Controlan la banda **todos los narradores** de la crónica (rol `narrator` o creador; helper
  existente `is_narrator_or_chronicle_owner`). Un DJ de apoyo es otro narrador: ve y ajusta lo mismo.
- Una banda por crónica y **una preparación por crónica** ("la partida"). Cuando se modelen las
  Partidas se revisa (ahí también iría el registro de lo que se escuchó).
- El repositorio es solo de narradores. Los jugadores no lo leen.
- Sin LLM ni prompts. Sin vista previa de partituras sueltas (más adelante).
- El nombre "Yeite" queda.
- La notificación de lanzamiento es solo informativa.

## Modelo de datos

Migración nueva `sql/soundtracks.sql`, idempotente, RLS en todas las tablas. Usar los helpers
existentes (`is_narrator_or_chronicle_owner`, `is_chronicle_participant`, `get_my_chronicle_ids`)
y nunca auto-referenciar una tabla en su propia política.

### `chronicle_scores` — repositorio de partituras

| Columna | Tipo | Nota |
|---|---|---|
| `id` | uuid PK | |
| `chronicle_id` | uuid FK → chronicles, on delete cascade | |
| `type` | text check in (`music`, `effect`, `yeite`) | |
| `name` | text, 1–120 | |
| `tags` | text[] default '{}' | formato del sistema de tags compartido |
| `code` | text, hasta 100 000 caracteres | programa Strudel; la última expresión es el patrón |
| `cycles` | numeric > 0, default 1 | cuánto dura "una vez" (solo efectos y yeites) |
| `in_session` | boolean default false | está en la preparación de la partida |
| `session_sort` | int default 0 | orden en la playlist / botonera |
| `created_by` | uuid → players | |
| `created_at`, `updated_at` | timestamptz | |

RLS: todo solo para narradores de la crónica. No se publica en Realtime.

### `chronicle_soundtracks` — la banda de cada crónica

| Columna | Tipo | Nota |
|---|---|---|
| `chronicle_id` | uuid PK, FK on delete cascade | una por crónica |
| `live` | boolean default false | lanzada / terminada |
| `playing` | boolean default true | pausa global |
| `started_by`, `updated_by` | uuid → players | |
| `started_at`, `updated_at` | timestamptz | |

RLS: SELECT participantes; INSERT/UPDATE narradores. No se borra: terminar es `live = false`.

### `chronicle_soundtrack_layers` — lo que está sonando

Una fila por cosa que suena.

| Columna | Tipo | Nota |
|---|---|---|
| `id` | uuid PK | |
| `chronicle_id` | uuid FK on delete cascade | |
| `type` | text (`music`, `effect`, `yeite`) | |
| `target_player_id` | uuid null → players | null = para todos |
| `score_id` | uuid null → chronicle_scores, on delete set null | |
| `code` | text | copia del código al momento de reproducir |
| `loop` | boolean | la música siempre `true`; `false` = suena una vez |
| `cycles` | numeric | duración de "una vez" |
| `volume` | numeric 0–1 default 1 | |
| `started_at` | timestamptz default now() | |
| `created_by` | uuid → players | |

Índices únicos parciales (garantizan "una música a la vez"):
- `(chronicle_id) where type = 'music' and target_player_id is null`
- `(chronicle_id, target_player_id) where type = 'music' and target_player_id is not null`

RLS:
- SELECT: narrador de la crónica, **o** participante y (`target_player_id is null` o
  `target_player_id` = mi player id). Así lo personal es secreto.
- UPDATE (volumen) y DELETE (detener): narradores.
- INSERT: solo vía RPC (abajo).

La fila no guarda el nombre de la partitura (evita spoilers); los narradores lo resuelven por
`score_id`.

### RPC `soundtrack_play(p_chronicle_id, p_score_id, p_target_player_id, p_loop)`

`security definer` con chequeo explícito de narrador. En una transacción:
1. Verifica que quien llama es narrador de la crónica, que la banda está `live`, que la partitura
   es de esa crónica y que el destinatario (si hay) participa de ella.
2. Copia `type`, `code` y `cycles` desde `chronicle_scores`.
3. Si es música: borra la música existente para ese mismo destino e inserta la nueva (siempre loop).
   Si es efecto o yeite: inserta una fila con `loop = p_loop`.
4. Borra filas de "una vez" (`loop = false`) con más de 2 minutos en esa crónica.
5. Actualiza `updated_at`/`updated_by` de la banda. Devuelve la fila creada.

Terminar la banda: `live = false` y borrar todas sus filas de capas (puede ser otra RPC
`soundtrack_end`). Lanzar: upsert con `live = true`, `playing = true`, `started_*`.

### Realtime

- Agregar `chronicle_soundtracks` y `chronicle_soundtrack_layers` a la publicación
  `supabase_realtime` (patrón idempotente de `sql/chronicle_notifications.sql`).
- Un canal por usuario con `postgres_changes` sobre ambas tablas, sin filtro: RLS decide.
- Carga inicial y al reconectar (`SUBSCRIBED`): `select` de bandas `live` y sus capas.
  **Las filas de "una vez" solo se tocan cuando llegan como evento INSERT en vivo**; en una carga
  inicial o reconexión se ignoran (si no, un jugador que entra tarde oiría efectos viejos).
- Evento DELETE: solo trae el `id`; quitar esa capa si se tenía.

### Presence

Canal `soundtrack-<chronicleId>` solo para Presence: `{ playerId, name, listening, volume }`,
mientras el usuario tiene esa banda elegida. Volver a `track` al reconectar. Falsificable solo
sobre uno mismo.

### Notificación

- `sql/soundtrack_notifications.sql` (ya existe) agrega el tipo `soundtrack`.
- Al lanzar, antes de cargar audio: título "🎵 Banda de sonido", cuerpo "El Narrador comenzó una
  banda de sonido para la crónica {nombre}. Unite desde la barra lateral izquierda, abajo de todo."
- En `features/notifications/view.js`: ícono `music`, **sin acción al click** (quitar el
  `openForChronicle` de la v1).

## Motor (`engine.js` + `sandbox.js`)

- **El motor corre en un iframe aislado (sandbox).** Una partitura es JavaScript arbitrario
  escrito por un narrador; nunca se evalúa en la página principal. Strudel y todo el código de
  partituras viven en `features/soundtrack/sandbox.html` + `sandbox.js`, cargado en un
  `<iframe sandbox="allow-scripts" allow="autoplay">` (sin `allow-same-origin`: origen opaco, sin
  acceso a `localStorage`, `parent`, `supabase` ni al token de sesión). `engine.js` en la página
  es un cliente fino con la misma API que usa el controlador (`load`, `resume`, `setLoops`,
  `playOnce`, `clearOnce`, `stop`, `setVolume`, más `prime`, `validate`, `getOnceErrors`).
- **Mensajería (`postMessage`).** Página → sandbox: `{abn:"soundtrack", id, op, ...}`; respuestas
  `{id, ok, data|error}` y eventos (`hello`, `status`, `layers`, `once-ended`, `once-failed`).
  La página solo acepta mensajes cuyo `event.source` es el `contentWindow` del iframe; el sandbox
  solo acepta los de `window.parent`. Todo lo que vuelve del sandbox es dato no confiable: se valida
  su forma, se recorta y nunca se usa como HTML ni se evalúa.
- **El sandbox se niega a funcionar si no está aislado:** `sandbox.js` termina sin registrar el
  listener ni enviar `hello` salvo que `self.origin === "null"` y tenga `parent` distinto de sí
  mismo. Abrir `sandbox.html` directo, o enmarcarlo sin el atributo `sandbox`, no hace nada
  (el archivo es una página estática pública).
- **Reinicio del sandbox:** el motor descarta el iframe (`engine.reset()`) al desconectar y al
  cambiar de banda de crónica estando unido; el siguiente "Unirse"/play crea uno nuevo. Los ids de
  pedido son aleatorios y las tablas de pedidos/errores no tienen prototipo.
- **Iframe perezoso:** se crea al primer "Unirse" (o al validar una partitura) y nunca para
  parar; oculto con una clase CSS. Si el handshake no llega, se informa el error y se puede
  reintentar.
- **Desbloqueo del audio:** el click de "Unirse" envía el mensaje `resume` al sandbox de forma
  síncrona (`engine.prime()`). Si el `AudioContext` sigue `suspended`, el sandbox lo informa y el
  popover muestra "Tocá de nuevo para activar el audio"; además aparece un botón mínimo "Activar
  audio" dentro del iframe (un click dentro del propio frame siempre lo desbloquea, Safari).
- **Espera de init:** el sandbox no informa `ready` hasta que termina el prebake de Strudel.
- **Validación al cargar o editar una partitura:** se evalúa de prueba dentro del sandbox; si
  falla o no termina en un patrón, se rechaza con "Archivo no válido. Debe ser código Strudel."
  (más el detalle del error). Aplica al subir un archivo y al guardar. Límite: 100 000
  caracteres (un archivo de hasta 100 000 bytes).
- `@strudel/web@1.3.0`, versión fija, carga perezosa. **Nunca cargar Strudel para parar.**
- Separar "script cargado" de "init hecho": reintentar no agrega otro `<script>` ni repite
  `initStrudel`. Si la carga falla o el `AudioContext` queda `suspended`, avisar en el control.
- **Qué oye cada oyente** (lo calcula el controlador a partir de las filas que recibe):
  - Música: su música personal si tiene; si no, la general.
  - Más todos los efectos y yeites en loop para todos y para él.
  - Más los "una vez" que lleguen en vivo, durante `cycles` ciclos y después se quitan solos.
  - Si `playing = false`, silencio.
- **Composición.** Todas las capas activas se combinan en un solo `stack(...)`, cada una con su
  volumen.
  - El código se escribe como en strudel.cc: la última expresión es el patrón; no requiere `return`.
  - Cada capa se evalúa **por separado**, para detectar errores por capa y saltear la que falla
    sin tumbar las demás. Ojo: el `evaluate()` global de Strudel **no lanza** ante errores de
    sintaxis (los loguea y resuelve). Verificar contra el bundle 1.3.0 cómo obtener un Pattern
    por capa (transpiler expuesto o `evaluate(code, false)`).
  - **Tempo propio por capa.** Capturar el `setcps`/`setcpm` que ejecute cada partitura al
    evaluarse y, con el reloj global fijo, aplicar a esa capa la proporción correspondiente
    (`.fast(...)`). Una partitura sin tempo usa el de Strudel por defecto. Verificar la técnica
    contra el bundle; si no se puede capturar, extraer el valor del código.
  - **Arranque desde el comienzo.** Al empezar a sonar, una capa arranca desde su inicio (desfase
    según el ciclo actual). Para quien se une tarde a una música o loop, usar `started_at` para
    quedar aproximadamente alineado con los demás (mejor esfuerzo; no hace falta precisión).
  - **"Una vez":** la capa entra desde su inicio y se quita al cumplir `cycles` ciclos a su tempo.
- Cambiar volumen o sumar/quitar una capa re-evalúa el stack sin cortar lo que sigue sonando.
- Cambio de música: fundido corto para evitar un corte seco (mejor esfuerzo; mínimo aceptable,
  el fundido maestro de 250 ms de la v1).
- Volumen local del oyente: ganancia maestra, como en la v1.
- Errores por capa expuestos para mostrarlos en el panel.

## Control de la barra lateral (todos los usuarios logueados)

Ronda 4 (rediseño; ver `docs/plans/2026-11-29-banda-de-sonido-ronda-4.md`, A1):

- **Un solo ícono: la nota musical.** Tachada = no conectado; sin tachar = conectado. El tachado
  es una línea extra dibujada sobre el ícono (no hay ícono tachado en Lucide 0.255.0). Un punto
  sobre el ícono: **rojo titilando** (hay banda, no conectado), **ámbar** (conectando, o problema
  de carga/audio bloqueado), **verde** (conectado), ninguno (sin banda). El punto vive dentro del
  ícono, así que se ve también con la barra colapsada y en la fila inferior de ventana angosta.
- **Sin banda:** ícono apagado y tachado, no abre nada. Tooltip: "Cuando tu Narrador comience una
  banda de sonido, verás los controles acá."
- **Expandida:** ícono + nombre de la crónica (puntos suspensivos si no entra); se puede tocar
  todo el ítem. Nombre: la banda conectada; si no hay conexión y hay una sola, esa; si hay
  varias, "n bandas" (nunca nombres de partituras). **Colapsada:** solo el ícono con su punto.
- **Ventanita al tocarlo:** estado (ícono grande + "No estás conectado" / "Conectando…" /
  "Conectado" / "El navegador bloqueó el audio" / "No se pudo conectar"); **Bandas activas** con un
  switch (`role="switch"`, `aria-checked`) por crónica en vivo, **una sola a la vez** (prender una
  apaga la otra, vía `toggleListen`/`selectBand`); el **volumen** local, grisado y deshabilitado
  mientras no hay conexión; "Activar audio" si el navegador bloqueó el audio. El enlace al código
  fuente no va acá: está al pie de la página de bienvenida ("Código fuente · Licencia AGPL-3.0").
- Prender un switch es el gesto que habilita el audio: el click llama a `engine.prime()` de forma
  síncrona. Los jugadores **no** tienen play ni pausa: solo el narrador controla la banda.
- **La ventanita se abre sola** (una vez por problema) si la carga falla o el navegador bloquea el
  audio; muestra el mensaje. Un error solo cuenta si el usuario pidió escuchar (validar una
  partitura no lo dispara). Mientras carga Strudel, el punto es ámbar y los switches quedan con
  `aria-disabled` (conservan el foco). Reintentar: prender el switch, o apagarlo y prenderlo si
  quedó prendido. Si el sandbox no responde en 8 s, se avisa el error.
- Teclado: al abrir la ventanita el foco entra al primer switch; Escape la cierra y devuelve el
  foco al ícono.
- Elegir banda solo acepta bandas en vivo; nunca cortar la actual por una selección inválida.
- Banda con `updated_at` de hace más de 12 h: se trata como no disponible.
- Ventanita posicionada desde la posición real del ítem (barra expandida, colapsada o, en ventana
  angosta, encima de la fila inferior), con `max-width: calc(100vw - 16px)`.
- `router.js`: capturar errores de `connect()`; si la carga inicial falla, no quedar "conectado"
  sin datos.

## Barra flotante de los narradores y audio en el roster (Sesión Activa)

Todo sale de la base: dos narradores ven lo mismo. Solo en Sesión Activa, solo para narradores.
Código: `features/soundtrack/narrator-bar.js` (barra) y `roster-audio.js` (líneas de audio del
roster). La barra se monta en `document.body`, fija abajo y centrada, despegada de los bordes,
con z-index por encima de la página y por debajo del embed del encuentro (la barra de encuentro
va arriba; no chocan).

**Cargando:** hasta conocer el estado de la banda, una barra neutra ("Banda de sonido · Cargando…"),
nunca la de "sin banda".

**Sin banda en vivo:** barra compacta con "Lanzar banda de sonido" y "Partituras". Si no se puede
lanzar, se muestra el motivo encima.

**Barra cerrada (banda en vivo):** pausa/reanudar global; nombre de la música para todos (o "Sin
música"); un chip por loop sonando para todos (efectos con esquinas cuadradas, yeites redondeados
y en ámbar); "n de m escuchando" ("Sin jugadores en la crónica" si no hay jugadores); la **nota musical** para
escuchar, la misma que en la barra lateral (tachada si el narrador no escucha; sin punto en ese
caso, porque no escuchar es normal para el narrador); flecha para abrir. Lanzada sin partituras:
sin pausa, "Todavía no hay partituras en esta crónica" y "Cargar partituras". Play/pausa global es exclusivo de esta barra.

**Barra abierta:** crece hacia arriba y la página queda atenuada. Se cierra con la flecha, con un
click en la zona atenuada o con Escape; el foco no se pierde al abrir/cerrar. De arriba abajo:
0. Arriba: una línea por tipo sin nada "en la partida" ("Sin efectos en la partida · agregar desde
   Partituras"), y "Terminar banda" como enlace chico a la derecha (con confirmación).
1. Columnas solo para los tipos con algo en la partida. **Playlist**: filas ordenadas por
   `session_sort`, con el nombre entero (sin tags), la que suena marcada con fondo e ícono y
   "para todos"; una que suena solo para un jugador muestra "solo {jugador}" en ámbar.
   Click: reproducir para todos; si ya es la que suena para todos, el click la **apaga** (queda
   sin música). Una que suena solo para un jugador no cuenta como encendida: el click la
   reproduce para todos. Click derecho o "⋯": "Reproducir para…" + jugadores.
   **Efectos** (esquinas cuadradas) y **Yeites** (redondeados): click = una vez para todos;
   botón de loop por ítem (lo enciende y lo apaga para todos con un click; encendido se ve "on");
   click derecho o
   "⋯": "Una vez para…" / "Loop para…" + jugadores.
2. **Volumen**: un deslizador por cada cosa que suena para todos (sin botones de detener: cada
   cosa se apaga desde donde se enciende). Excepción: **"Quitar"** aparece solo para algo que
   sigue sonando y ya no tiene fila ni botón (desmarcado, cambiado de tipo o borrado). Los deslizadores aplican local al instante y escriben con throttle (~150 ms). No se redibuja
   mientras se arrastra uno.
3. La barra, que abierta suma "Partituras". No hay botón "Silencio".

**Estados vacíos:** sin partituras en la crónica (y nada sonando), un solo mensaje y un solo botón
"Cargar partituras". La barra no se redibuja si su contenido no cambió ni mientras hay un botón o
deslizador presionado, para que un click no se pierda.

**Caché:** los archivos de la banda llevan `?v=AAAAMMDD` en `index.html`, `sandbox.html` y
`SANDBOX_URL` de `engine.js`; subirlo en los tres lugares cuando cambien.

Los errores de una capa (al evaluarse en el navegador del narrador cuando escucha) y de un
"una vez" se muestran en la fila o el pad que falló.

**Audio por jugador: en el roster ("Personajes")**, no hay lista de jugadores aparte. Cada
tarjeta suma, bajo su contenido, una **línea de audio**: punto (verde = escuchando, rojo = no se
unió) y lo que oye: la música de todos ("{nombre}") o, en ámbar, "Música distinta: {nombre}" más
sus loops personales ("+ {yeite} en loop"); "Sin audio: no se unió" si no se unió. Si oye algo
distinto, la tarjeta se marca con borde ámbar y aparece "Volver a la de todos" (quita su música
personal y sus loops personales). Un click en la línea despliega sus capas personales, cada una con
volumen y un botón de quitar (acá viven los volúmenes y se apagan las capas personales: no
tienen otro lugar). Las tarjetas de narradores no reciben línea de audio. No hay botón "mandar sonido" en la
tarjeta: enviar a un jugador sigue empezando en el "⋯" o click derecho de una fila o pad.
- `features/active-session/service.js` (`getRosterSummary`) suma `playerId` a cada fila y
  `view.js` lo pone en `data-player-id` de la tarjeta.
- `roster-audio.js` decora la lista después de cada render del roster (MutationObserver sobre
  los hijos directos de `#as-roster-list`) y en cada cambio de la banda (lo llama la barra). Los
  participantes con rol jugador sin tarjeta en el roster reciben una tarjeta mínima (nombre + línea
  de audio; el aviso "No hay personajes vinculados" se oculta mientras haya tarjetas mínimas). Sin banda en vivo no se agrega nada. Al salir de la página se quita todo lo agregado.
- No se redibuja la línea mientras se arrastra un deslizador personal.

## Repositorio de partituras

Accesible desde la barra ("Partituras"). Solo narradores.

- Lista con búsqueda, filtro por tipo y por tags. Reusar `features/shared/tags.js` y, si encaja
  sin forzarlo, `features/shared/document-list.js` / `ABNShared.documentTypes`
  (modelos: `document-types/objeto.js` + `object-screen.js`).
- **Cargar partitura**: subir un archivo de texto (`.txt`, `.js`, `.strudel`; hasta 100 000 caracteres) o
  pegar el código. Campos: tipo, nombre (por defecto el del archivo), tags, código y, para
  efectos y yeites, "duración de una pasada (ciclos)".
- Editar y borrar.
- **"En la partida"**: interruptor por partitura. Las marcadas aparecen en la playlist o en su
  botonera. Orden ajustable (subir/bajar).
- Editar una partitura no cambia lo que ya está sonando (son copias).
- Para probar: dejar las cinco piezas de la v1 como archivos en `features/soundtrack/examples/`,
  reescritas sin `tension` (Elíseo, Investigación y Combate como música; Susurros y Latidos como
  yeites). Sin botón ni carga automática.

## Limitaciones conocidas

- El canal Presence es público y se cruza por el `playerId` del payload: un jugador puede
  aparecer como otro, y cualquiera que conozca el id de la crónica puede leer nombres y volúmenes
  de oyentes (sin autorización de canal). Aceptado; no afecta lo que suena.
- Una partitura puede hacer pedidos de red desde el sandbox, pero no tiene nada del usuario que
  enviar ni forma de alcanzar la sesión de la página. Un `while(true)` en una partitura puede
  congelar la pestaña entera de quien la escuche en los navegadores que no ponen los iframes
  con sandbox en otro proceso (Safari, Firefox), no solo el motor de audio. En Chrome queda
  acotado al proceso del iframe. La evaluación de una partitura tiene un tope de ~5 s: si no
  termina, cuenta como error de la partitura (no frena la cola de audio); un bucle síncrono
  infinito no se puede interrumpir desde dentro.
- Los jugadores pueden leer el código de lo que les llega (no los nombres).
- Si el narrador cambia de banda (o el motor se reinicia) estando unido, el navegador puede volver
  a pedir "Activar audio".
- Pausar globalmente corta las capas y los "una vez" en curso pero no reinicia el sandbox: una
  partitura que dejó timers o listeners sigue viva hasta el próximo reinicio (cambio de banda o
  salir de la banda).
- La alineación entre oyentes es aproximada.
- `supabase-js` sin versión fija en `index.html` (preexistente). Script de Strudel sin SRI.

## Fuera de alcance

- Modelo de Partidas y escenas; avance automático; registro de lo que se escuchó.
- Efectos con archivos de audio reales (Strudel lo permite; más adelante).
- Vista previa de partituras o capas sueltas.
- Más controles por capa que el volumen.
- LLM o prompts. Sintaxis `$:` de strudel.cc.

## SQL a aplicar a mano

1. `sql/soundtrack_notifications.sql`
2. `sql/soundtracks.sql`

## Prueba manual

Preparación: aplicar las dos migraciones. Dos narradores (N1, N2) y dos jugadores (J1, J2) en la
misma crónica, en navegadores o perfiles distintos.

**Permisos (desde la consola del navegador con `window.supabase`)**
1. J1 hace `select` de `chronicle_scores`: cero filas.
2. J1 intenta `update` de `chronicle_soundtracks` (devuelve 0 filas afectadas, sin error: RLS
   filtra), `insert` en `chronicle_soundtrack_layers` (error de RLS) y llamar a `soundtrack_play`
   (error `not_authorized`): ninguno cambia nada.
3. Con una música personal para J2, J1 no la ve en `select` de `chronicle_soundtrack_layers`.
4. Un usuario que no participa de la crónica no ve ni la banda ni las capas.

**Repositorio y preparación**
5. N1 carga una música subiendo un archivo de `examples/` (el nombre se completa solo) y un
   yeite pegando el código, con duración de 2 ciclos. Les pone tags y las encuentra buscando.
6. Edita una; borra otra. Un archivo de más de 100 000 caracteres o que no es texto se rechaza con
   mensaje. Subir un archivo de texto que no es Strudel (p. ej. un `.txt` con prosa) se rechaza al
   subirlo con "Archivo no válido. Debe ser código Strudel." y el detalle del error.
7. Marca varias "en la partida" y las ordena: aparecen en la playlist y en sus botoneras, en ese
   orden. N2 ve lo mismo.

**Banda**
8. Sin banda: ícono de nota grisado y tachado, sin punto, con tooltip; al tocarlo no abre nada.
9. N1 lanza: J1 y J2 reciben la notificación (sin acción al click) y ven la nota tachada con punto rojo titilando.
   Hasta que alguien toque Unirse, Strudel no se descarga (pestaña Red).
10. N1 hace click en "Elíseo": J1 prende el switch de la banda en la ventanita y suena; nota sin tachar y punto verde (ámbar mientras carga); la línea de audio de J1 en el roster lo muestra escuchando.
11. N1 hace click en "Combate": reemplaza a Elíseo para todos, con fundido. No avanza sola.
12. Click en un efecto: suena una vez en todos y se corta solo. Con loop: queda sonando hasta
    apagarlo. Lo mismo con un yeite.
13. Un yeite a su tempo sobre una música a otro tempo: cada uno suena a su velocidad escrita.
14. Click derecho en "Horror" → J2: solo J2 la oye y deja de oír la general. En el roster, la tarjeta de J2 muestra
    "Música distinta: Horror" con borde ámbar. N1 cambia la general: J2 sigue con Horror. "Volver a la música de
    todos": J2 oye la general actual.
15. Loop de un yeite solo para J1: solo J1 lo oye; aparece en la línea de audio de J1 en el roster; al desplegarla tiene volumen y un botón para quitarlo.
16. Volumen de la música y de un loop desde "Volumen" (barra abierta): cambia en todos sin cortes.
17. N2 abre Sesión Activa: ve lo mismo; cambia la música; N1 lo ve. Los dos mueven volúmenes de
    cosas distintas a la vez sin pisarse.
18. N1 toca la nota ("Unirse") en la barra flotante: suena y la barra lateral pasa a verde;
    apagar el switch en la ventanita de la barra lateral y la barra flotante lo refleja. Los
    jugadores no tienen play/pausa en su control.
19. J1 recarga y se une: oye la música y los loops actuales, y **no** los efectos de una vez
    que ya pasaron.
20. J2 se une tarde a la crónica (código de invitación) sin recargar: la banda le aparece.
21. N1 cierra su pestaña: la banda sigue. Al volver, la barra flotante muestra el estado.
22. Pausa global (solo en la barra del narrador): se aplica a todos. Click en la música que
    suena para todos: queda sin música; click en un loop encendido: se apaga.
23. Una partitura con código roto reproducida: lo demás sigue sonando; la fila o el pad la marca.
24. Segunda crónica con banda en vivo: la ventanita lista las dos bandas, cada una con su switch; prender una apaga la otra (el audio se mueve) y el nombre de la barra expandida es "2 bandas" si no hay conexión.
25. N1 termina la banda: se detiene en todos; control grisado. Cerrar sesión: deja de sonar y
    Strudel no se descarga al salir.
26. Barra lateral colapsada y ventana angosta (fila de íconos abajo): la nota se ve con su punto de color en las dos, y la ventanita queda junto al ítem (encima de la fila en ventana angosta) y dentro de pantalla. Expandida: el nombre se corta con puntos suspensivos si no entra.

**Sandbox y audio**
27. Aislamiento: en la consola de la página, inspeccionar el iframe `soundtrack-sandbox` y, desde
    su contexto (selector de frame de las DevTools), probar `localStorage`, `document.cookie`,
    `parent.localStorage`, `parent.supabase` y `top.location.href`: todos lanzan `SecurityError`.
    Una partitura que intente leerlos falla igual y no puede alcanzar la sesión.
28. Desbloqueo: en Chrome y en Safari (recién abierto, sin interacción previa) un jugador toca
    "Unirse" y el audio arranca con ese click. Si el navegador lo bloquea, la ventanita se abre sola con "El navegador bloqueó el audio" y el botón "Activar audio" (y el del
    iframe), que lo arranca.
29. Apagar la música general: con música general y una música personal para J2, un click en la
    fila que suena corta la general para todos y J2 sigue oyendo la suya. Un click en una fila que
    suena solo para J2 la reproduce para todos.
30. Pausa global durante un efecto "una vez" en curso: se corta de inmediato; al reanudar, la
    música retoma alineada con quien no se movió (no desde el principio).
31. Carga bloqueada (bloquear `unpkg.com` en la pestaña Red): al prender el switch el punto es ámbar mientras carga; al fallar, la ventanita se abre sola con el error aunque estuviera cerrada, y volver a prender el switch reintenta; al validar una partitura se informa que no se pudo validar.
32. Una crónica creada (o desarchivada) después de iniciar sesión: el narrador ve la barra de la
    banda sin recargar la página.
33. Aislamiento del archivo: abrir `features/soundtrack/sandbox.html` directo en una pestaña, o
    enmarcarlo desde otra página sin el atributo `sandbox`, no hace nada (no carga Strudel, no
    responde mensajes, no envía `hello`).
34. Barra flotante: solo aparece en Sesión Activa y solo para narradores; sin banda, muestra
    "Lanzar banda de sonido" y "Partituras". Con banda: cerrada muestra pausa, nombre, chips,
    "n de m escuchando" y la nota. La flecha la abre; se cierra con la flecha, con un click
    fuera o con Escape; el foco queda en la flecha. No tapa ni choca con la barra de encuentro de
    arriba, y al abrir un encuentro (embed) queda por debajo.
35. Roster: cada tarjeta muestra su línea de audio y se actualiza sola (J1 se une/pausa, N1 manda
    música a J2). Un jugador sin personaje en la crónica aparece como tarjeta mínima. Recargar el
    roster (cambiar de crónica y volver) no pierde las líneas. Al salir de Sesión Activa la barra y
    las líneas desaparecen y la banda sigue sonando.
36. Una partitura que nunca termina de evaluarse (p. ej. `await new Promise(()=>{})`) se marca
    como error a los ~5 s y lo demás sigue sonando.
