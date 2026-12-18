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

Cada encuentro con un paquete `babn.room/1` válido empieza en cenital. La cámara es local a cada pantalla. Su posición y orientación no cambian las fichas ni los permisos del encuentro.

### Navegación en 3D

- El botón izquierdo usa la herramienta activa. Con **Mover**, selecciona y arrastra fichas permitidas o interactúa con una puerta. El arrastre derecho desplaza el tablero.
- **Mayús + derecho** gira en horizontal e inclina en vertical. El narrador orbita alrededor del punto indicado sobre el piso. El jugador orbita alrededor de su ficha. Se puede girar también en cenital.
- La rueda acerca la cámara y la lleva progresivamente a la altura de los ojos. El narrador se acerca al punto bajo el cursor. El jugador puede dejar su ficha fuera de pantalla al alejarse. Cada acercamiento vuelve hacia ella. La panorámica lateral pierde recorrido de forma progresiva en el tramo cercano.
- En primera persona, el arrastre derecho dirige la mirada y el izquierdo permite interactuar. El jugador mira desde los ojos de su personaje. Para moverlo, debe volver al tablero. El narrador puede volar libremente, incluso a través de paredes. **WASD** desplaza su cámara, **Q** baja, **E** sube y **Mayús** acelera. La barra y los atajos de edición del narrador quedan suspendidos.
- Con la rueda hacia atrás o **Escape** se vuelve al tablero conservando el rumbo de la mirada.
- La **Regla** funciona sobre el piso desde la perspectiva elegida. Las herramientas de edición de áreas, dibujo e iluminación usan la cenital alineada de Atlas. Con esas herramientas la rueda mantiene el zoom del plano. Elegí **Mover** o **Regla** para volver a inclinar la cámara.
- Los encuentros 3D empiezan con **Mover → Ajustar** desactivado. Al activarlo, la regla de movimiento y el arrastre ajustan el destino a la grilla.

### Puertas y ventanas del jugador

En el mapa 3D, las marcas siguen el centro de las aberturas de Atlas en planta, en perspectiva y desde los ojos del personaje. Las puertas comunes muestran el símbolo azul de abierta o cerrada. Las ventanas llevan cuatro paños turquesa. Para marcar una ventana, dibujá un muro que bloquee solo el movimiento. El modelo de Blender por sí solo no agrega una marca.

Las marcas tenues son informativas. Con **Mover**, un clic izquierdo sobre una puerta cerrada resaltada pide al narrador que la abra. Atlas elige el personaje que puede alcanzarla y comprueba el permiso. La marca de una puerta trabada es igual a la de cualquier otra puerta cerrada. Las puertas secretas, las aberturas fuera de la visión actual y las cubiertas por la niebla quedan ocultas.

### Grilla y señales

Al vincular por primera vez un paquete de Blender, la casilla arranca al 100 %. Cubre un metro de Blender por lado y vale un metro de juego. El Narrador puede cambiar **Mapa y grilla → Tamaño de casilla (%)**. El ajuste se guarda en la escena y se conserva al actualizar el manifiesto.

Al 200 %, cada casilla cubre dos metros de Blender por lado. Una ficha mediana sigue ocupando una casilla. La regla y el movimiento cuentan 3,5 metros de juego entre dos puntos separados por siete metros de Blender. Los muebles conservan sus transformaciones y las fichas su centro en el plano. Cambiar la escala no alinea objetos ni fichas. Las alturas de los personajes y de las luces de Atlas se expresan en metros de juego.

La visibilidad de la grilla se ajusta con el mismo deslizador de Atlas. Las líneas se dibujan sobre la tarima y la alfombra, con el tamaño y los desplazamientos de la escena. Mostrar la grilla y ajustar las fichas son opciones independientes.

En juego, un doble clic con **Mover** señala un punto. La cámara 3D localiza la superficie bajo el cursor y transmite las coordenadas del plano de Atlas. En perspectiva el Ankh mide 1,80 m y cae por un haz del color del participante. Al tocar el suelo se ilumina el halo y se expanden las ondas. Con movimiento reducido aparece directamente en el suelo. El efecto es visual y no modifica la iluminación ni la visión. La cenital alineada y los mapas 2D conservan el marcador clásico.

### Editar token → Retratos

