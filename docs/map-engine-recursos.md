# Recursos del mapa: qué hay hoy y cómo lo hace Atlas

Relevamiento del 2026-12-08, para decidir cómo se manejan en el mapa nuevo los personajes, los
PNJs, los enemigos, los decorados y los fondos. Los números son de la base de producción ese día.
Lo de Atlas se miró por encima (nombres de carpetas, tipos y comentarios), sin leer cada pieza.

## Lo que hay hoy en la app

| Qué | Dónde se guarda | De quién es / quién lo ve | Dónde se usa | Cuántos |
|---|---|---|---|---|
| **Fichas de personaje** | `character_sheets` (todo en `data` jsonb); retrato en el bucket `character-avatars` | De un usuario. Se suman a una crónica con `chronicle_characters`. | Fichas, encuentro viejo (`isPC` + `characterSheetId`), mapa nuevo ("Sumar personajes de la crónica") | 14 fichas, 7 en crónicas |
| **Plantillas de PNJ** (enemigos y PNJs genéricos) | `templates` con `type = 'npc'`; `data`: `tags`, `notes`, `groups` (atributos, habilidades…), `maxHealth` | Las de sistema (`is_system`) las leen todos y no se tocan. Las demás son de un usuario: **solo las ve quien las creó**, no la crónica. | Gestión de Recursos (`features/resource-manager`) y el encuentro viejo, que las suma como instancias | 31 de sistema, 4 de usuarios |
| **Instancias de un encuentro** (cada enemigo o PJ puesto en un combate) | Dentro de `encounters.data.instances`: copia de la plantilla (`templateId`, `stats`, `health`, `maxHealth`, `initiative`, `conditions`, `notes`) o un PJ (`characterSheetId`, `pcHealth`) | Del encuentro. El encuentro lo ve el admin, o los participantes cuando está `in_game`. | Encuentro viejo, barra de la ficha (`encounter-bridge.js`) | 5 encuentros |
| **Decorados** (objetos e imágenes para el mapa) | `encounter_design_assets` (`category`: `prop` o `decor`; `tags`; `chronicle_id` opcional; `is_shared`); imagen en el bucket `encounter-assets` | De un usuario, guardados por crónica (los viejos sin crónica). Los ve su dueño, o todos si `is_shared`. Cuentan en la cuota de almacenamiento de la crónica (`check_chronicle_storage_quota`, `account_storage_plans`). | Gestión de Recursos; el encuentro viejo los pone como `props` (muebles, objetos) y `designTokens` (marcas debajo de los tokens) | 27 |
| **Terreno pintado** | `encounters.data.tileMap`; las texturas están en código (`active-encounter/terrain`) | Del encuentro | Encuentro viejo | — |
| **Fondos** | Encuentro viejo: `encounter_backgrounds` (vacía) y `encounters.data.map`. Mapa nuevo: `map_scenes.background_url`, subido al bucket `encounter-backgrounds` | Del narrador / de la escena | Los dos mapas | 0 en la tabla vieja |
| **Contactos** (PNJs del jugador: aliados, ghouls, mortales) | `character_contacts` (`contact_type`: `mortal`, `sobrenatural`; `stats` de mini ficha; `vinculo_sangre`; `domitor`; retrato) | De un jugador y su ficha en una crónica. El narrador los puede leer. | Documentos de la crónica (Contactos) | 6 |
| **Objetos** | `character_objects` (`object_type`: `arma`, `consumible`, `equipo`, `utilidad`) | De un jugador y su ficha en una crónica | Documentos de la crónica (Objetos) | 1 |
| **Retratos generados** | `generated_images`; bucket `generated-characters` | De un usuario | Generador de retratos | 8 |
| **Tokens del mapa nuevo** | `map_tokens` (`name`, `image_url`, `character_sheet_id`, visión, luz, velocidades…) | De la escena; los edita el narrador | Mapa nuevo | 6 |

Del juego territorial (`lieutenants`, `locations`, `zones`) no se tomó nada: es otro mapa.

