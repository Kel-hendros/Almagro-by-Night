-- Después de map_walls_lights y map_tokens_elevation_rotation. Medidas en metros.
-- NULL mantiene las reglas originales. No cambia permisos ni reescribe escenas.
begin;
alter table public.map_walls
  add column if not exists elevation double precision check (abs(elevation) <= 1000000),
  add column if not exists wall_height double precision check (wall_height > 0 and wall_height <= 100000);
alter table public.map_lights
  add column if not exists elevation double precision check (abs(elevation) <= 1000000);
alter table public.map_tokens
  add column if not exists body_height double precision check (body_height > 0 and body_height <= 100000),
  add column if not exists eye_height double precision check (eye_height > 0 and eye_height <= 100000);
commit;