Cada ficha conserva dos encuadres independientes sobre su imagen. **Circular** corresponde al disco de Atlas y al medallón cenital. **Pedestal 3D** es el arco vertical. Arrastrá la foto o usá las flechas con el foco en el retrato. Mayús acelera el ajuste. Cada deslizador controla el zoom de su propia imagen. La flecha de restablecer recupera el encuadre original de esa vista. Guardar aplica los cambios de la ficha y Cancelar descarta el borrador.

En un mapa 3D, el editor usa el pedestal de la partida con iluminación neutra. En uno plano muestra una referencia en lienzo que evita cargar Three. La marca dorada indica la altura de los ojos desde los pies, limitada por la estatura. Cambiar el encuadre no cambia la elevación, la visión, el tamaño de la base ni los obstáculos que puede cruzar la ficha. La estatura sí cambia el alto del pedestal y del cuerpo de juego.

Aplicar `sql/map_token_portraits.sql` antes de guardar encuadres. La columna opcional `map_tokens.portrait_frames` guarda `circle` y `arch` con centro normalizado `x`, `y` y `zoom`. En el círculo 100 % corresponde al lado menor de la imagen, en el arco corresponde al alto. Sin personalización se conserva la presentación anterior de cada mapa, incluidos los recortes heredados del paquete. Las fichas sin imagen usan iniciales y las invocaciones animadas conservan su arte.

### Retratos y luz

Al subir la cámara el arco se inclina, el borde inferior se redondea y el encuadre pasa de la figura al rostro. La base conserva el diámetro y la silueta que proyecta sombras mantiene la altura del personaje. La cámara cenital se encuadra sobre la tarima. Atlas recibe el arrastre y dibuja el nombre, la altura y los controles. El tamaño visual del medallón no altera la distancia de movimiento.

Las sombras de los focos usan un mapa de profundidad por luz y filtrado PCF. Se omite el muestreo del color de la sombra para reservar texturas para los materiales. El techo y el exterior se recortan por cámara. Ambas vistas comparten las fuentes de luz, los objetos que proyectan sombras y el acabado de imagen. Para el gabinete se adaptaron la dirección lunar del panorama de Balvanera, el haz del ventanal, la lluvia exterior, el polvo, el halo de las luces, el grano y la viñeta. Los valores visuales se configuran en el visor. El panel de ambiente del laboratorio sigue fuera de Atlas.

### Fichas y movimiento en la mesa

En los mapas 3D, al seleccionar una ficha se ilumina el bronce del pedestal y aparece un brillo ámbar dentro del retrato. Ambos efectos se calculan en el material de la pieza y acompañan la transición entre el arco y el medallón cenital. El turno enciende en rojo la moldura inferior del pedestal y conserva la flecha. Al pasar el puntero por un personaje de la lista, su ficha se ilumina en verde agua. Son señales locales y no iluminan el entorno ni modifican la visión.

En perspectiva, el nombre visible, la elevación y los estados acompañan al retrato. El narrador reconoce una ficha oculta por el rótulo «Oculto». Los indicadores del jugador siguen los permisos y la visión de la mesa. El alcance de movimiento y el área de silencio se dibujan sobre las superficies de piso. Los mapas 2D conservan sus indicadores originales.

Soltar dos veces la misma ficha en rápida sucesión conserva el último destino mientras se guardan los movimientos en orden. Las demás fichas se guardan de forma independiente. Si el servidor rechaza el último movimiento, se recupera la posición confirmada. En exploración, el jugador ve el retrato en destino mientras espera la respuesta y la visión se actualiza al confirmar el paso.

Las pruebas de Chrome `group-drag.mjs`, `exploration-sight.mjs` y `volume.mjs` en `tests/map-encounters` simulan avisos de posiciones demorados, cambios de otras fichas y pérdida de captura del puntero durante el arrastre.

### Datos del encuentro

