-- Mapa de encuentros nuevo (map-engine): cómo se ve la niebla de una escena.
--
-- Solo agrega: una columna nueva en map_scenes, vacía en las escenas que ya existen. No toca ni
-- borra datos, ni cambia nada de lo que ya existe.
--
-- Vacía (null), la niebla es lisa, como hasta ahora. Con una imagen, guarda lo que guarda Atlas en
-- el archivo de su escena (`fogLookForFile`): `{ "picture": "<dirección>", "fit": "stretch" }` o
-- `{ "picture": "<dirección>", "fit": "tile", "scale": 1 }`. La cambia quien ya puede cambiar la
-- escena (el narrador) y la ve quien ya puede verla: los permisos de map_scenes no cambian.

alter table public.map_scenes
  add column if not exists fog_look jsonb
  check (fog_look is null or jsonb_typeof(fog_look) = 'object');
