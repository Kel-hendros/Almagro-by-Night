# Plan: MCP de Almagro by Night ("el amiguito")

- **Fecha:** 2026-11-29
- **Rama:** `feature/mcp-cronica` (base: `main`)
- **Estado:** esperando aprobación de Gabriel

## Qué es

Un conector para que cualquier usuario de Almagro by Night pueda hablarle a Claude (u otro asistente compatible) sobre
sus crónicas. Entra con su cuenta de siempre y puede ver y hacer lo que su rol le permite en cada crónica.

Ejemplos que tiene que resolver:

- "¿Cuándo es la próxima partida de Buenos Aires by Night?"
- "¿Cuántos puntos tiene Seba en Intimidación?" (si soy narrador de esa crónica, o es mi personaje)
- "Andá armando la playlist de la próxima partida de Edad Oscura" (segunda tanda, ver abajo)

## Decisiones tomadas

1. **Corre remoto**, como una función de Supabase (`supabase/functions/mcp/`), con una dirección fija:
   `https://queitmvjucbjoeodsgqk.supabase.co/functions/v1/mcp`. Nadie instala nada.
2. **Cada uno entra como sí mismo.** Se usa el login para MCP que trae Supabase (OAuth 2.1). El usuario pega la
   dirección en Claude, se abre una pantalla de Almagro, inicia sesión y aprueba. Todas las consultas se hacen con la
   sesión de ese usuario, así que valen los permisos (RLS) de siempre.
3. **Nunca llave maestra.** La función no usa la service-role key para leer ni escribir datos. No se guarda ninguna
   credencial en el repo.
4. **No se ata a una crónica.** Lista las crónicas del usuario con su rol; las demás herramientas reciben la crónica
   (por id; el asistente la resuelve por nombre con la lista).
5. **Hojas de personaje:** la hoja completa solo la ven el dueño y el narrador de la crónica del personaje. El resto ve
   nombre y avatar. El MCP aplica esta regla en su propio código, porque hoy la base deja leer todas las hojas a
   cualquier usuario logueado (política `select_authenticated` con `true`).
6. **Sin Node en el repo.** Las funciones de Supabase corren en Deno y traen sus librerías por URL: no hay
   `package.json` ni `node_modules`, así que no hay nada que esconderle a iCloud.
7. **Licencia:** el código vive en este repo bajo AGPL-3.0. Las librerías (`@modelcontextprotocol/*`, `@supabase/*`,
   `zod`) son MIT, compatibles. Al ser un servicio en la red, la AGPL pide que el código esté disponible: ya lo está
   porque el repo es público. El `LICENSE` todavía no está en `main`; tiene que llegar antes de mergear esta rama.

## Herramientas — primera versión

Nombres en inglés y `snake_case` (convención de MCP); descripciones en español.

### Leer (cualquier participante, lo que su rol permita)

| Herramienta | Qué devuelve |
|---|---|
| `list_my_chronicles` | Mis crónicas: nombre, estado, mi rol, próxima partida |
| `get_chronicle` | Detalle de una crónica: descripción, próxima partida, participantes con rol |
| `list_characters` | Personajes de la crónica (nombre, dueño; nada más si no tengo permiso) |
| `get_character_sheet` | Hoja completa. Solo dueño o narrador de esa crónica; si no, error claro |
| `list_recaps` / `get_recap` | Recuentos de sesión |
| `list_my_notes` / `get_note` | Mis notas de la crónica |
| `list_revelations` / `get_revelation` | Revelaciones que me tocan (narrador: todas) |
| `list_encounters` | Encuentros visibles para mí, con su estado |

### Escribir

| Herramienta | Quién | Qué hace |
|---|---|---|
| `create_note` | Cualquiera | Crea una nota propia en la crónica |
| `create_recap` | Narrador | Crea un recuento de sesión |
| `set_next_session` | Narrador (hoy la base solo deja al creador) | Cambia la fecha de la próxima partida |

No hay herramientas para borrar en esta versión. Las de escribir se marcan como tales para que el asistente pida
confirmación.

