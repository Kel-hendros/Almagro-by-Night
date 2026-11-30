# Banda de sonido — Rediseño del narrador: plan de implementación

Qué se construye: ver `2026-11-30-banda-de-sonido-rediseno-narrador.md` (decisiones) y el lienzo
de diseño, filas F y G. Este documento dice **cómo**. Rama: `feature/banda-de-sonido`.
Se trabaja directo, sin rondas de subagentes. Nada se sube sin el OK del usuario.

## Estado (2026-11-29): fases 0 a 7 implementadas y verificadas

Fases 0 a 7 **implementadas en la rama**, sin subir. `sql/soundtracks_redesign.sql` **ya está
aplicado en producción** (dos migraciones: `soundtracks_redesign` y
`soundtracks_redesign_update_layer_fix`; el archivo del repo tiene la versión final).

Probado en el navegador integrado, contra la base real, en la crónica de prueba:
- Tarjeta: play, pausa, una vez/loop, volumen; un "una vez" que termina se ve detenido y se
  puede volver a tocar.
- Lista de canal: play, "+" (queda en pausa), "solo para un jugador".
- Personajes: fila propia con sus controles; pausar y quitar con el tachito.
- Transmisión: apagar (con confirmación) deja todo en pausa y deshabilita play y escuchar;
  elegir con "+" sigue funcionando; prender no hace sonar nada.
- Controlador: ordenar arrastrando y con Alt + flechas, sacar de la partida, sumar desde
  Partituras. Apilado de ventanas (Escape cierra solo la de arriba).
- Lógica del oyente, con el motor de audio simulado: recibe los loops correctos, un "una vez"
  se toca una sola vez y se corta al pausarlo, dejar de escuchar detiene todo.

Probado además fuera del navegador integrado:
- **Motor de audio real** (Chrome sin ventana, página de prueba temporal que carga `engine.js`
  y el sandbox): Strudel carga, el audio queda activo, la escucha previa suena y se detiene,
  una partitura inválida devuelve su error, un loop y un "una vez" conviven, el "una vez" de
  1 ciclo avisa que terminó a los 2,4 s y se puede cortar antes. Sin errores de capa.
- **Qué ve un jugador** (en la base, con la identidad del jugador de la crónica de prueba y
  deshaciendo todo al final): ve lo de todos y lo propio, no ve lo de otro jugador, no puede
  modificar ninguna fila y no puede elegir (`not_authorized`).
- El usuario confirmó en su navegador que anda.

- **Temas:** tarjeta, lista de canal, fila propia de un personaje, controlador y Partituras
  mirados en Anarquista, Claro y Camarilla. Apareció un error real en el tema claro (los
  nombres del controlador heredaban el color de la página y quedaban invisibles): corregido
  fijando el color de texto de las dos ventanas con el token. También se subió el contraste de
  los íconos principales de la tarjeta.
- **Modales de otras pantallas** (cambió `features/shared/modal.js`): en Crónicas, "Nueva
  Crónica" y "Unirse con Código" abren y cierran con Escape y con click de fondo; con una
  confirmación encima, Escape cierra solo la confirmación.

**Verificación completa. No queda nada pendiente del plan.** Lo único que no se hizo es subir:
la rama no se mezcló en `main` ni se publicó.

Cómo quedó, por archivo (`features/soundtrack/`):
- `icons.js`: íconos de canal. `channel-row.js`: la fila de canal y ayudantes de interfaz.
- `session-card.js`: tarjeta de Sesión Activa + lista de cada canal. Reemplaza a
  `narrator-bar.js` (borrado).
- `roster-audio.js`: línea de estado y filas propias en cada personaje.
- `session-prep.js`: el controlador (preparar). `scores-repo.js`: ventana de Partituras.
- `controller.js` / `service.js` / `engine.js` / `sandbox.js`: pausa por sonido, un sonido por
  canal y destino, transmisión, escucha previa.

Decisiones tomadas al implementar:
- Algo propio de un jugador reemplaza a lo general **en ese canal** (no en los otros), aunque
  esté en pausa. Al quitarlo vuelve a lo de todos.
- Un "una vez" que terminó se ve como detenido; el cálculo de cuánto dura supone el tempo por
  defecto (si la partitura cambia el tempo, la marca puede adelantarse o atrasarse un poco; el
  sonido no se ve afectado). Darle play lo vuelve a tocar desde el principio.
