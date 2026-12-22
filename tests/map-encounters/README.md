# Encuentros de la crónica

Pruebas locales desde la raíz del repositorio con Node 24 o posterior. Las dependencias se instalan en una carpeta temporal y las pruebas solo leen los archivos del proyecto.

```sh
pruebas=$(mktemp -d)
npm install --prefix "$pruebas" --ignore-scripts @electric-sql/pglite@0.6.3 jsdom@31.2.0
cp tests/map-encounters/*.mjs "$pruebas/"
node "$pruebas/database.mjs"
node "$pruebas/interface.mjs"
```

La primera ejecuta el SQL de escenas, la consulta de la ficha y la migración de encuentros dos veces sobre PostgreSQL en memoria. Simula la identidad, las tablas previas y la entrega de avisos de Realtime. La segunda usa los fragmentos y controladores reales con Supabase y el renderizador simulados.

Con las dependencias del motor instaladas, ejecutar también `node scripts/grid-scale.mjs` desde `map-engine` para comprobar la regla, el movimiento y las luces al cambiar la escala. En la misma carpeta, `node scripts/duplicate-light.mjs` prueba el menú contextual de una luz, la edición múltiple, los atajos de copia, la ubicación y el estado de las copias, deshacer y rehacer.

Desde `map-engine`, `node scripts/atlas-online.mjs` prueba las colisiones, la visión desde la posición alcanzada, el ajuste a la grilla y el movimiento libre del narrador. Para comparar con otra versión, agregar la ruta al repositorio de Atlas como argumento.

Desde `map-engine`, `node scripts/wall-blocking.mjs` prueba las ocho combinaciones de **Bloquea**, la selección mixta y los cortes. Con dos sesiones, dejar solo **Paso** marcado y comprobar que el jugador ve a través del muro pero se frena. Activar **Visión** y **Luz**, desmarcar **Paso** y recargar. El jugador debe poder cruzar y descubrir el otro lado al pasar.

Para probar la edición de ventanas, ejecutar `node scripts/window.mjs` desde `map-engine`. En el mapa, como narrador, elegir **Iluminación → Dibujar muros**. Hacer clic derecho en un muro, elegir **Colocar ventana**, mover la vista previa y confirmar con un clic. Desde una sesión de jugador se debe poder mirar a través del tramo sin cruzarlo. Con **Quitar ventana** el tramo vuelve a bloquear la visión.

Para los pedidos de apertura, ejecutar `node scripts/door-requests.mjs` desde `map-engine`. Con dos sesiones en el mismo encuentro, acercar un PJ a una puerta cerrada y pulsar su ícono. Verificar el **!** en la puerta del narrador. Probar zoom, desplazar el mapa hasta dejar la puerta fuera de la vista y pulsar la marca del borde. Comprobar que la puerta sigue cerrada, cerrar la tarjeta con Escape, esperar un minuto y volver a pulsar la marca. Rechazar, volver a pedir y aceptar. Probar también dos puertas a la vez y dos PJ ante la misma puerta. La cantidad debe bajar al rechazar uno. Con una traba, solo el narrador debe ver **Destrabar y abrir**. Verificar que la apertura se vea en ambas sesiones, que al alejarse se retire un pedido pendiente y que no aparezcan marcas de jugador en puertas secretas, en la oscuridad o en la niebla.

Para probar el arrastre de tokens en Chrome, compilar el motor y ejecutar desde la raíz con Chrome instalado. Usa dos vistas del motor con el canal y el guardado simulados. Verifica que la selección se mueva en conjunto, que el otro cliente reciba las posiciones durante el arrastre y que un movimiento individual posterior no desplace al grupo.

```sh
npm --prefix map-engine run build
npm install --prefix "$pruebas" --ignore-scripts playwright@1.65.1
cp tests/map-encounters/group-drag.mjs tests/map-encounters/shrouds.mjs tests/map-encounters/exploration-sight.mjs tests/map-encounters/player-memory.mjs "$pruebas/"
node "$pruebas/group-drag.mjs"
node "$pruebas/shrouds.mjs"
node "$pruebas/exploration-sight.mjs"
node "$pruebas/player-memory.mjs"
```

La prueba de visión coloca un enemigo detrás de una cortina. Simula arrastrar el PJ en dos pantallas, volver al origen, esperar la respuesta de la mesa y recibir un rechazo. El enemigo solo aparece al confirmar el cruce con el gasto de metros. Al cambiar a combate se comprueba que la visión vuelva a acompañar el arrastre.

La prueba `player-memory.mjs` compara las imágenes guardadas en una escena de cuatro salas con dos jugadores, un ghoul con visión y un PNJ oculto. Comprueba la recarga tras perder el control del ghoul y la separación de las revelaciones manuales. `database.mjs` verifica los permisos de cada cuenta y la restricción de la memoria histórica.

