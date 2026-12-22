-- Ejecutar después de map_scenes.sql. La escala es independiente de grid_size (píxeles).
-- Tanto las escenas existentes como las nuevas empiezan en 1 metro por casilla.
alter table public.map_scenes
  add column if not exists grid_meters_per_cell double precision not null default 1
    check (grid_meters_per_cell > 0 and grid_meters_per_cell < 'Infinity'::double precision);