- `volume.format` vale `babn.room/1`. `volume.manifest` indica la ruta relativa al bucket `encounter-assets`, en la forma `carpeta/<sha256>.json`. Los GLB autocontenidos están en esa carpeta. Cada modelo se carga una vez y sus instancias comparten geometrías y texturas.
- El manifiesto contiene `room` (cámara, ambiente, instancias y matrices en orden de filas), `models` (clave de biblioteca a nombre de GLB) y `catalog` (propiedades visuales). Los nombres con hash identifican la versión exportada. Cambiar la referencia requiere volver a abrir la escena.
- `volume.origin` es el punto en píxeles que corresponde a X y Z cero. En el gabinete es `[750,500]`. Un metro de Blender equivale a 100 unidades del plano de Atlas. La posición exportada X 1, Z −1 cae en (850, 400) con cualquier tamaño de casilla. Y es la altura en metros.
- Cada luz colocada en Atlas se dibuja a partir de su propia fila en `map_lights`. Moverla, cambiar su altura, apagarla o borrarla deja los objetos en su lugar. Los candelabros y la lámpara son decorado. El aspecto de sus mechas y su pantalla viene del modelo. Se descartan los focos que traen esos GLB para evitar duplicar la iluminación.
- `volume.bindings` se usa únicamente para abrir y cerrar la hoja de la puerta desde el muro de Atlas. La luz de luna y el rebote forman parte de la ambientación del paquete.
- El reparto vive en `map_tokens`. `volume.portraits` admite un recorte opcional por ficha con izquierda, arriba, ancho y alto en píxeles. Por nombre de archivo, `volume.closeups` indica el cuadrado del rostro con izquierda, arriba y lado en píxeles. `volume.portraitStyles` conserva los ajustes de brillo (`gain`) y encuadre (`coverage`) del retrato original. El jugador controla a Julián por la ficha de personaje vinculada. El narrador conserva a Liandra y Maurice.

### Alcance de la prueba

Las mallas no aportan colisiones. El movimiento y la regla usan los muros de Atlas. Los retratos consultan la visibilidad del motor. Los muebles se ocultan por su punto de origen. Para el jugador, una textura de visibilidad muestrea la función de Atlas al cambiar la visión, la niebla o el rol. Recorta piso, alfombras y grilla. Los muros, puertas y ventanas conservan un margen para que se vea el marco del lado visible. La resolución es de hasta 16 muestras por metro de Blender, con un presupuesto aproximado de 65 mil muestras por escena. El suavizado del borde se calcula hacia adentro sobre la máscara, sin ampliar la zona visible ni difuminar los objetos. En el zoom, la cámara ajusta el plano de recorte cercano a su altura sobre el escenario para distinguir superficies separadas por milímetros. El Narrador conserva la vista completa. Las sombras visuales provienen de la geometría y las luces de Three. Dibujar un muro de reglas no construye una pared de madera ni produce una sombra física.

La carga local se realiza por línea de comandos. No se genera una imagen 2D ni se convierte un escenario plano a 3D. Los datos de prueba y los retratos quedan fuera del repositorio. En esta prueba el bucket local es público para quien tenga acceso a la red y a las URL.

El módulo usa WebGPU cuando está disponible y WebGL 2 para la conexión HTTP por IP local. Para compilar, ejecutar `npm run build` en `map-engine`. La prueba `node tests/map-encounters/volume.mjs` corre desde la raíz con Playwright y Chrome y no usa la base.

### Mapa de varias habitaciones

La prueba Pasaje de las Violetas usa la misma versión del visor que el gabinete. Combina tres piezas de parquet y dieciséis tramos de mosaico. Cada instancia de tipo `floor` aporta su rectángulo en XZ al encuadre, la grilla, el zoom del Narrador y los indicadores. El espacio entre piezas queda fuera de las superficies. El tipo antiguo `hall` se traduce a piso compuesto al cargar la biblioteca.

### Máscara de cámara en perspectiva

La vista inclinada recorta el primer plano de forma continua. La máscara sigue el punto de mira y el ángulo de la cámara del narrador aun sin fichas seleccionadas. Para el jugador, el centro del recorte se acerca a su personaje durante el zoom y sigue aplicándose la visibilidad de Atlas. La máscara se desactiva en planta y en primera persona.

Un cilindro despeja el espacio entre la cámara y el punto de mira, cerca de la base de la ficha. Mantiene un ancho de juego independiente del tamaño de la ventana y de la distancia de la cámara. Las paredes, puertas y ventanas conservan al menos 10 cm de zócalo. Un plano vertical limita el recorte a 3 cm del punto de mira hacia la cámara. Así, al girar, el recorte y su borde oscuro quedan siempre por delante del foco. El corte se prolonga hacia arriba para evitar dejar estantes suspendidos. El radio de referencia es de 95 cm de juego, limitado a entre 65 cm y 1,65 m del modelo. El cilindro se cierra gradualmente al volver a cenital o entrar en primera persona.

