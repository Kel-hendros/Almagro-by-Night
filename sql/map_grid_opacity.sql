-- Después de map_scenes.sql. Se ocultan las líneas, sin desactivar el ajuste a las casillas.
alter table public.map_scenes
  add column if not exists grid_opacity smallint not null default 67
    check (grid_opacity in (0, 33, 67, 100));
