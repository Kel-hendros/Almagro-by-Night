-- Mapa de encuentros nuevo (map-engine): la niebla que el narrador pinta sobre una escena.
--
-- Solo agrega: una tabla nueva. No toca ni borra datos, ni cambia nada de lo que ya existe.
-- Requiere map_scenes.sql (usa map_scene_role).
--
-- La niebla se guarda como en Atlas: cada trazo (tapar o destapar con un pincel, un rectángulo
-- o un contorno) es una fila, y lo tapado sale de aplicarlos en el orden de `ts`. Así dos
-- trazos distintos no se pisan. La ve quien puede ver la escena (el motor la necesita para
-- dibujarla); la edita el narrador.

create table if not exists public.map_fog (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  -- El momento del trazo, en milisegundos: el orden en que se aplican.
  ts double precision not null,
  -- El trazo destapa en vez de tapar.
  erasing boolean not null default false,
  -- La forma, en píxeles de la imagen de fondo:
  --   { "type": "brush", "points": [{x,y}…], "brushRadius": n }
  --   { "type": "lasso", "points": [{x,y}…] }
  --   { "type": "rectangle", "x": n, "y": n, "width": n, "height": n }
  shape jsonb not null check (shape->>'type' in ('brush', 'lasso', 'rectangle')),
  created_at timestamptz not null default now()
);

create index if not exists map_fog_scene_idx on public.map_fog (scene_id);

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

alter table public.map_fog enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_fog' and policyname = 'map_fog_select') then
    create policy map_fog_select on public.map_fog
      for select to authenticated
      using (public.map_scene_role(scene_id) is not null);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_fog' and policyname = 'map_fog_insert') then
    create policy map_fog_insert on public.map_fog
      for insert to authenticated
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_fog' and policyname = 'map_fog_update') then
    create policy map_fog_update on public.map_fog
      for update to authenticated
      using (public.map_scene_role(scene_id) = 'narrator')
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_fog' and policyname = 'map_fog_delete') then
    create policy map_fog_delete on public.map_fog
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
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_fog') then
    alter publication supabase_realtime add table public.map_fog;
  end if;
end;
$$;