- La duración en ciclos ahora se pide también para la música (sirve cuando suena una vez).
- Una partitura recién cargada queda sumada a la partida, última de su tipo.
- La explosión se dibujó como ícono propio, igual que la clave de sol.
- `.doc-switch` (documentos) no se migró al interruptor compartido: queda pendiente aparte.

---

## Parte A — Reglas de estilo (revisión hecha antes de planificar)

Fuentes de verdad: `docs/ENGINEERING_STANDARDS.md` §3 y §4, `css/theme-tokens.css`,
`css/ui-components.css`, `css/modal-close.css`, `features/shared/modal.js`.

### A.1 Lo que se encontró en el código actual de la banda

| Tema | Estado | Qué se hace |
|---|---|---|
| Colores hex en `css/soundtrack.css` | Ninguno | Mantener en cero |
| `rgba()` | 3 sombras (`box-shadow` de popups) | Pasan a un token de sombra (A.3) |
| Fuente fija | 1: pila monoespaciada del campo de código | Pasa a un token `--app-font-mono` |
| Tokens | Usa los alias `--theme-*` | El código nuevo usa `--color-*` (el estándar los prefiere); lo que se toque se migra |
| `.style` en JS | Solo 4 `setProperty` para ubicar popups | Permitido (valor dinámico puntual). Nada más |
| `style="…"` en plantillas JS o fragments | Ninguno | Mantener en cero |
| Manejadores en línea (`onclick`) | Ninguno | Se sigue con `data-action` + delegación |
| Modal de Partituras | Usa `.app-modal-overlay`, `.app-modal`, `.app-modal-header`, `.app-modal-title`, `.app-modal-actions`, `.btn-modal-close` | Bien. Pero abre y cierra a mano (A.4) |
| Campos del formulario | Clases propias `sc-input`, `sc-field`, `sc-form-error` | Pasan a `.app-input`, `.app-label`, `.app-msg.error` |
| Pestañas | No usa | Las de Partituras usan `.app-tabs--underline` |
| Tags | Usa `ABNShared.tags` y `.abn-tag` | Bien |
| Botones | Usa `.btn`, `.btn--primary/secondary/ghost`, `.btn-icon`, `.btn-icon--danger` | Bien. Los botones redondos de play son una variante nueva (A.3) |
| Interruptores | **Tres distintos** en la app: `.doc-switch`, `.soundtrack-switch`, `.sc-switch` | Uno solo compartido (A.3) |
| Popups / menús | **Cada uno el suyo**: `.soundtrack-popover`, `.sp-menu`, y otro en territorio | Uno solo compartido (A.3) |

### A.2 Del lienzo a los tokens

El lienzo se dibujó con colores fijos **solo para dibujar**. En el código, cada color sale de un
token. Ningún valor del lienzo se copia.

| Lienzo | Token |
|---|---|
| `#1a1a1c` | `--color-bg-base` |
| `#131111` | `--color-bg-surface` |
| `#141414` | `--color-bg-raised` |
| `#f5f5f0` | `--color-text-primary` |
| `#9a9aa0` | `--color-text-secondary` |
| `#6e6e76` | `--color-text-muted` |
| `#363636` | `--color-border-subtle` |
| `#44444a` | `--color-border-strong` |
| `#6e9e6e` (transmisión prendida, punto verde) | `--color-success` |
| `#d4a14a` (solo para un jugador) | `--color-warning` |
| Texto sobre un fondo de color | `--color-text-on-accent` |
| Grises intermedios (`#1f1f21`, `#242426`, `#2a2a2c`, `#343436`: mouse encima, fila sonando, arrastre) | `color-mix()` entre tokens, nunca un hex |
| Botón claro relleno ("Preparar la partida") | `.btn--primary` tal como lo pinte el tema |

- Tipografía: `--app-font-body` y `--app-font-heading`. Las fuentes del lienzo no se usan.
- Paneles de Sesión Activa: se reutiliza la estructura real (`<aside>` + `.as-panel-head`), no
  una tarjeta nueva.
- Animaciones (barritas de "sonando"): con `prefers-reduced-motion`.
- Hay 6 temas. Cada fase se mira al menos en oscuro, claro y uno de facción.

