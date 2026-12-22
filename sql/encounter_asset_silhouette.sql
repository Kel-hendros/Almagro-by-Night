-- El contorno pertenece al archivo de la biblioteca. Las copias de la mesa
-- conservan su propia geometría en map_tokens.resource.
alter table public.encounter_design_assets
  add column if not exists silhouette jsonb,
  -- Lado mayor visible en metros. Sin medida, las nuevas copias usan una casilla de ancho.
  add column if not exists length_meters double precision
    check (length_meters > 0 and length_meters < 'Infinity'::double precision);

notify pgrst, 'reload schema';
