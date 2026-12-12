-- El contorno pertenece al archivo de la biblioteca. Las copias de la mesa
-- conservan su propia geometría en map_tokens.resource.
alter table public.encounter_design_assets
  add column if not exists silhouette jsonb;

notify pgrst, 'reload schema';