Para probar **Ver como**, seleccionar un PJ y activar el ojo de la barra. Comparar con la ficha del jugador en otra ventana, cambiar de PJ sin salir de la vista y comprobar la visión de sus seguidores. Probar Esc y D. El modo de previsualización no debe mover fichas ni publicar la memoria privada como una revelación manual.

### Olvidar todo

Actualizar `sql/map_explored.sql` antes de servir el motor nuevo. En Iluminación, usar **Marcar todo como explorado** y luego **Olvidar todo**. Cancelar debe conservar el mapa. Al confirmar, verificar en dos sesiones que cada jugador conserve solo la visión actual. Recargar y comprobar que no vuelvan las áreas anteriores. Repetir desde Ajustes de iluminación. Las dos acciones requieren confirmación y afectan solo a la escena abierta. La niebla manual, los disparadores y los turnos permanecen intactos.

### Pausa y descubrimientos

Con dos jugadores en exploración, pausar desde la iniciativa plegada. Comprobar que ambos vean «Exploración pausada» en la barra sin cartel flotante, que los seguidores no puedan moverse y que al continuar se conserven metros y marcas de grupo. Configurar un PNJ con **Avisar y pausar** y un POI privado con **Avisar al Narrador**. Desde **Ver como** comprobar que no se activen. Hacer que un jugador vea el punto, verificar que la nota siga privada y descartar el aviso. Al descubrir el PNJ debe haber una sola pausa compartida. Centrar y elegir **Dejar en pausa**. Recargar como narrador y verificar que el aviso siga cerrado y la mesa pausada. Desde la barra plegada, pasar a combate y volver a exploración. Comprobar que el disparador siga consumido hasta elegir **Volver a activar**.

## Antes de publicar

Actualizar `sql/map_movement.sql` y aplicar `sql/map_discovery.sql` con `sql/map_pins.sql` ya instalado. El estado de pausa y los avisos viajan por el canal de iniciativa.

Aplicar `sql/map_explored.sql` después de `sql/map_scenes.sql`. La migración conserva la memoria común anterior sin copiarla a los jugadores.

Aplicar `sql/map_grid_scale.sql` y `sql/map_grid_opacity.sql` después de `sql/map_scenes.sql`. La visibilidad inicial es del 67 %. La columna `grid_meters_per_cell` empieza en 1 para las escenas existentes y las nuevas.

Revisar en la base de destino las políticas existentes de encounters, los permisos de la función de la ficha, el índice de un único encuentro en juego y la disponibilidad de realtime.send. La migración limita la lectura a los encuentros vinculados a una escena visible. La función de la ficha pasa a respetar esos permisos. La restricción de un único encuentro en juego por crónica pasa al índice parcial de escenas vinculadas. Así un encuentro anterior que quedó en juego no impide iniciar uno nuevo. No volver a crear el índice antiguo de encounter_bridge.sql. Las filas y archivos anteriores se conservan y siguen ocupando espacio. Eliminar un encuentro nuevo elimina su escena en cascada.

Probar con dos sesiones reales después de aplicar la migración en un entorno de prueba.

1. Crear un encuentro en Crónica → Encuentros y abrir su mapa como narrador. Verificar que el jugador no lo vea en preparación ni en Listo, incluso con el enlace directo.
2. Pasarlo a En juego. Comprobar que el encabezado de la ficha del jugador aparece sin recargar y despliega el mapa por encima de la hoja. El jugador sigue sin ver la pestaña Encuentros ni el gestor lateral.
3. Intentar activar otro encuentro. Debe conservarse el primero.
4. Volver a Listo desde el mapa y repetir desde Encuentros. Debe desaparecer el aviso de la ficha y cerrarse el mapa del jugador. Repetir tras desconectar y reconectar.
5. Verificar que un encuentro anterior sin escena no aparece en Encuentros, Archivados, Sesión Activa ni la hoja. Un enlace viejo sin escena debe volver a la crónica.


### Recursos del narrador

En Encuentros, cambiar entre Listado, Arquetipos y Decorados. Editar una imagen con márgenes transparentes, pulsar Quitar márgenes y comprobar la selección. Ajustar un borde con el puntero y con las flechas. Restablecer debe recuperar las dimensiones completas. Cancelar no debe crear archivos. Guardar copia debe conservar el decorado de origen, sus colocaciones en mapas y la transparencia del nuevo PNG. Probar también el recorte al subir un archivo nuevo.

### Zoom en la ficha del jugador

Abrir la persiana con el encuentro en juego. Acercar y alejar sobre el lienzo con la rueda y con el gesto de pinza. Repetir por debajo de 980 px de ancho, donde aparece la navegación inferior. El mapa debe cambiar de escala alrededor del puntero. El encabezado de la ficha, la iniciativa y el marco del mapa deben quedarse quietos, incluso al llegar a los límites de zoom. Cambiar el ancho de la ventana debe conservar el centro de la cámara. Cerrar y volver a desplegar el encuentro debe conservar la vista.

