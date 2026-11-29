# Banda de sonido en vivo (Strudel) — Plan v1

**Fecha:** 2026-11-29
**Rama:** `feature/banda-de-sonido` (desde `main`)
**Estado:** aprobado por el usuario para implementar

## Objetivo

El Narrador lanza una **banda de sonido** desde Sesión Activa y suena en el navegador de cada
jugador que se sume. No se comparten archivos de audio: viaja solo un estado chico ("qué pieza,
qué tensión") y cada navegador genera el sonido con [Strudel](https://codeberg.org/uzu/strudel).

El Narrador ve qué está escuchando cada jugador y puede sumarle a uno solo una capa personal
(susurros, latidos) encima de la música general.

## Decisiones tomadas

- **Dentro de Almagro.** La crónica es la sala; participantes, login y rol ya existen.
- **Juego remoto**: cada jugador escucha en su navegador.
- **Web primero, sin recortes por móviles.**
- **Sin tablas nuevas.** El estado en vivo viaja por Supabase Realtime (Broadcast + Presence),
  como hoy las tiradas (`chronicle-rolls-<id>`).
  Único cambio en la base: agregar el tipo de notificación `soundtrack` (ver "Notificación").
- **Una banda por crónica.** Solo el Narrador de esa crónica la lanza, la controla y la termina.
- **Licencia AGPL-3.0** para todo Almagro by Night (requisito de Strudel). Aprobado.
- **Capa personal no secreta en v1**: viaja por un canal por jugador; un jugador curioso podría
  verla en las herramientas del navegador. Canales privados quedan para v2.
- **Código del motor en su propia carpeta** (`features/soundtrack/`), separable a futuro.

## Arquitectura

### Feature global `features/soundtrack/`

Patrón del proyecto (`index.js` + `controller.js` + `service.js` + `view.js`), namespace
`ABNSoundtrack`. Feature **global sin ruta**, como `ABNNotifications`: se carga en `index.html`,
se conecta desde `router.js` junto con las notificaciones al iniciar sesión y se desconecta al
cerrarla. La música **sigue sonando al cambiar de pantalla**.

| Archivo | Responsabilidad |
|---|---|
| `features/soundtrack/index.js` | Bootstrap del namespace |
| `features/soundtrack/engine.js` | Envuelve Strudel: carga perezosa, `initStrudel`, tocar/parar, volumen, combinar capas |
| `features/soundtrack/presets.js` | Piezas y capas personales como funciones `(params) => código Strudel` |
| `features/soundtrack/service.js` | Canales Realtime: Presence, broadcast del estado, sincronización al entrar tarde |
| `features/soundtrack/controller.js` | Lógica del jugador: bandas disponibles, banda elegida, unirse/pausar |
| `features/soundtrack/sidebar-player.js` | Vista del controlador de la barra lateral |
| `features/soundtrack/narrator-panel.js` | Vista y lógica del panel del Narrador (montado en Sesión Activa) |
| `css/soundtrack.css` | Estilos con variables del theme (sin estilos inline) |

### Strudel

- `@strudel/web` desde CDN, **versión fijada**. La doc oficial muestra 1.0.3 pero la actual va por
  1.2.x: verificar la última publicada en npm y fijar esa.
- **Carga perezosa**: el script se agrega recién cuando el usuario toca "Unirse" (o cuando el
  Narrador lanza la banda), para no sumar peso a toda la app.
- Una sola evaluación por vez: capa general y personal se combinan con `stack(general, personal)`.
  Cambiar de pieza, tensión o capa = re-evaluar ese stack.
- Se permiten samples (CDN de Strudel) además de sintetizadores.
- El Narrador también escucha la banda en su navegador (con su propio volumen).

### Mensajería (Supabase Realtime, sin tablas)

**Canal por crónica `soundtrack-<chronicleId>`.** Cada usuario logueado se suscribe al canal de
**cada crónica en la que participa**, para saber cuáles tienen banda activa.

- **Presence = qué bandas están activas.** Cuando el Narrador lanza la banda, publica en Presence
  `{ role: "narrator", live: true, chronicleName, startedAt }`. Mientras esa presencia exista, la
  banda está activa. Si el Narrador la termina (o cierra la pestaña), la presencia desaparece y la
  banda termina para todos. No se guarda nada en la base.
- **Presence de los jugadores**: `{ playerId, name, role: "player", joined, volume, nowPlaying, personalLayer }`.
  Solo publican presencia en el canal de la banda que tienen elegida. El panel del Narrador se arma
  con esto.
- *Broadcast* `soundtrack-state` (solo el Narrador): `{ seq, preset, tension, playing, sentAt }`.
  `seq` creciente para descartar mensajes viejos.
- *Broadcast* `soundtrack-sync-request`: lo emite un jugador al elegir una banda o al recargar.
  El Narrador responde con el estado actual. Así funciona entrar tarde sin guardar nada.

**Capa personal**: canal `soundtrack-<chronicleId>-p-<playerId>`, broadcast `soundtrack-personal`
`{ seq, layer }`. El jugador se suscribe al suyo mientras está en esa banda.

Si hay dos pestañas del Narrador con la banda lanzada, gana la de `startedAt` más reciente.

### Notificación

Al lanzar la banda, el Narrador dispara una notificación a todos los jugadores de la crónica con
`ABNNotifications.controller.pushNotification` (tipo `soundtrack`, título tipo
"🎵 El Narrador lanzó la banda de sonido de <crónica>").

- Requiere migración `sql/soundtrack_notifications.sql` que amplía el check
  `chronicle_notifications_type_check` agregando `'soundtrack'`. Partir de la **lista vigente más
  reciente** (ver `sql/chronicle_messages.sql` y `sql/muestra_notifications.sql`), no de la original.
  La migración se aplica a mano en el SQL Editor de Supabase.
- Renderizar el tipo en `features/notifications/view.js` si hace falta (ícono, click que abre el
  selector de banda en la barra lateral).

### Controlador de la barra lateral (todos los usuarios logueados)

Un nuevo ítem en la barra lateral, junto a "Avisos".

**Sin banda disponible:** todo el controlador grisado. Al pasar el mouse: "Cuando tu Narrador
comience una banda de sonido, verás los controles acá."

**Con banda disponible:**

1. **Origen**: nombre de la crónica de la banda.
2. **Indicador**:
   - Punto **rojo titilando**: hay una banda a la que el jugador todavía no se unió. Es el "modo
     alerta" que queda al lanzarse la banda.
   - Punto **verde**: el jugador tocó "Unirse" y está escuchando.
3. **Varias bandas a la vez**: junto al punto, `(n)` con la cantidad. Click abre un desplegable
   para elegir cuál es la activa. Cambiar de banda deja la anterior y entra en la nueva.
   Si hay una sola, se elige sola.
4. **Unirse** (botón de play, obligatorio porque los navegadores exigen un click para sonar).
5. **Volumen** local. No lo controla el Narrador.
6. **Pausar** = desuscribirse del audio de esa banda. El punto vuelve a rojo titilando.

Recordar la banda elegida en `localStorage` es solo comodidad (selección), nunca estado de la banda.

### Panel del Narrador (Sesión Activa)

- Botón **"Lanzar banda de sonido"** / **"Terminar banda"**. Una sola por crónica.
- Selector de pieza, dial de **tensión** (0–100), reproducir/parar la música.
- Lista de jugadores de la banda (desde Presence): unido o no, qué escucha, volumen.
- Por jugador: selector de capa personal (ninguna / susurros / latidos).
- El dial manda mensajes con throttle (~100 ms).
- Si el Narrador sale de Sesión Activa, la banda **sigue** (el motor es global); el panel solo es el
  control. Al volver, el panel muestra el estado actual.

### Piezas v1

Cada pieza es una función parametrizada por `tension` (0–1). A más tensión: más densidad y
percusión, filtro más abierto, intervalos más disonantes, tempo algo más alto.

- **Elíseo**: pads elegantes, reverb larga.
- **Investigación / Misterio**: drones graves, notas sueltas.
- **Combate**: pulso y percusión marcada.

Capas personales: **Susurros** (texturas agudas, irregulares) y **Latidos** (pulso grave que se
acelera con la tensión).

### Licencia

- `LICENSE` en la raíz con el texto completo de la AGPL-3.0 (de gnu.org).
- Mencionar Strudel (AGPL-3.0, codeberg.org/uzu/strudel) en el README.

## Fuera de alcance (v1)

- Editor libre de partituras.
- Guardar partituras propias en la base.
- Capa personal secreta (canales privados).
- MIDI, visuales, exportar audio.

## Prueba manual

Preparación: aplicar `sql/soundtrack_notifications.sql` en Supabase. Usar un Narrador y dos
jugadores (navegadores o perfiles distintos) en la misma crónica; idealmente uno de los jugadores
también en otra crónica.

1. Sin banda: el controlador lateral aparece grisado; el tooltip explica qué va a pasar.
2. Narrador lanza la banda en Sesión Activa: los jugadores reciben la notificación y el
   controlador pasa a punto rojo titilando con el nombre de la crónica.
3. Jugador toca Unirse: suena, el punto pasa a verde, el panel del Narrador lo muestra unido.
4. Narrador cambia de pieza y mueve la tensión: cambia en todos, sin cortes bruscos.
5. Jugador navega a su hoja de personaje: la música sigue.
6. Jugador recarga: vuelve rojo titilando; al unirse retoma pieza y tensión actuales.
7. Volumen local de un jugador: no afecta a los demás; el panel lo refleja.
8. Jugador pausa: deja de sonar y vuelve a rojo titilando.
9. Narrador asigna Latidos a un jugador: solo ese jugador lo oye.
10. Segunda crónica con banda activa: aparece `(2)`; el desplegable permite cambiar de banda.
11. Narrador termina la banda (o cierra la pestaña): se detiene en todos y el controlador vuelve a
    grisado (o a la otra banda disponible).
12. Cerrar sesión: se desconecta y deja de sonar.