### Segunda tanda (fuera de este plan)

- **Banda de sonido / playlist:** cuando `feature/banda-de-sonido` esté en `main`. Tablas `chronicle_scores` y
  relacionadas.
- Revelaciones (crear y entregar), SMS como PNJ, avisos a la mesa.
- Endurecer la política de `character_sheets` en la base (ver "Pendientes aparte").

## Cómo se arma

### 1. Función `supabase/functions/mcp/`

- `index.ts`: arma el servidor MCP por cada pedido (las funciones no guardan estado), valida el token del usuario y
  crea un cliente de Supabase con ese token. Sigue la guía oficial "Deploy MCP servers → Add authentication"
  (`withOAuthProtectedResource` + `withSupabase({ auth: 'user' })`). **El implementer tiene que leer esa guía vigente
  antes de escribir**: las versiones de las librerías cambiaron hace poco.
- `tools/*.ts`: un archivo por grupo (crónicas, personajes, documentos, encuentros). Cada herramienta es una consulta
  chica con el cliente del usuario.
- `lib/roles.ts`: una función `getMyRole(supabase, chronicleId)` que devuelve `narrator`, `player` o nada, leyendo
  `chronicle_participants` (y `chronicles.creator_id`). La usan las herramientas de escribir y `get_character_sheet`
  para dar errores claros en español en vez de un rechazo críptico de la base.
- `supabase/config.toml`: `[functions.mcp] verify_jwt = false` (la función valida el token ella misma; hace falta para
  que el asistente pueda descubrir cómo loguearse).
- Las respuestas van recortadas: listas con campos mínimos, y el detalle solo cuando se pide uno. Las hojas se
  devuelven como JSON tal cual están en `character_sheets.data`.

### 2. Pantalla de autorización en la app

- Ruta nueva `#oauth-consent` (fragmento + módulo en `features/oauth-consent/`, siguiendo el patrón
  `index/controller/view`).
- Si no hay sesión, manda al login y vuelve (ya existe `abnSetPendingRoute`).
- Muestra qué aplicación pide acceso y dos botones: Autorizar / Rechazar. Usa las funciones de `supabase.auth.oauth`
  del cliente (verificar que la versión del CDN las trae).
- Estilos por clases y variables del tema; nada inline.

### 3. Pasos manuales en el panel de Supabase (los hace Gabriel, o Claude con su OK)

1. Authentication → OAuth Server: activar.
2. Activar registro dinámico de clientes (para que Claude se registre solo).
3. Poner la dirección de la pantalla de autorización (`…/#oauth-consent` o la forma que pida el panel).
4. Publicar la función `mcp`.
5. Cambiar la firma de las sesiones a claves asimétricas (ES256/RS256): con el secreto heredado (legacy), toda
   llamada al MCP devuelve 401. Ver la sección "Cambio de firma de sesiones" más abajo.

Ninguno de estos pasos se hace sin el OK explícito de Gabriel.

## Cambio de firma de sesiones

**Por qué.** El MCP solo funciona si el proyecto firma las sesiones con claves asimétricas. Pero Supabase avisa que,
tras rotar las claves, las Edge Functions que tienen activada la verificación de JWT en el gateway pueden rechazar los
tokens de los usuarios. Por eso esa verificación se apaga en las funciones afectadas y cada una comprueba por su
cuenta quién llama.

**Qué se cambió.**
- `publish-recap-share` antes leía el usuario del token sin comprobar su firma (confiaba en el gateway). Ahora lo
  verifica con el servidor de autenticación (`auth.getUser`), igual que las demás, y toma el usuario de ahí.
- `delete-chronicle-storage-item`, `enforce-muestra-cap`, `cleanup-orphan-revelation-blobs` y
  `delete-archived-encounter` ya verificaban al usuario con `auth.getUser` antes de tocar nada con permisos
  privilegiados; no necesitaron cambios.
- `supabase/config.toml`: `verify_jwt = false` para esas cinco funciones. `public-recap-share` ya era pública.

