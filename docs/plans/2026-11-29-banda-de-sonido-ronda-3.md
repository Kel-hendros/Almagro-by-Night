# Banda de sonido — Ronda 3: mejoras de interfaz y pendientes del auditor

Lista de trabajo para la próxima ronda sobre `feature/banda-de-sonido`. Se va completando con lo
que el usuario observa al probar a mano. Plan: `docs/plans/2026-11-29-banda-de-sonido.md`.
Auditoría 3 (APPROVE con 8 MINOR): ver "Pendientes del auditor" abajo.

## A. Decisiones de interfaz (aprobadas por el usuario)

### A1. Una sola regla y una sola palabra: unirse = escuchar

- Cualquiera (narrador o jugador) decide si **escucha** la banda. Mismo control para todos: un
  botón chico con ícono de parlante. Encendido = unido y escuchando; apagado = no escucha.
  Etiquetas/tooltip: "Unirse" y "Dejar de escuchar".
- **Barra del narrador:** el botón grande "Escuchar yo" se reemplaza por ese parlante chico.
  Quitar el texto "Escuchar yo" de toda la interfaz.
- **Control lateral de los jugadores:** quitar los botones de play y pausa (el jugador no
  controla la banda). Queda el parlante + el volumen. El punto rojo titilando / verde no cambia.

### A2. Solo el narrador da play o pausa

- Play/pausa global es exclusivo de la barra del narrador (ya es así en los datos: `playing`).

### A3. Cada cosa se prende y se apaga con un click

- Click en la música que está sonando para todos = la apaga (queda sin música).
- Click en el botón de loop de un efecto/yeite que está en loop = lo apaga.
- Se quita el botón "Silencio".
- Se quitan los botones de "detener" de la franja de volúmenes; ahí queda solo el volumen.
- Lo mismo en las capas personales de la lista de personajes: se apagan desde el mismo lugar
  donde se ven (mantener ahí un control para quitarlas, porque no tienen otro lugar).

### A4. "Terminar banda" queda, pero secundario

- Botón chico y apartado dentro de la barra abierta; no compite con play/pausa.

### A5. Estados vacíos que guían

- Sin partituras en la crónica, o sin nada marcado "en la partida": mensaje claro con un botón
  que abre "Partituras" ahí mismo (hoy el texto remite a «Partituras» sin acción).

## B. Pendientes del auditor (auditoría 3, todos MINOR)

1. La barra puede quedar montada en otras pantallas si se navega fuera de Sesión Activa antes de
   que termine `initPage()` (`features/active-session/controller.js:345`,
   `features/soundtrack/narrator-bar.js:672-677`). Cortar tras los awaits si la página ya no es
   la misma, o que `mount()` se niegue si falta `#as-roster-list`.
2. Los "una vez" se pierden tras cambiar de banda estando unido, si la banda nueva está en
   silencio (`controller.js:366-375`, `engine.js:316`). Tras el reset, `engine.prime()` y
   `engine.load()` dentro del click.
3. Las tarjetas de personajes de un narrador reciben línea de audio
   (`roster-audio.js:30-36, 177-190`). Decorar solo las de jugadores.
4. Se pierde el foco de teclado en los volúmenes personales (`roster-audio.js:38-47`).
5. Los avisos se ven oscurecidos con la barra abierta (`narrator-bar.js:260-276`, `.sb-backdrop`).
6. Mensaje "No hay personajes vinculados" junto a tarjetas mínimas; `as-card--minimal` sin CSS.
7. La barra fija puede tapar el final de la página: agregar espacio inferior mientras está montada.
8. Plan: anotar en "Limitaciones conocidas" que un reset estando unido puede pedir "Activar
   audio" y que pausar no reinicia el sandbox. Quitar el parámetro sin uso de `render(force)`.

## C. Observaciones del usuario al probar (se completa)

- (pendiente)
