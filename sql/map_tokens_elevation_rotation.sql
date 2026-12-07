-- Mapa de encuentros nuevo (map-engine): a qué altura está un token y hacia dónde está girado.
--
-- Solo agrega: dos columnas nuevas en map_tokens, las dos vacías para los tokens que ya existen,
-- que quedan como están hoy (en el piso y sin girar). No toca ni borra datos, ni cambia permisos:
-- las filas de map_tokens las sigue editando solo el narrador (un jugador mueve su token con
-- move_map_token, que no toca estas columnas). Requiere map_scenes.sql (la tabla map_tokens).
--
-- Son los campos del token de Atlas (`BaseToken`): `elevation` y `rotation`.

alter table public.map_tokens
  -- Altura sobre el piso, en metros: un volador, o bajo 0 uno en un pozo. Sin dato, en el piso.
  add column if not exists elevation real,
  -- Giro, en grados: su arte gira con él, y su cono de visión y su haz de luz miran hacia ahí. Sin dato, sin girar.
  add column if not exists rotation real;