**Orden seguro.**
1. Publicar cada función POR NOMBRE, con la verificación del gateway apagada: `publish-recap-share`,
   `delete-chronicle-storage-item`, `enforce-muestra-cap`, `cleanup-orphan-revelation-blobs`,
   `delete-archived-encounter` y `mcp` (`public-recap-share` no necesita republicarse).
2. Comprobar que la app sigue funcionando (compartir un resumen, borrar un elemento archivado, etc.) y abrir un enlace
   de resumen compartido en una ventana privada (sin sesión) para ver que carga.
3. "Rotate keys" en el panel de Supabase.
4. Volver a comprobar la app, incluido abrir un enlace de resumen compartido en una ventana privada (sin sesión) para
   ver que carga.

No revocar el secreto heredado (legacy): la clave pública de la app en `js/supabase.js` está firmada con él, y la clave
de servicio que usan las funciones del servidor también, así que revocarlo las rompería a ellas también.

## Fuera de alcance

- Cualquier cambio de SQL en producción.
- Supabase local / Playwright. Serviría para probar las herramientas de escribir con datos de mentira, pero no se monta
  acá; queda como decisión aparte.
- `features/soundtrack/`, `css/soundtrack.css`, `sql/soundtrack*.sql`: no se tocan.

## Pendientes aparte (para decidir después)

- **Política de `character_sheets`:** hoy cualquier usuario logueado puede leer todas las hojas pegándole directo a la
  base, con o sin MCP. Arreglarlo es un cambio de SQL que hay que hacer con cuidado (las pantallas que listan personajes
  de otros dependen de esa lectura).
- **`set_next_session` para narradores que no crearon la crónica:** resuelto con `sql/chronicle_next_session_rpc.sql`
  (hay que aplicarlo antes de desplegar el cambio del MCP).
- **Política de inserción de `chronicle_characters` (`cc_insert_narrator_or_owner`):** deja que el creador de una
  crónica vincule el personaje de otra persona a su crónica, algo que la app nunca hace. Hay que ajustarla para que solo
  el dueño del personaje pueda vincularlo, junto con la política de lectura de `character_sheets`. Es un cambio de SQL
  y necesita el OK de Gabriel.

## Qué probar a mano

Con dos cuentas: una narradora de una crónica (N) y una jugadora en esa misma crónica (J).

**Conexión**
1. Agregar la dirección del MCP en Claude → se abre la pantalla de Almagro → login → Autorizar → queda conectado.
2. Rechazar en la pantalla → Claude no queda conectado.
3. Entrar a la pantalla sin sesión → pide login y vuelve a la autorización.

**Leer**
4. N: "¿qué crónicas tengo?" → aparecen todas, con el rol correcto en cada una.
5. N y J: "¿cuándo es la próxima partida de X?" → la misma fecha que muestra la app.
6. N: "¿cuántos puntos tiene [personaje de J] en Intimidación?" → responde bien.
7. J: lo mismo sobre su propio personaje → responde bien.
8. J: lo mismo sobre el personaje de otro jugador → se niega; solo da el nombre.
9. J: pedir datos de una crónica en la que no participa → no los ve.
10. J: "listá las revelaciones" → solo las que le entregaron. N → todas.
11. J: "listá los encuentros" → solo los que están en juego.
12. J: "mostrá mis notas" → solo las suyas, nunca las de N.

**Escribir**
13. J: "creá una nota que diga…" → aparece en sus notas en la app.
14. N: "creá el recuento de la sesión 12…" → aparece en la crónica.
15. J: intenta crear un recuento → error claro de permisos.
16. N (creador): "la próxima partida es el sábado 20 a las 21" → la app muestra la fecha nueva.

**Que no se rompió nada**
17. La app sigue andando igual: login normal, navegación, y la ruta nueva no aparece en el menú.

## Herramientas de Mundo (22-12-2026, rama `feature/mcp-mundo`)

`tools/world.ts` suma las fichas de Mundo. Todas llaman a las mismas funciones `world_*` que usa la app, con la sesión
del usuario, así que valen los permisos de la pantalla.