### Lo que falta hoy en el mapa nuevo

- **Un PNJ es solo un token con nombre** ("Agregar PNJ" en `features/map-scene/index.js`): sin plantilla, sin stats, sin salud. No hay cómo poner un enemigo de las plantillas.
- **No hay decorados**: no se puede poner una silla o una mesa (ABN-9).
- **No hay grupos**: no se puede poner "cuatro policías" de una vez.
- **Los contactos y objetos de los jugadores no llegan al mapa.**

## Cómo lo hace Atlas

- **Gestor de recursos** con pestañas: Escenas, Mapas, Encuentros, Tokens y Grupo (los jugadores), más una biblioteca descargable (Armarium). Todo vive en carpetas de la bóveda de Obsidian, ordenado en "colecciones".
- **Dos clases de token** (`TokenEntity`):
  - `Token`: una imagen con visión, luz y tamaño.
  - `Character`: además enlaza una nota y una ficha de criatura (statblock). De ahí lee nombre, dificultad, sentidos y velocidades.
- **Fichas de criaturas** (`statblocks`, `creatures`): fichas de D&D con buscador y filtros. Acá el equivalente son las plantillas de PNJ.
- **Encuentros guardados** (`encounters`): un grupo de tokens con su formación y cantidad, que se pone de una vez. Desde una chincheta se puede tirar uno al azar de una carpeta.
- **Grupo** (`characters/partyTokens`): los tokens de los jugadores, que la niebla nunca les tapa.
- **Detalles del mapa** (`mapFeatures`): áreas con nombre y tipo de terreno ("Escombros", "Puente de piedra"). Resuelve en parte ABN-18.
- **No vi en Atlas imágenes sueltas que no sean tokens o sellos.** Un mueble sería un token sin visión, o un sello del lápiz. A confirmar antes de ABN-9.

## Preguntas para decidir

1. **¿De quién son las plantillas de PNJ?** Hoy son de un usuario o del sistema. Un co-narrador no ve las del otro. ¿Pasan a ser de la crónica, como los decorados?
2. **¿Qué es un enemigo en el mapa?** ¿Una instancia de una plantilla, con stats y salud propios, o un token suelto que solo apunta a la plantilla? Se cruza con ABN-1: hoy las instancias viven en el encuentro.
3. **¿Los contactos de un jugador pueden ser tokens?** Por ejemplo, su ghoul, que lo mueva él.
4. **¿Qué son los decorados en el mapa nuevo?** ¿Tokens sin visión, como en Atlas, o una capa propia de imágenes (ABN-9)? ¿Siguen siendo de usuario con `is_shared`, o de la crónica?
5. **¿Hay grupos guardados?** Por ejemplo, "una patrulla": varias plantillas con cantidad, que se ponen juntas, como los encuentros de Atlas.
6. **¿Qué se migra del encuentro viejo** (ABN-3)? Instancias, decorados puestos (`props`, `designTokens`), terreno pintado, fondo.
7. **¿Hace falta un gestor de recursos dentro del mapa** (botón A de la barra), o alcanza con Gestión de Recursos de la app y un buscador al poner algo?

## Una propuesta, para discutir

Una **biblioteca de la crónica**, con lo que el narrador pone en el mapa, y el mapa que la lea:

| Sección | De qué sale | Al ponerlo en el mapa |
|---|---|---|
| Personajes | Fichas en la crónica (`chronicle_characters`) | Token atado a la ficha: retrato, velocidad, salud de la ficha |
| PNJs y enemigos | Plantillas de PNJ, de la crónica y del sistema | Token con su copia de stats y salud (una instancia) |
| Contactos | Contactos de los jugadores | Token atado al contacto, que mueve su jugador |
| Grupos | Varias plantillas con cantidad | Varios tokens de una vez, en formación |
| Decorados | Decorados de la crónica | Token sin visión, o capa de imágenes (pregunta 4) |
| Fondos | Imágenes subidas a la crónica | Fondo de la escena |

Todo lo que se sube cuenta en la cuota de la crónica, como hoy.