### A.3 Piezas compartidas que se crean o promueven (en `css/ui-components.css`)

Regla del estándar: lo que se repite en 2 o más lugares va a la capa compartida.

1. **`.app-switch`**: un solo interruptor (botón con `role="switch"` y `aria-checked`), con
   variante de color para "prendido". Lo usan la transmisión de la tarjeta y el control del
   jugador en la barra lateral. Se borran `.soundtrack-switch` y `.sc-switch`. `.doc-switch`
   queda como está por ahora (migrarlo es tocar documentos; se anota como pendiente aparte).
2. **`.app-popover`**: caja flotante base (fondo, borde, radio, sombra, capa). La usan el popup
   del jugador, la lista de cada canal y lo que hoy es `.sp-menu`. La posición sigue saliendo
   de variables CSS puestas con `setProperty`.
3. **`.btn-icon--round`**: variante redonda para play/pausa, y `.btn-icon--dashed` para el play
   de escucha previa (borde punteado).
4. **Tokens nuevos en `css/theme-tokens.css`**: `--shadow-popover`, `--shadow-modal`,
   `--app-font-mono`. Reemplazan las 3 sombras `rgba` y la fuente fija de la banda.
5. **`.abn-eq`**: las tres barritas animadas de "sonando" (se usan en tarjeta, personajes y
   controlador).

### A.4 Modales

- La ventana de Partituras y el controlador son `.app-modal` y se abren con
  `ABNShared.modal.createController({ overlay, closeButtons })`. Sin listeners propios de
  fondo ni de Escape.
- Hoy Partituras lo hace a mano por un motivo real: con una confirmación encima, Escape
  cerraría las dos. **Arreglo en el lugar compartido** (`features/shared/modal.js`): un modal
  no reacciona a Escape ni al click de fondo si hay una confirmación, alerta o un modal más
  nuevo abierto encima. Le sirve a toda la app.
- Confirmaciones y avisos: siempre `ABNShared.modal.confirm` / `.alert`.
- Botón de cerrar: siempre `.btn-modal-close`.

### A.5 Íconos

- Lucide 0.255.0 con `data-lucide`, como en el resto de la app.
- Antes de usar un nombre se verifica que exista en esa versión (se mira `lucide.icons` en el
  navegador): `grip-vertical`, `infinity`, `arrow-right-to-line`, `settings`, `trash-2`,
  `feather`, `play`, `pause`, `square`, `plus`, `user`, `pencil`, `music`.
- **Clave de sol** y **explosión** no están en Lucide: se dibujan y viven en un solo archivo,
  `features/soundtrack/icons.js`, con el mismo formato que el ícono propio que ya existe en la
  barra lateral (`<i class="lucide …"><svg …>`), con `currentColor`. Nunca SVG repetido por
  pantalla.

---

## Parte B — Fases

Cada fase termina con: revisión visual en el navegador integrado (la interfaz; el audio lo
prueba el usuario en su navegador), control de A.1 (cero hex, cero `style=`), subir `?v=` en
`index.html`, `sandbox.html` y `SANDBOX_URL`, y un commit.

### Fase 0 — Base compartida
- `ui-components.css`: `.app-switch`, `.app-popover`, `.btn-icon--round`, `.btn-icon--dashed`,
  `.abn-eq`. `theme-tokens.css`: sombras y fuente mono.
- `features/shared/modal.js`: modales apilados (A.4).
- `features/soundtrack/icons.js`: clave de sol, explosión y la tabla tipo → ícono.
- Migrar lo existente a esas piezas (popup del jugador, modal de Partituras, campos del
  formulario) **sin cambiar cómo se ve ni cómo funciona**. Es la fase que prueba que la base
  sirve antes de construir encima.

### Fase 1 — Base de datos (la corre el usuario, con su OK)
Archivo nuevo `sql/soundtracks_redesign.sql`:
- `chronicle_soundtrack_layers.paused boolean not null default false`.
- `soundtrack_play` cambia:
  - **Un sonido por canal y destino**: pisa lo que haya de ese tipo para ese destino (hoy solo
    pisa la música).
  - Parámetro nuevo `p_paused` (el "+": queda elegido en pausa).
  - El modo deja de forzarse a loop en la música. Por defecto, loop.
  - Se saca la limpieza automática de "una vez" a los 2 minutos (ahora lo elegido se queda).
