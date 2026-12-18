# Alturas en Atlas 2D

Las alturas se miden en metros desde el suelo del mapa, independientemente de la escala de la grilla. Los mapas anteriores conservan el bloqueo sin límite. La vista del Narrador mantiene sus permisos. La previsualización de jugador usa los ojos de las fichas que controla.

| Control | Dato | Comportamiento |
| --- | --- | --- |
| Iluminación → Dibujar muros → clic derecho → Altura | `map_walls.elevation` y `wall_height` | Base y alto del tramo. La base cuenta, el borde superior queda libre. Sin alto se extiende hacia arriba. Sin ninguno de los dos datos se extiende también hacia abajo. |
| Editar token → Elevación de los pies | `map_tokens.elevation` | Cero en el suelo. Admite valores negativos. |
| Editar token → Estatura | `map_tokens.body_height` | Por defecto 1,80 m. El movimiento se frena si alguna parte del cuerpo se superpone con el muro y el tramo bloquea el paso. |
| Editar token → Ojos desde los pies | `map_tokens.eye_height` | Por defecto 93 % de la estatura, con tope en la cabeza. La visión y la luz que lleva la ficha usan la elevación de los pies más esta medida. |
| Panel de luz → Elevación | `map_lights.elevation` | Altura del foco fijo. Si se deja sin configurar se usa 0 m. |

La selección de muros permite modificar la base y el alto de a 10 cm o aplicar una medida común. **Sin límite** borra las dos medidas. La opción **Limitado** conserva su regla de cuántos obstáculos se ven a través. Las puertas abiertas conservan el paso. Los canales de luz, visión y movimiento se siguen configurando por separado.

Un murete de 1,20 m puede frenar al personaje, dejarlo mirar por encima y tapar una lámpara a 80 cm. Una viga que empieza a 2,10 m deja pasar un cuerpo de 1,80 m parado en el suelo. Si se eleva 50 cm, choca con la viga.

Esta etapa usa cortes horizontales por observador y por fuente. No calcula rayos inclinados al piso ni la parte visible del cuerpo de un objetivo. La regla y los costos de movimiento siguen en el plano. Los decorados conservan sus opciones existentes. El formato de escenario admite los mismos campos opcionales en `map_walls` y `map_lights`. Los personajes se editan en la partida.

## Desarrollo local

Con Supabase local ya inicializado, aplicar en esa instancia `sql/map_heights.sql` después de `map_walls_lights.sql` y `map_tokens_elevation_rotation.sql`. Actualizar `sql/map_import_scenario.sql` si se usa el importador. Las columnas nuevas admiten nulos y no modifican los datos existentes.

Desde la raíz, en una red privada de confianza, reemplazá la IP del ejemplo por la de la máquina que ejecuta Docker.

```sh
python3 scripts/serve-local.py --project localdb --bind 192.168.1.77 --port 8000
```

En ambas máquinas abrí la URL que imprime el servidor. La API de Supabase local también debe ser accesible desde la otra máquina. Usá cuentas de prueba. Sin `--bind` el servidor escucha solo en esta máquina. Para operaciones que necesitan Web Crypto, como importar un archivo, usá localhost o HTTPS.

Los cambios en la escena se sincronizan por Supabase. Para cambiar el código del motor, ejecutá `npm run build` desde `map-engine` y recargá la página. Para comprobar las reglas, ejecutá `node scripts/alturas.mjs` en esa misma carpeta.

## Encuentros con mapa 3D

En una escena sin `map_scenes.volume` se usa el mapa habitual de Atlas y no se descarga Three. La migración `sql/map_volume.sql` agrega una referencia opcional al escenario. El prototipo del gabinete se cargó en la base y el almacenamiento locales.

Con un paquete `babn.room/1` válido, el encuentro entra en **Sala**. El narrador mira desde la cámara del archivo y el jugador desde los ojos de su primera ficha controlable. **Cenital** usa una cámara ortográfica sobre los mismos GLB, sin techo. Cada pantalla elige su cámara. Arrastrá el deslizador entre **Sala** y **Cenital** o usá **Alt + rueda** sobre el mapa para detenerte en cualquier punto del recorrido. Un clic en cada extremo recorre la distancia restante.

**Regla** mantiene la perspectiva elegida. El clic izquierdo mide en el piso con la escala y el ajuste de Atlas. Podés trazar esquinas, usar Alt para invertir el ajuste y conservar una distancia como narrador. El trazo sigue al suelo al cambiar de cámara. Las áreas, los alcances, la edición de medidas conservadas, el dibujo y la iluminación se trabajan en Cenital. Salir de Cenital con una herramienta exclusiva del plano activa Mover.

### Controles del mouse

- En 2D, Cenital y Sala el izquierdo interactúa y el arrastre derecho navega. La rueda ajusta el zoom. El clic derecho sin arrastrar sobre una ficha conserva el menú según los permisos.
- En Sala, arrastrá con el derecho para mirar alrededor. El narrador también puede mantener Mayús y arrastrar con el derecho en vertical para cambiar su altura. En primera persona la altura sigue a los ojos del personaje. Volvé a pulsar **Sala** para recuperar el encuadre inicial.
- Los encuentros 3D empiezan con **Mover → Ajustar** desactivado. Al activarlo, tanto Sala como Cenital ajustan el destino a la grilla. Los mapas 2D conservan el ajuste inicial. La regla de movimiento usa la misma opción que el arrastre.
- Con **Mover**, el izquierdo selecciona y arrastra fichas permitidas, y un clic en una puerta vinculada usa las reglas de Atlas. En primera persona se puede solicitar una puerta e interactuar con las fichas permitidas. Para mover personajes hay que pasar a Cenital.
- En 2D y Cenital el derecho desplaza el mapa para ambos roles. El izquierdo queda disponible para la herramienta activa.

