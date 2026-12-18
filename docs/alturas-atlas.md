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

## Primera vista 3D en Atlas

El selector **2D / 3D** está en la cabecera del encuentro. La elección, el ángulo de la cámara y **Corte** son locales a cada pantalla. Se puede dirigir en 2D y jugar en 3D en la misma escena. La vista inicial sigue siendo 2D. La calibración de grilla vuelve al plano.

- La inclinación se ajusta entre 15° y 54°. El zoom y el desplazamiento siguen disponibles. **Corte** baja las paredes laterales y las del frente y marca con una guía los límites transitables. No cambia los bloqueos ni guarda una nueva altura.
- En **Iluminación → Dibujar muros**, el clic derecho en la base del tramo abre las opciones de bloqueo y altura. Un muro sin altura se representa con 2,6 m para que se vea. La regla de bloqueo sigue sin límite.
- La ficha se puede agarrar por el peón o la base. Las mallas son visuales. Tanto la colisión como el alcance y la medida se calculan en las coordenadas originales del mapa, con los obstáculos ya configurados en Atlas.
- El suelo, el mobiliario, la niebla, la memoria y la iluminación siguen dibujándose en el plano de Atlas. La capa 3D añade volúmenes de referencia para los muros, puertas, ventanas, personajes y focos. Consulta la luz y visibilidad de Atlas y recorta los tramos por muestras. No hay sombras volumétricas ni importación de modelos GLB en esta etapa.

El módulo de Three.js se descarga al elegir 3D. Intenta usar WebGPU si el navegador lo ofrece y admite WebGL 2 para navegadores sin WebGPU, incluida la conexión HTTP por IP local. Para generar los tres archivos del motor, instalar las dependencias actualizadas y ejecutar `npm run build` en `map-engine`. La prueba `node tests/map-encounters/volume.mjs` se ejecuta desde la raíz con Playwright y Chrome, sin conexión a la base.
