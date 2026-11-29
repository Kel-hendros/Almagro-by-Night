# Banda de sonido — Rediseño del narrador (decisiones)

Decisiones tomadas con el usuario sobre el lienzo de diseño "Banda de sonido — panel del
narrador" (filas F y G). Reemplaza la barra flotante de las rondas 2 a 6. **Nada de esto está
implementado todavía.** El control del jugador en la barra lateral no cambia.

## Idea general

- **Dirigir** pasa a una tarjeta "Banda de sonido" en Sesión Activa, en la columna derecha
  (400 px), arriba de Atajos. Columna de Personajes: 800 px. Medidas tomadas de la app real.
- **Preparar** pasa al "controlador", una ventana que se abre desde la tarjeta.
- **La barra flotante desaparece.**

## Iconografía

Los tres canales usan **siempre el mismo ícono**, en todas las pantallas: **clave de sol** =
música, **explosión** = efectos, **pluma** = yeites. Van en las filas de la tarjeta, en las
filas del personaje, en el título de cada columna del controlador y en las pestañas de la
ventana "Partituras". El ámbar queda reservado para "solo para un jugador".

## Tarjeta "Banda de sonido"

Cabecera: título y, a la derecha:
1. **Interruptor de transmisión** (prendido = verde). Es lo único que empieza y termina la
   banda. **Al prenderlo:** sale el aviso y los jugadores se pueden unir; **no suena nada solo**.
   **Al apagarlo:** se corta para todos y a los jugadores se les apaga el control; lo elegido
   queda elegido, en pausa. Reemplaza a "Lanzar banda" y "Terminar banda", que desaparecen
   como botones (también del controlador).
2. **Engranaje**: abre el controlador.
3. **Nota musical** para escuchar el narrador (tachada si no escucha), con un **punto verde**
   encima cuando la transmisión está prendida. No hay texto "En vivo".

**No hay pausa general.** Cada sonido se prende y se pausa con su propio control, para que no
se escape ningún sonido que el narrador no quiso.

Cuerpo: **tres filas, una por canal.** Íconos: **clave de sol** = música, **explosión** = efectos,
**pluma** = yeites (se usarán íconos reales de la librería; la clave de sol hay que dibujarla).
Cada fila, de izquierda a derecha:
1. Ícono del canal (es un botón: abre la lista de ese tipo).
2. Indicador de "sonando": tres barritas animadas (respetar `prefers-reduced-motion`).
3. Nombre de lo elegido (blanco si suena, gris si está en pausa).
4. **Una vez / loop** (flecha con tope / infinito). También en la música.
5. **Play / pausa** de ese sonido.
6. **Volumen**: cinco barritas escalonadas (control grueso, no un deslizador fino).

No se muestra: el título grande de la canción, "n de m escuchando", la playlist, "Siguiente",
"Lanzar banda", "Terminar banda", pausa general, títulos de canal.

Estados: partida vacía (interruptor apagado y deshabilitado; botón "Preparar la partida"),
transmisión apagada (se puede dejar todo elegido, con modo y volumen, pero el play está
deshabilitado: confirmado), transmisión prendida sin nada sonando, y
transmisión prendida con sonidos.

## Reglas de reproducción

- **Un sonido por canal** (música, efecto, yeite), tanto para todos como para cada jugador.
  Lo garantiza la interfaz; **no** se agrega restricción en la base.
- La **mezcla** (volumen por sonido) es de los narradores. Cada oyente tiene además su volumen
  general propio.
- **Una vez / loop es una propiedad de la reproducción, no de la partitura.** No guardar el modo
  en `chronicle_scores`.
- Pausa por sonido: hay que guardar el estado de pausa por capa (hoy la pausa es solo global).
  La pausa global (`playing` de la banda) deja de usarse desde la interfaz.
- La playlist no avanza sola. Si la música está en "una vez" y termina, queda en silencio.
- Un sonido recién elegido arranca en loop (supuesto mío, sin confirmar).

## Lista al tocar el ícono de un canal

- Se abre **hacia la izquierda** del ícono, sobre la columna de personajes (en el dibujo está
  corrida hacia abajo solo para poder ver los controles).
- Muestra los elementos de ese tipo que están **en la partida**, en el orden de la playlist, con
  un campo de búsqueda. El que suena va marcado.
- Acciones por elemento: **play** (suena ahora para todos), **+** (queda elegido en pausa),
  **usuario** (despliega "Solo para…" con una línea por jugador).
- Cada línea de jugador tiene lo mismo que lo general: **play** y **+**. Sin control de modo ahí.
- **El "+" siempre pisa lo que había en ese canal**, igual que el play (general e individual).
  Es una regla de funcionamiento: no se aclara con texto en la pantalla.

## Tarjeta de personaje (roster)

- Línea de audio: punto verde "Escucha lo de todos"; punto rojo "Sin audio: no se unió"; o
  borde ámbar "Escucha algo propio".
- Lo propio del jugador se muestra con **las mismas filas que la tarjeta de la banda** (ícono,
  barritas de sonando, nombre, una vez/loop, play/pausa, volumen), en ámbar, más un **tachito**
  para quitarlo y volver a lo de todos (la app usa siempre tachito para eliminar).
- Sin flecha de desplegar. El ícono del canal en estas filas no es botón.

## Controlador (lienzo F1/F2)

Es **solo para preparar**. No transmite nada: la transmisión, el play para los jugadores, el
modo y los volúmenes están en la tarjeta.

- Tres columnas fijas: Playlist, Efectos, Yeites, con un botón **+** a la derecha del título de
  cada una. Sin botón "Biblioteca".
- El **+** abre una sola ventana "Partituras", filtrada por ese tipo: click en una fila la suma
  o la saca de la partida; "+ Cargar partitura" carga una nueva (de a una, con el tipo ya
  elegido); lápiz para editar; borrar adentro de editar; filas de una línea; pestañas por tipo.
- **La misma fila en las tres columnas:** agarre para ordenar (seis puntitos), escucha previa,
  nombre y sacar de la partida (tachito). Sin menú "⋯", sin botón de loop y **sin lápiz**:
  editar una partitura se hace solo en la ventana "Partituras".
- **Se ordena arrastrando** desde el agarre; una línea marca dónde cae. Sin flechas de subir y
  bajar (el usuario las rechazó). Con teclado: Alt + flecha arriba/abajo sobre la fila.
- **El play de la fila es una escucha previa, solo para el narrador.** Lleva **borde punteado**
  para distinguirlo del play de la tarjeta, que transmite. Suena en su navegador,
  con la transmisión prendida o apagada, y nunca cambia lo que escuchan los jugadores. Mientras
  suena, el botón pasa a detener. De a una por vez (supuesto mío, sin confirmar).
- Marcas de fila: sonando en la transmisión (borde + las mismas barritas animadas de la
  tarjeta, antes del nombre), sonando solo para alguien (lo mismo en ámbar). Las barritas van
  **solo en lo que suena**; lo demás no lleva barritas quietas. Sin ícono de parlante (se
  confundía con volumen). Son informativas: se manejan desde la tarjeta.
- Con la partida vacía la transmisión no se puede prender.
