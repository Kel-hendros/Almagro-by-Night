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

## D. Pendientes de revisar en el lienzo

- E2: barra del narrador.
- E3: tarjeta de personaje.
