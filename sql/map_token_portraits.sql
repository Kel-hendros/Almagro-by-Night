-- Encuadres de la misma imagen por instancia. NULL conserva el arte original.
alter table public.map_tokens
  add column if not exists portrait_frames jsonb
  check (jsonb_typeof(portrait_frames) = 'object');
notify pgrst, 'reload schema';