### Barra del jugador

Con la hoja desplegada, centrar en el PJ y medir con M a partir del token. Verificar el ajuste a la grilla y el modo libre con Alt. Soltar con Mayús, pulsar K y comprobar que no aparezcan botones para fijar medidas ni registros en `map_measures`. La ubicación y los metros disponibles del PJ deben seguir iguales. Volver con V, probar el ping y mover el token. En escritorio y móvil, comprobar que la barra deje libre **Terminar turno** y el contador de metros. En **Ver como**, elegir un PJ, centrar y medir. Al volver al Narrador, la regla completa debe permitir conservar mediciones.

### Ping compartido

Con la escena en juego, abrir la mesa como narrador y desde las hojas de dos jugadores. Hacer doble clic en distintos puntos con **Mover**. Comprobar que las tres pantallas muestren las mismas señales, cada una con su color y el nombre del personaje o «Narrador». Mover la cámara y cambiar el zoom. La señal sigue el punto o indica su dirección desde el borde hasta desaparecer. Probar también con la regla y con **Ver como** para comprobar que no envíen señales.

## Fichas e iniciativa

Agregar un PNJ y un arquetipo al mapa. Comprobar que ambos estén fuera de la lista y que sus estados sigan disponibles. Con clic derecho, elegir **Agregar** y comprobar que aparezca **Seguir en iniciativa**. Vincularlos, retirar al líder y volver a incorporarlo. Probar con el líder oculto y con un seguidor activo. Un PJ siempre queda dentro. En combate iniciado, probar **Tirar iniciativa** y **Al final** con otro participante en 0. Verificar desde la hoja que solo se vean participantes visibles.

En combate, plegar la iniciativa y avanzar varios turnos sin volver a abrirla. Solo queda visible la fila activa, con el foco al pasar el puntero y el centrado al pulsar el retrato. Probar un seguidor, una acción adicional y un PNJ oculto. El jugador no debe ver la fila del oculto ni la de otro participante en su lugar. Desplegar recupera el orden completo y al volver a exploración la barra plegada solo muestra el encabezado.

`database.mjs` aplica dos veces `sql/map_initiative.sql` y comprueba la sincronización de participantes, los permisos de tirada, la preservación de resultados, los cambios de turno y el rechazo de una versión desactualizada. `interface.mjs` cubre el mensaje de la ficha, la iniciativa cero, los datos de salud, las disciplinas, la visibilidad, Celeridad y el gasto por ronda.

Para probar con dos sesiones locales, abrir el encuentro **En juego** como narrador y la hoja de un PJ que tenga un token. Seleccionar **Combate** en la cabecera del panel. Con el mapa plegado, tirar iniciativa en la ficha. El resultado debe aparecer en el panel sin recargar. Verificar que los PNJ ocultos sólo figuren para el narrador. Tirar por los PNJ, mostrar uno e iniciar combate. Pasar de turno y comprobar el aviso de la hoja. Cada vez que el ciclo vuelve al primer personaje aumenta la ronda. En combate el jugador solo puede mover el token al que le toca actuar. La flecha de la cabecera avanza incluso con la lista plegada. Seleccionar **Exploración** y confirmar para terminar el combate.

## Exploración simultánea

Con dos PJ visibles y un seguidor del primero, mover al primer PJ hasta el límite, después mover a su seguidor y pulsar **Terminar turno**. Debe haber una única marca para ambos. Recargar la ficha y comprobar que siguen esperando. Reabrir desde el narrador, comprobar que los metros gastados se mantienen y volver a terminar. Al agotar los metros del segundo PJ se abre otra ronda sin esperar a los PNJ. Probar también un pedido de puerta en verde y en naranja, y una acción de Celeridad sin renovar el cupo de sangre.

`database.mjs` comprueba los permisos, el cambio de modo, los recorridos independientes, los límites y los envíos de rondas anteriores. `interface.mjs` verifica la selección del seguidor, los controles de grupo y la disponibilidad de pedidos de puerta. `node scripts/atlas-online.mjs` desde `map-engine` cubre el límite con ajuste a la grilla.

Para comprobar el gasto de sangre, aplicar `sql/map_initiative.sql` y usar un PJ de generación 12 con Celeridad 2 que actúe segundo. Gastar un punto normal y activar dos puntos de Celeridad. La reserva baja tres puntos y el indicador sigue en **Máximo alcanzado**. Intentar un gasto común en las dos acciones extra y al empezar la ronda siguiente con el otro PJ. Debe seguir bloqueado, incluso al recargar. Cuando empieza el turno normal del PJ, el indicador vuelve a **0 / 1** y se puede gastar otro punto.