| Herramienta | Qué hace |
|---|---|
| `list_world` | Fichas visibles de una crónica (sin texto); filtro por tipo y por título |
| `get_world_document` | Ficha completa: texto, ubicación, contenido, relacionados, participantes, comentarios |
| `get_world_map` | Puntos del mapa visibles, propios o heredados |
| `create_world_document` | Crea una ficha (queda privada del autor) |
| `update_world_document` | Cambia título, texto, subtipo o etiquetas |
| `link_world_documents` | Relaciona o desrelaciona dos fichas |
| `share_world_document` | Da o quita acceso a un participante; abre o cierra «Toda la crónica» |
| `set_world_map_mark` | Marca, mueve o quita el punto en el mapa |
| `move_world_document` | Pone una ficha dentro de otra o la saca |
| `comment_world_document` | Agrega un comentario |
| `archive_world_document` | Archiva o restaura |

Afuera a propósito: borrar fichas, cambiar el tipo de una ficha (la base no lo permite hoy) y subir imágenes.

Para probar en local: servir la función contra la base de Docker (`supabase functions serve mcp`) y llamarla con la
sesión de un usuario de prueba.

## Herramientas del mapa (23-12-2026, rama `feature/mcp-mapa`)

`tools/map.ts` suma el mapa de encuentros. Escribe en las mismas tablas que la app (`map_scenes`, `map_walls`,
`map_lights`) con la sesión del usuario. Salvo listar, todo es del narrador: un jugador recibiría por estas tablas
las puertas secretas.

| Herramienta | Qué hace |
|---|---|
| `list_map_scenes` | Escenas de una crónica, con estado y si tienen fondo |
| `get_map_scene` | Grilla, luz, muros, luces y fichas de una escena |
| `view_map_background` | Devuelve la imagen de fondo para mirarla, con su tamaño real y el factor de la copia |
| `create_map_encounter` | Crea un encuentro con su escena vacía |
| `update_map_scene` | Grilla, luz ambiente, iluminación dinámica y clima |
| `add_map_walls` / `update_map_walls` / `delete_map_walls` | Muros y puertas. Se agregan por trazos de puntos |
| `add_map_lights` / `update_map_lights` / `delete_map_lights` | Luces |
| `list_map_pois` / `add_map_pois` / `update_map_pois` / `delete_map_pois` | Puntos de interés: nombre, ícono, nota, si se revelan y a qué distancia, la ficha de Mundo que ubican (`doc_id`) y si el objeto se puede llevar (`takeable`) |
| `list_map_tags` | Etiquetas en uso en una escena y cuántas piezas tiene cada una |
| `tag_map_items` | Suma o quita etiquetas a muros y luces sin tocar las demás |
| `update_map_walls_by_tag` / `update_map_lights_by_tag` | El mismo cambio a todo lo que tenga ciertas etiquetas, o a todo menos algunas |

Las coordenadas son los píxeles del fondo a tamaño real. `view_map_background` manda la imagen tal cual si pesa
hasta 700 KB; si no, la reduce a 1568 px de lado mayor (JPEG) y avisa el factor para convertir lo medido en la copia.
Solo lee del almacenamiento propio: de la dirección guardada toma la ruta, no el servidor.

Las etiquetas (`sql/map_tags.sql`) son palabras libres en minúsculas, hasta 16 por pieza, para nombrar una cosa o
un grupo: «garage», «emergencia». Las ponen el MCP y el importador de escenarios (`tags` en `map_walls` y
`map_lights` del `.babn`). La app no las muestra ni las edita; el motor las conserva al mover, editar y duplicar.
Se pierden al partir un muro para poner una ventana y al deshacer un borrado.

Afuera por ahora: fichas, chinchetas, subir o cambiar el fondo, niebla y salas 3D.

Sin probar: reducir en producción un fondo muy grande (hay uno de 5,8 MB). En local se probó con 2560 × 1920; el
límite de tiempo de la función en producción puede cortarlo antes. Un WebP grande no se reduce: se pide JPEG o PNG.
