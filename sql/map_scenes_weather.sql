-- El clima y el color de la luz ambiental de una escena del mapa nuevo (como los guarda Atlas).
-- Solo agrega columnas: no cambia ni borra nada. Aplicada el 2026-12-05.
alter table public.map_scenes
  add column if not exists weather jsonb,
  add column if not exists ambient_color text;
