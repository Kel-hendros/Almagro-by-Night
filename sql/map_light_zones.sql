-- Mapa de encuentros nuevo (map-engine): las zonas de luz de una escena.
--
-- Solo agrega: una tabla nueva. No toca ni borra datos, ni cambia nada de lo que ya existe.
-- Requiere map_scenes.sql (usa map_scene_role).
--
-- Una zona de luz es un área con su propia luz ambiente, como en Atlas (`LightZone`): adentro
-- cuenta su nivel en vez del de la escena. Cada zona es una fila; van en el orden en que se
-- dibujaron (`created_at`), y las de después quedan por encima. La ve quien puede ver la escena
-- (el motor la necesita para iluminar); la edita el narrador.

create table if not exists public.map_light_zones (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  -- Las esquinas, en píxeles de la imagen de fondo: [{x,y}…], al menos tres.
  polygon jsonb not null check (jsonb_typeof(polygon) = 'array'),
  -- La luz ambiente adentro: 0 es oscuridad total, 1 es pleno día.
  ambient double precision not null check (ambient >= 0 and ambient <= 1),
  -- El color de esa luz (#rrggbb); sin él, el de la escena.
  ambient_color text,
  -- El nombre que le puso el narrador ("Cueva", "Sala iluminada").
  name text,
  created_at timestamptz not null default now()
);

create index if not exists map_light_zones_scene_idx on public.map_light_zones (scene_id);

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

alter table public.map_light_zones enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_light_zones' and policyname = 'map_light_zones_select') then
    create policy map_light_zones_select on public.map_light_zones
      for select to authenticated
      using (public.map_scene_role(scene_id) is not null);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_light_zones' and policyname = 'map_light_zones_insert') then
    create policy map_light_zones_insert on public.map_light_zones
      for insert to authenticated
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_light_zones' and policyname = 'map_light_zones_update') then
    create policy map_light_zones_update on public.map_light_zones
      for update to authenticated
      using (public.map_scene_role(scene_id) = 'narrator')
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_light_zones' and policyname = 'map_light_zones_delete') then
    create policy map_light_zones_delete on public.map_light_zones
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
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_light_zones') then
    alter publication supabase_realtime add table public.map_light_zones;
  end if;
end;
$$;
