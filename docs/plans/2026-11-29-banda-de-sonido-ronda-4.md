# Banda de sonido — Ronda 4: rediseño por casos y pendientes

Lista de trabajo para la próxima ronda sobre `feature/banda-de-sonido`. Se completa a medida que
revisamos los casos del lienzo de diseño ("Banda de sonido — panel del narrador", fila E).
Plan: `docs/plans/2026-11-29-banda-de-sonido.md`.

## A. Decisiones de diseño (aprobadas por el usuario)

### A1. Control del jugador en la barra lateral (lienzo: E1)

Reemplaza al control actual (`features/soundtrack/sidebar-player.js` y su CSS).

- **Un solo ícono en la barra**, que indica si estás conectado o no: la nota musical.
  - Tachada = no conectado. Sin tachar = conectado.
  - Un punto sobre el ícono: rojo titilando si hay banda y no estás conectado; ámbar mientras
    conecta o si hay un problema de audio; verde si estás conectado; sin punto si no hay banda.
  - Sin banda disponible: ícono apagado y tachado, no abre nada; tooltip explicativo.
- **Expandida:** el ícono más el nombre de la crónica, cortado con puntos suspensivos si no entra.
  Se puede tocar todo el ítem. Nombre: el de la banda conectada; si no hay conexión y hay una
  sola banda, el de esa; si hay varias sin conexión, "n bandas".
- **Colapsada:** solo el ícono con su punto.
- **Al tocarlo se abre una ventanita** con:
  1. El estado: el mismo ícono en grande y una frase ("No estás conectado", "Conectado",
     "El navegador bloqueó el audio").
  2. **Bandas activas:** cada crónica con banda en vivo, con un switch (`role="switch"`,
     `aria-checked`) para conectarse o desconectarse. **Una sola a la vez:** prender una apaga
     la otra.
  3. El volumen propio, grisado y deshabilitado mientras no hay conexión.
  4. Si el navegador bloqueó el audio: botón "Activar audio"; en ese caso la ventanita se abre sola.
  5. El enlace "Código fuente" (AGPL) se mantiene, discreto.
- Prender un switch es el gesto que habilita el audio: debe llamar a `engine.prime()` en el mismo
  click, como hoy.

### A2. Barra del narrador (lienzo: E2) — para la próxima ronda

Aprobado por el usuario sobre la barra real (`features/soundtrack/narrator-bar.js`, `css/soundtrack.css`).

- **Escuchar:** el botón del narrador usa la misma nota musical que el jugador (tachada si no
  escucha, con el mismo punto de estado) en lugar del parlante. Mismo significado en los dos lados.
- **Cerrada, sin banda:** como hoy.
- **Cerrada, lanzada sin partituras:** sin botón de pausa; texto "Todavía no hay partituras en
  esta crónica" y botón "Cargar partituras".
- **Cerrada, sonando y en pausa:** como hoy. Si la crónica no tiene jugadores, reemplazar
  "0 de 0 escuchando" por un texto que se entienda.
- **Abierta, sin partituras:** un solo mensaje y un solo botón "Cargar partituras", no uno por
  columna.
- **Abierta, con música:**
  - Las filas de la playlist muestran el nombre entero; los tags no se muestran ahí (quedan para
    buscar en Partituras). Lo que suena se marca con fondo e ícono, más "para todos" o "solo {jugador}".
  - Una columna vacía (p. ej. sin efectos en la partida) no se dibuja; arriba aparece
    "Sin efectos en la partida · agregar desde Partituras".
  - "Terminar banda" pasa a un enlace chico arriba a la derecha del panel abierto.
  - "Mezcla" pasa a llamarse "Volumen".
- **B1 aprobado:** botón "Quitar" en la franja de volumen solo para una capa que sigue sonando y
  ya no tiene fila ni botón (desmarcada, cambiada de tipo o borrada).
- **Accesibilidad:** el botón "Cargar partitura" del repositorio no tiene nombre accesible.
- Al probar: en el navegador integrado no se pueden guardar partituras (la validación necesita
  el motor de audio). Se probó cargando datos directo en la base.

## B. Pendientes del auditor (auditoría 4, todos aceptados como publicables)

1. **N1 (MAJOR publicable).** Una capa que suena para todos solo se apaga desde su fila o su
   botón, que existen solo si la partitura está "en la partida". Si se desmarca, cambia de tipo
   o se borra mientras suena, queda sin forma de apagarla (salvo volumen 0, pausa o terminar).
   Propuesta del auditor: botón "Quitar" en la franja de volumen solo para ese caso.
2. **N2.** Texto duplicado en los estados vacíos: "No hay música marcada marcados «en la
   partida»" (`narrator-bar.js` `emptyState`).
3. **N3.** Si falla la carga estando unido, el mensaje dice "Tocá el parlante para reintentar"
   pero el primer click desune. Con A1 cambia: revisar el reintento con el switch.
4. **N4.** Se perdió el aviso de carga: no hay señal mientras carga Strudel. Con A1 es el punto
   ámbar "Conectando".
5. **N5.** Restos de texto viejo: comentario "(pause, silence)" en `engine.js` y
   `aria-label="Detener …"` en `roster-audio.js`.

## C. Observaciones al probar en la app real

1. Al unirse no hay ninguna señal durante la carga (unos 12 s en el caso observado) y, si falla,
   el error queda dentro de la ventanita: si está cerrada, no te enterás. Con A1: punto ámbar y
   la ventanita se abre sola ante un error.