- `soundtrack_launch` (prender): **no borra** lo elegido; lo deja todo en pausa.
- `soundtrack_end` (apagar): **no borra** lo elegido; lo deja todo en pausa.
- `chronicle_soundtracks.playing` deja de usarse desde la interfaz (la columna queda).
- Orden de la partida: se sigue usando `session_sort`.
- Sin restricciones nuevas en la base (decisión tomada: lo garantiza la interfaz).

### Fase 2 — Servicio, controlador y motor
- Pausa por capa: lo que suena para cada oyente = capas que le tocan y no están en pausa.
- Acciones nuevas del controlador: prender/apagar transmisión, elegir (play o "+") para todos
  o para un jugador, pausar/reanudar una capa, cambiar una vez/loop, volumen en 5 pasos,
  quitar lo propio de un jugador.
- Se elimina la pausa general (`setPlaying`) y todo lo que colgaba de ella.
- **Escucha previa**: canal local del motor, solo en el navegador del narrador, de a una, no
  toca la base ni la transmisión.
- Punto a resolver acá: una capa en "una vez" que terminó debe verse como "en pausa". Primera
  opción: lo deduce cada cliente por la hora de inicio y la duración, sin escribir en la base.

### Fase 3 — Tarjeta "Banda de sonido" en Sesión Activa
- `fragments/active-session.html`: un `<aside>` nuevo arriba de Atajos, con `.as-panel-head`.
- Archivo nuevo `features/soundtrack/session-card.js` (reemplaza a `narrator-bar.js`).
- Pieza reutilizable `features/soundtrack/channel-row.js`: la fila de canal (ícono, barritas,
  nombre, una vez/loop, play/pausa, volumen). La usan la tarjeta y los personajes.
- Estados: partida vacía, transmisión apagada (play deshabilitado), prendida sin nada
  sonando, prendida con sonidos.

### Fase 4 — Lista de cada canal
- `.app-popover` que se abre a la izquierda del ícono: búsqueda, elementos de la partida en
  orden, play / "+" / usuario, y "Solo para…" con play y "+" por jugador.

### Fase 5 — Personajes
- `roster-audio.js`: línea de estado (escucha lo de todos / sin audio / escucha algo propio) y
  las filas propias del jugador con `channel-row.js`, en `--color-warning`, con tachito.

### Fase 6 — Controlador y Partituras
- Controlador (`.app-modal`, archivo nuevo `features/soundtrack/session-prep.js`): tres
  columnas fijas con ícono, "+" por columna, filas con agarre para arrastrar, play de escucha
  previa (punteado), nombre, barritas si suena y tachito. Arrastre con el mismo mecanismo
  nativo que ya usa `features/chronicle-detail/territory-zones.js`, más Alt + flechas.
- Partituras (`scores-repo.js`): pestañas por tipo con ícono (`.app-tabs--underline`), filas de
  una línea, click suma o saca de la partida, "+ Cargar partitura" con el tipo ya elegido,
  lápiz para editar y borrar adentro de editar. Se le saca el ordenar (subir/bajar).

### Fase 7 — Limpieza y cierre
- Borrar `narrator-bar.js`, su CSS y todo lo que ya no se use (`.sb-*`, `.sp-menu`,
  `.sc-switch`, `.soundtrack-switch`), con sus referencias.
- Repasar A.1 sobre todo `css/soundtrack.css` y los JS de la banda.
- Actualizar `docs/plans/2026-11-29-banda-de-sonido.md` y `ENGINEERING_STANDARDS.md` §3.2 con
  las piezas compartidas nuevas.
- Lista de prueba a mano para el usuario (dos navegadores: narrador y jugador).

---

## Parte C — Para confirmar con el usuario

1. Tocar la capa compartida (`ui-components.css`, `theme-tokens.css`, `shared/modal.js`) como
   parte de este trabajo. Es lo que pide el estándar, pero afecta a toda la app.
2. La explosión: ícono propio dibujado (como la clave de sol) o uno de Lucide parecido.
3. "Una vez" que terminó: se muestra como en pausa, lista para volver a darle play.