### Grilla y señales

Al vincular por primera vez un paquete de Blender, la casilla arranca al 100 %. Cubre un metro de Blender por lado y vale un metro de juego. El Narrador puede cambiar **Mapa y grilla → Tamaño de casilla (%)**. El ajuste se guarda en la escena y se conserva al actualizar el manifiesto.

Al 200 %, cada casilla cubre dos metros de Blender por lado. Una ficha mediana sigue ocupando una casilla. La regla y el movimiento cuentan 3,5 metros de juego entre dos puntos separados por siete metros de Blender. Los muebles conservan sus transformaciones y las fichas su centro en el plano. Cambiar la escala no alinea objetos ni fichas. Las alturas de los personajes y de las luces de Atlas se expresan en metros de juego.

La visibilidad de la grilla se ajusta con el mismo deslizador de Atlas. Las líneas se dibujan sobre la tarima y la alfombra, con el tamaño y los desplazamientos de la escena. Mostrar la grilla y ajustar las fichas son opciones independientes.

En juego, un doble clic con **Mover** señala un punto. La cámara 3D localiza la superficie bajo el cursor y transmite las coordenadas del plano de Atlas. En Sala el Ankh mide 1,80 m y cae por un haz del color del participante. Al tocar el suelo se ilumina el halo y se expanden las ondas. Con movimiento reducido aparece directamente en el suelo. El efecto es visual y no modifica la iluminación ni la visión. Cenital y los mapas 2D conservan el marcador clásico.

### Retratos y luz

Al subir la cámara el arco se inclina, el borde inferior se redondea y el encuadre pasa de la figura al rostro. La base conserva el diámetro y la silueta que proyecta sombras mantiene la altura del personaje. La cámara cenital se encuadra sobre la tarima. Atlas recibe el arrastre y dibuja el nombre, la altura y los controles. El tamaño visual del medallón no altera la distancia de movimiento.

Las sombras de los focos usan un mapa de profundidad por luz y filtrado PCF. Se omite el muestreo del color de la sombra para reservar texturas para los materiales. El techo y el exterior se recortan por cámara. Ambas vistas comparten las fuentes de luz, los objetos que proyectan sombras y el acabado de imagen. Para el gabinete se adaptaron la dirección lunar del panorama de Balvanera, el haz del ventanal, la lluvia exterior, el polvo, el halo de las luces, el grano y la viñeta. Los valores visuales se configuran en el visor. El panel de ambiente del laboratorio sigue fuera de Atlas.

### Datos del encuentro

- `volume.format` vale `babn.room/1`. `volume.manifest` indica la ruta relativa al bucket `encounter-assets`, en la forma `carpeta/<sha256>.json`. Los GLB autocontenidos están en esa carpeta. Cada modelo se carga una vez y sus instancias comparten geometrías y texturas.
- El manifiesto contiene `room` (cámara, ambiente, instancias y matrices en orden de filas), `models` (clave de biblioteca a nombre de GLB) y `catalog` (propiedades visuales). Los nombres con hash identifican la versión exportada. Cambiar la referencia requiere volver a abrir la escena.
- `volume.origin` es el punto en píxeles que corresponde a X y Z cero. En el gabinete es `[750,500]`. Un metro de Blender equivale a 100 unidades del plano de Atlas. La posición exportada X 1, Z −1 cae en (850, 400) con cualquier tamaño de casilla. Y es la altura en metros.
- Cada luz colocada en Atlas se dibuja a partir de su propia fila en `map_lights`. Moverla, cambiar su altura, apagarla o borrarla deja los objetos en su lugar. Los candelabros y la lámpara son decorado. El aspecto de sus mechas y su pantalla viene del modelo. Se descartan los focos que traen esos GLB para evitar duplicar la iluminación.
- `volume.bindings` se usa únicamente para abrir y cerrar la hoja de la puerta desde el muro de Atlas. La luz de luna y el rebote forman parte de la ambientación del paquete.
- El reparto vive en `map_tokens`. `volume.portraits` admite un recorte opcional por ficha con izquierda, arriba, ancho y alto en píxeles. Por nombre de archivo, `volume.closeups` indica el cuadrado del rostro con izquierda, arriba y lado en píxeles. `volume.portraitStyles` conserva los ajustes de brillo (`gain`) y encuadre (`coverage`) del retrato original. El jugador controla a Julián por la ficha de personaje vinculada. El narrador conserva a Liandra y Maurice.

### Alcance de la prueba

Las mallas no aportan colisiones. El movimiento y la regla usan los muros de Atlas. Los retratos consultan la visibilidad del motor. Los muebles se ocultan por su punto de origen. La arquitectura y el piso todavía no se recortan por fragmento con la niebla. Las sombras visuales provienen de la geometría y las luces de Three. Dibujar un muro de reglas no construye una pared de madera ni produce una sombra física.

La carga del paquete aún es manual. No se genera una imagen 2D ni se convierte un escenario plano a 3D. Los datos de prueba y los retratos quedan fuera del repositorio. En esta prueba el bucket local es público para quien tenga acceso a la red y a las URL.

El módulo usa WebGPU cuando está disponible y WebGL 2 para la conexión HTTP por IP local. Para compilar, ejecutar `npm run build` en `map-engine`. La prueba `node tests/map-encounters/volume.mjs` corre desde la raíz con Playwright y Chrome y no usa la base.