2. En ventana angosta la barra lateral pasa a una fila de íconos abajo y el punto rojo de la
   banda no se ve (la campana de avisos sí se pone roja). Debe verse el estado ahí también.
3. Nota: en el navegador integrado de la app de escritorio de Claude el iframe aislado no carga
   (`ERR_BLOCKED_BY_CLIENT`), así que el audio no se puede probar ahí. En el navegador del
   usuario sí suena. No es un problema de Almagro.

## E. Para la próxima ronda (después de implementar la ronda 4)

- **Auditoría 5 (APPROVE, 8 MINOR):** N1 la ventanita puede abrirse sola al cambiar de banda
  conectado; N2 un error viejo reaparece al relanzar la banda; N3 el error de validar una
  partitura le abre la ventanita al narrador, y el texto "volvé a prender el switch" no sirve
  si el switch quedó prendido; N4 el foco del teclado se pierde al deshabilitar el switch
  (usar `aria-disabled`); N5 el foco no entra a la ventanita al abrirla con teclado; N6 código
  sin uso y comentarios viejos en `sidebar-player.js` / `soundtrack.css`; N7 el plan atrasado
  en algunas líneas; N8 firma de commits (decisión del usuario).
- **Probado en la app real:** los estados, los switches, el error que abre la ventanita sola
  y el punto en los tres modos funcionan. Confirmado N4. La espera antes del error es de
  unos 20 s cuando el motor no carga: acortarla o dar señal antes.
- **Caché:** tras actualizar, el navegador del usuario siguió usando el CSS viejo con el JS
  nuevo y la ventanita se vio rota. Agregar versión a los `<link>`/`<script>` de la banda
  (p. ej. `?v=`) para que al publicar los jugadores reciban los archivos nuevos.
- **Enlace "Código fuente":** sacarlo de la ventanita de la banda (y de cualquier otro lugar
  de la banda). Ponerlo en la página de bienvenida, abajo de todo, junto con la licencia:
  algo como "Código fuente · Licencia AGPL-3.0", discreto, con enlace al repositorio.
  Decisión del usuario.
- **B1** aprobado en la revisión del E2 (ver A2).

## G. Auditoría 6 (ronda 5) y observaciones al probar — para la próxima ronda

Veredicto BLOCK por un MAJOR.

- **M1 (MAJOR).** La línea "Código fuente · Licencia AGPL-3.0" no queda al pie: `.auth-layout`
  (`css/styles.css` ~364) es flex en fila sin wrap por encima de 980 px, y la línea
  (`fragments/login.html` 75-78) se vuelve una tercera columna arriba a la derecha y descentra
  la tarjeta de login y la grilla de bienvenida. Arreglo sugerido: `flex-wrap: wrap` en
  `.auth-layout` y la línea como fila completa (`flex: 0 0 100%`). Confirmado también a ojo.
- **m1.** El plan principal no se actualizó en la ronda 5 (popup "Código fuente", `listenButton`,
  "parlante", "Mezcla", ubicación de "Terminar banda", estados vacíos; falta "Quitar", `?v=` y el
  enlace de bienvenida).
- **m2.** `refreshScores` / `refreshParticipants` (`narrator-bar.js` 94-124) no descartan una
  respuesta tardía de otra crónica: puede marcar todo como huérfano o mostrar "sin partituras".
  Guardar `chronicleId` antes del await y descartar si cambió.
- **m3.** Si se borran todas las partituras mientras algo suena, la barra cerrada dice "sin
  partituras", sin pausa ni etiquetas, aunque sigue sonando. Considerar lo que suena.
- **m4.** Si falla la primera carga de partituras, "Quitar" no aparece hasta otra carga; el
  `onChange` del repositorio no marca `scoresLoaded`.
- **m5.** El punto del narrador cuando no escucha no es el rojo del jugador. Decisión de diseño:
  queda sin punto (no escuchar es normal para el narrador) salvo que el usuario diga otra cosa.
- **m6.** "Quitar" también aparece en un loop cuya partitura cambió entre efecto y yeite, que
  todavía tiene botón. Inofensivo.
- **m7.** Restos: comentario y clases `sb-mix*`; con el repositorio vacío se sigue dibujando la
  franja "Volumen / Nada para todos"; tras "Quitar" el foco cae al `body`.
- **Observado al probar:** al cargar Sesión Activa, durante unos 5 s la barra muestra el estado
  sin banda ("Lanzar banda" grisado y "Conectando con la banda de sonido…") y después salta al
  correcto. Debería mostrar un estado de carga neutro. Posible demora en el primer click de la
  flecha para abrir la barra (sin confirmar).

## D. Pendientes de revisar en el lienzo

- E2: barra del narrador.
- E3: tarjeta de personaje.

## F. Ronda 5 (implementada)

- A2 + B1 implementados en `narrator-bar.js` / `soundtrack.css`; el botón de escuchar del narrador usa
  la nota del jugador (`ns.noteSvg`); se quitó `ns.listenButton` y su CSS.
- Enlace "Código fuente" fuera de la ventanita; ahora en el pie de `fragments/login.html` (bienvenida).
- Caché: `?v=20261129` en `index.html` (CSS y scripts de la banda), `sandbox.html` (su CSS y JS) y
  `SANDBOX_URL` de `engine.js`. **Subir la versión en los tres lugares cada vez que cambie un archivo de la banda.**
- Botón "Cargar partitura" del repositorio con `aria-label`.