Los muebles de tipo `decor` de más de 1,50 m de alto admiten el mismo corte que las paredes. Los más bajos conservan el primer metro para mantener visibles las mesas. Estas alturas corresponden al modelo de Blender. El borde del corte se oscurece en una franja de 12 cm. Los clics, las señales y los nombres usan el mismo límite de corte. Las sombras, las reglas de paso y el estado de las puertas siguen siendo los de la escena.

El alcance actual es un nivel de pisos rectangulares alineados a los ejes. Un piso en L se arma por tramos. Las mallas de mobiliario se pueden girar libremente. Para el mapa local sin imagen se usan 3000 × 2000 unidades. Ajustar el origen para que los tramos queden adentro.

En un escenario abierto, la calle, las veredas y los callejones jugables son pisos (`floor`), igual que el salón. Las fachadas próximas forman parte del tablero y se dibujan con sus tramos de Atlas. El cordón no implica un muro. Reservar `exterior` para el cielo y la ciudad distante que pueden desaparecer al alejarse. En un escenario cerrado, los pisos pueden terminar en los muros del local y el paisaje visto por la ventana puede ser enteramente decorativo.

### Exportación e importación local

Los scripts de `scripts/volume-local` usan Blender 5.3, Python 3 y el proyecto Supabase local `localdb`. No se envían archivos a producción. El paquete experimental `.babn3d` es un ZIP con GLB autocontenidos y manifiesto `babn.room/1` identificados por SHA-256, más `atlas.json` con el origen y las reglas de colocación. El importador exige referencias válidas, IDs únicos, matrices invertibles, al menos un piso y una relación uno a uno entre las hojas y las puertas de reglas. Rechaza una bisagra a más de 35 cm de ambos extremos de su tramo.

- En la escena de Blender, `roomId` nombra el paquete, `ambient` controla la base visual, `atlasAmbient` fija el ambiente de reglas y `origin` es el par de coordenadas del cero del modelo en Atlas.
- Una instancia independiente lleva un `babn_id` persistente y único. Su colección lleva `assetId` y `kind`. Para una puerta, `angle` indica el giro en grados y un único nodo tiene la propiedad `role` igual a `leaf`. Una colección con `libraryFile` reutiliza un GLB de `biblioteca/base.json` junto al archivo de Blender. Para publicar un modelo nuevo se omite ese campo.
- Los marcadores independientes `rule=solid` y `rule=door` usan su ubicación como inicio y elevación, `end` como el extremo en XY de Blender y `height` como altura. Para una puerta, `bind` contiene el ID de la instancia y `open` su estado inicial. La opción `locked=true` en el marcador de una puerta cerrada importa la cerradura de Atlas. Si se omite, queda sin llave. Las luces `rule=light` llevan `color`, `power` y `dim` en metros. Los marcadores pueden estar en una colección oculta. Se leen las transformaciones locales sin padres ni restricciones.
- Los modelos y el manifiesto se comparten dentro de la carpeta indicada por `--biblioteca`. En la prueba se usó la carpeta existente del gabinete. Los personajes se colocan en Atlas después de importar.

```sh
blender -b mapa.blend --python-exit-code 1 -P scripts/volume-local/exportar.py
python3 scripts/volume-local/importar_local.py mapa.babn3d
python3 scripts/volume-local/importar_local.py mapa.babn3d --crear "$CRONICA_LOCAL" --biblioteca gabinete
```

Sin `--crear` solo se valida. La última orden necesita Docker, Supabase CLI y la cuenta de prueba narrador@atlas.test con acceso a la crónica. Cada ejecución crea un borrador nuevo, incluso al reutilizar todos los modelos. Atlas permite un encuentro en juego por crónica.

### Ambiente 3D desde Blender

Las propiedades personalizadas de la escena viajan en `room.atmosphere`. El exportador convierte el vector de Blender a los ejes de Atlas. La ambientación es visual. Las reglas de iluminación y visibilidad siguen en Atlas.

| Propiedad de escena | Valor inicial | Uso |
|---|---|---|
| `moonDirection` | [0, 1, 1] | Vector XYZ hacia la luna, con Z positivo. Una luz direccional y un mapa de sombras cubren los pisos de la escena. |
| `moonPower`, `moonColor` | 0, #80baff | Intensidad y color de la luz exterior. Cero apaga luna y haces. |
| `skyColor`, `groundColor` | #c6e6ff, #c19783 | Colores del cielo y del rebote inferior de la luz hemisférica. La intensidad usa `ambient`. |
| `rain` | 0 | Propuesta al importar. El importador local pasa 0 a Despejado y los valores positivos a Lluvia en Atlas con densidad `min(1, rain/2.5)`. El viento arranca a 135° y 30 %. |
| `dust` | 0 | Densidad del polvo sobre las secciones de piso. 1 equivale a cinco partículas por metro cuadrado, con un máximo de 192 por escena. |
| `haze`, `beamDepth` | 0, 6 | Intensidad y profundidad en metros del haz visual por las ventanas orientadas hacia la luna. Hasta 128 haces visibles. Es una aproximación por profundidad y no calcula sombras volumétricas internas. |