## Estados y poderes en la mesa local

Aplicar `sql/map_magic.sql` después de `sql/map_initiative.sql`. La prueba de base ejecuta la migración dos veces. La interfaz toma las disciplinas de la ficha, de Mundo o de la copia de arquetipo del token.

1. Hacer clic derecho sobre un participante individual. Marcar Derribado y Cegado. Comprobar que ambos iconos sigan al token al hacer zoom y moverlo, y que desaparezcan en la vista del jugador cuando el narrador lo oculta.
2. Con la ficha del jugador en juego, abrir el menú de su propio PJ. Comprobar que no ofrezca edición de Atlas y que no se pueda activar un poder durante el turno de otro participante.
3. Con Ofuscación, activar primero Escondido, encender y apagar Ofuscación y verificar que Escondido permanezca marcado. Repetir sin Escondido y comprobar que se retire. Ninguna opción modifica la visibilidad del narrador.
4. Con Obtenebración 3, ajustar el diámetro de Manto de la Noche y la cantidad de Brazos del Abismo. Invocar y retirar los brazos. Solo deben retirarse los del invocador. Durante el turno de un tentáculo, arrastrarlo hasta una pared y aplicar un estado con clic derecho. Intentar mover al invocador y a otro tentáculo desde la misma ficha. Ambos deben quedar quietos. Pasar de turno mientras se arrastra y comprobar que el token vuelva al origen. Al finalizar el combate se recupera el movimiento libre. Al llegar su turno, comprobar que la barra indique **Te toca · Tentáculo 1** y que se conserve el gasto de sangre del invocador. Vincular también un PNJ con Vuelo, verificar que pueda usar sus propios poderes en su turno y que pierda el control delegado al ocultarlo o desvincularlo.
5. El Manto crea oscuridad mágica en un punto del mapa. Verificar que el diámetro en metros se conserve al cambiar la escala. Arrastrar la luna en el turno del invocador y comprobar que mover el token no arrastre el Manto. Desde otro jugador, colocar el Manto entre el PJ y un objetivo iluminado. El objetivo desaparece y vuelve a verse al retirar el Manto. Repetir en una escena oscura con el PJ y el objetivo de un lado, y una lámpara del otro. Comprobar que la lámpara común no ilumine a través del Manto y que una luz que supera la oscuridad mágica despeje solo su zona de alcance. El PJ puede cruzar el Manto y pierde la visión al entrar. El invocador conserva la visión a través de su propio Manto. La prueba de Chrome `shrouds.mjs` reproduce estos casos sin conexión a la base.
6. En el turno de un personaje con Extinción 1, activar **Poderes → Esfera de Silencio**. El círculo de 6 m de radio debe seguir al personaje al moverlo y hacer zoom. Comprobar que un token visible tenga el ícono de silencio cuando su centro esté dentro o justo en el borde y lo pierda al salir. Si hay dos esferas superpuestas, la marca debe durar hasta salir de ambas. El audio de la mesa se mantiene sin cambios.

Para comprobar **Retirar invocación**, invocar tres brazos y retirar el segundo con clic derecho desde la ficha de su invocador mientras está activo. Deben quedar el 1 y el 3 en el mapa y en la iniciativa. Al pulsar **Siguiente turno** debe actuar el 3. Repetir como narrador y comprobar que **Retirar brazos** en el invocador siga quitando todos los suyos. Un seguidor común no debe ofrecer el retiro.

## Movimiento durante el combate

Aplicar `sql/map_initiative.sql` y luego `sql/map_movement.sql` en la base local. Cada avance de iniciativa genera un identificador de movimiento independiente, incluso en las acciones de Celeridad. La reserva de sangre conserva su ciclo propio.

1. Entrar con un narrador y dos jugadores. Seleccionar el PJ activo con Destreza 4 y sin heridas. El dueño y el narrador pueden ver los radios de 16 y 32 m. Al arrastrar aparece la barra. Hacer varios tramos con cambio de dirección y comprobar que los metros se suman según la escala de la grilla.
2. Pasar de 16 m y después de 32 m. Todos los que ven el PJ deben ver **Acción utilizada** y luego **Velocidad superada**. El segundo jugador sigue sin ver la barra ni la opción de deshacer. La distancia nunca impide mover ni tirar.
3. Recargar y deshacer. Comprobar la posición inicial y el contador. Si el narrador desplazó al PJ, volver hasta ese punto y conservar los metros gastados antes de ese desplazamiento.
4. Avanzar a un PNJ visible y superar la velocidad. Solo el narrador ve los radios, el contador y los avisos. Repetir con un PNJ delegado. Las invocaciones dan la ayuda a quien las controla durante su propia acción.
5. Cambiar la salud y comprobar que los límites se ajustan. Desde Herido la zona verde desaparece. Terminar el turno y comprobar que todo se limpia.
