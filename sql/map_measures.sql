-- Mapa de encuentros nuevo (map-engine): las mediciones que quedan en una escena, y entre ellas las auras de los tokens.
--
-- Solo agrega: una tabla nueva. No toca ni borra datos, ni cambia nada de lo que ya existe.
-- Requiere map_scenes.sql (usa map_scene_role y la tabla map_tokens).
--
-- Una medición que queda es la de Atlas (`KeptMeasure`): una forma dibujada sobre el mapa. Un aura
-- es un círculo que sigue a un token (`follows`) con un radio en metros. Cada una es una fila; van
-- en el orden en que se pusieron (`created_at`). La ve quien puede ver la escena; la edita el narrador.

create table if not exists public.map_measures (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  -- El token al que sigue (un aura): cuando el token se va de la escena, su aura se va con él.
  token_id uuid references public.map_tokens(id) on delete cascade,
  -- La medición como la guarda Atlas (`KeptMeasure`), sin su id: forma, puntos, radio, color.
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists map_measures_scene_idx on public.map_measures (scene_id);
create index if not exists map_measures_token_idx on public.map_measures (token_id);

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

alter table public.map_measures enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_measures' and policyname = 'map_measures_select') then
    create policy map_measures_select on public.map_measures
      for select to authenticated
      using (public.map_scene_role(scene_id) is not null);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_measures' and policyname = 'map_measures_insert') then
    create policy map_measures_insert on public.map_measures
      for insert to authenticated
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_measures' and policyname = 'map_measures_update') then
    create policy map_measures_update on public.map_measures
      for update to authenticated
      using (public.map_scene_role(scene_id) = 'narrator')
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_measures' and policyname = 'map_measures_delete') then
    create policy map_measures_delete on public.map_measures
      for delete to authenticated
      using (public.map_scene_role(scene_id) = 'narrator');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_measures') then
    alter publication supabase_realtime add table public.map_measures;
  end if;
end;
$$;
