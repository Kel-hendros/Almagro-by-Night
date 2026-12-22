-- Mapa de encuentros nuevo (map-engine): los ajustes de iluminación de una escena.
--
-- Solo agrega: una columna nueva en map_scenes, vacía en las escenas que ya existen. No toca ni
-- borra datos, ni cambia nada de lo que ya existe.
--
-- Vacía (null), la iluminación se comporta como hasta ahora (los valores por defecto de Atlas).
-- Guarda lo que Atlas guarda en `lighting` del archivo de su escena y que no tiene columna propia:
-- `tokenVision`, `exploredMemory`, `sightOnDrop`, `litThreshold`, `exploredColor`,
-- `unexploredColor`, `darkSightLook` y `darkSightTint`. La cambia quien ya puede cambiar la escena
-- (el narrador) y la ve quien ya puede verla: los permisos de map_scenes no cambian.

alter table public.map_scenes
  add column if not exists lighting_settings jsonb
  check (lighting_settings is null or jsonb_typeof(lighting_settings) = 'object');