Los colores se escriben en hexadecimal de seis dígitos con #. Las intensidades admiten valores de 0 a 100 y la profundidad debe superar 0,2 m, hasta 100 m. El formato anterior sin estos campos conserva el ambiente nocturno cuando hay una ventana y un foco de ambiente importado.

### Hora del día e iluminación ambiental

En **Iluminación → Hora del día**, Atlas guarda un único valor de luz ambiental. El visor 3D usa los mismos niveles para el narrador y los jugadores. Los valores intermedios del deslizador interpolan las condiciones de luz.

| Hora | Luz ambiental | Resultado con iluminación dinámica |
|---|---:|---|
| Día | 100 % | Cielo diurno, sol alto y luz directa cálida. |
| Anochecer | 50 % | Cielo rosado y sol bajo, con sombras largas donde llega la luz. |
| Noche | 15 % | Vuelve el cielo del modelo y la iluminación lunar configurada en Blender. |
| Oscuridad total | 0 % | Se apagan el cielo, la luz ambiental y la direccional. Las fuentes locales siguen sus propias reglas. |

El selector de color tiñe la luz ambiental. La lluvia aumenta la nubosidad y atenúa el sol. Con iluminación dinámica desactivada se usa la referencia diurna neutra. La altura del sol es una decisión visual, sin reloj ni cálculo astronómico. La dirección horizontal se toma de `moonDirection`. Una única fuente direccional proyecta sombras y orienta los haces de las ventanas. La altura del sol y los obstáculos pueden dejar un ventanal en sombra.

En Blender, asigná `role=sky` a la malla del cielo dentro de una colección `exterior`, separada de fachadas y azoteas. El visor también reconoce cúpulas antiguas sin etiqueta que envuelven el tablero. Las fachadas con color nocturno pintado se aclaran de día. Sus ventanas pintadas no son luces de Atlas.

### Clima durante la partida

En **Iluminación → Clima**, el narrador decide si llueve y ajusta la densidad, la velocidad y la dirección del viento. Se usa el mismo `map_scenes.weather` que en 2D, compartido en vivo con los jugadores. Si está vacío, el cielo queda despejado aunque el paquete original tuviera lluvia. Los otros cinco efectos climáticos mantienen su representación plana. La luz ambiental y el clima se ajustan por separado.

El visor proyecta cada pieza rectangular de techo (`ceiling`) sobre las secciones de piso. Las áreas descubiertas reciben las gotas en perspectiva, hasta 6144 por escena. Marcá como `indoor=true` un piso interior sin techo que deba permanecer seco. Para una cubierta en L usá dos piezas rectangulares alineadas con los ejes. La cobertura se determina al cargar y no crea paredes de movimiento ni modifica la visión. La lluvia usa la máscara de visión del jugador y se desvanece hacia la vista cenital.

Si hay piso descubierto al otro lado de una ventana, desde adentro se ven las mismas gotas de la calle. Para una ventana con exterior de decorado se dibujan gotas detrás del vidrio, hasta 384 por ventana. El gabinete antiguo conserva este último método.

La colección `window` mira al exterior por +Y local en Blender. Marcá el vidrio con `role=glazing` para determinar el rectángulo de la abertura y dejar pasar la luz. Sin vidrio se toma el tamaño completo. La propiedad `indoor=true` de la colección excluye las ventanas interiores de lluvia y haces. El decorado `exterior` y la lluvia aparecen gradualmente al bajar a perspectiva y se ocultan en cenital. Cruzar el límite de un piso no corta la calle. Si el narrador vuelve de la cámara libre desde fuera del tablero, el foco regresa a la superficie jugable más cercana durante el zoom. Podés instanciar distintos exteriores y ventanas sin asociación por nombre. Para el icono y el bloqueo de movimiento agregá por separado un tramo `rule=window` con `end` y `height`. Se importa como muro sólido de Atlas con `blocks=movement`.
