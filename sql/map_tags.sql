-- Etiquetas libres en muros (puertas y ventanas incluidas) y luces, para nombrar una cosa o un
-- grupo: «garage», «emergencia», «empañada». Las ponen el MCP y el importador de escenarios; la
-- app no las muestra, solo las conserva al duplicar. Van en minúsculas.
-- Solo agrega columnas: las filas que ya existen quedan con la lista vacía.
-- Después de map_walls_lights.sql. Volver a correr map_import_scenario.sql después de este.
begin;
alter table public.map_walls
  add column if not exists tags text[] not null default '{}' check (cardinality(tags) <= 16);
alter table public.map_lights
  add column if not exists tags text[] not null default '{}' check (cardinality(tags) <= 16);
commit;
notify pgrst, 'reload schema';
