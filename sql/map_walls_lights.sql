-- Mapa de encuentros nuevo (map-engine): paredes, puertas, luces e iluminación de una escena.
--
-- Solo agrega: dos tablas nuevas y dos columnas en map_scenes. No toca ni borra datos.
-- Requiere map_scenes.sql (usa map_scene_role y map_touch_updated_at).
--
-- Cada pared y cada luz es una fila, así dos cambios distintos no se pisan. Las ve quien
-- puede ver la escena (el motor las necesita para calcular sombras); las edita el narrador.

-- ---------------------------------------------------------------------------
-- Iluminación de la escena
-- ---------------------------------------------------------------------------

alter table public.map_scenes
  add column if not exists lighting_enabled boolean not null default false,
  -- Luz sin fuente: 0 es oscuridad total, 1 es pleno día.
  add column if not exists ambient double precision not null default 0.1
    check (ambient >= 0 and ambient <= 1);

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table if not exists public.map_walls (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  -- Extremos, en píxeles de la imagen de fondo.
  x1 double precision not null,
  y1 double precision not null,
  x2 double precision not null,
  y2 double precision not null,
  type text not null default 'solid' check (type in ('solid', 'door')),
  -- Solo puertas: abierta deja pasar luz y vista.
  is_open boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists map_walls_scene_idx on public.map_walls (scene_id);

create table if not exists public.map_lights (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  -- Centro, en píxeles de la imagen de fondo.
  x double precision not null,
  y double precision not null,
  -- Radios, en celdas: hasta dónde ilumina del todo y hasta dónde llega.
  bright double precision not null check (bright >= 0),
  dim double precision not null check (dim >= 0),
  color text not null default '#ffffff' check (color ~ '^#[0-9a-fA-F]{6}$'),
  intensity double precision not null default 1 check (intensity >= 0),
  animation text not null default 'none'
    check (animation in ('none', 'torch', 'candle', 'pulse', 'magic', 'smoulder')),
  updated_at timestamptz not null default now()
);

create index if not exists map_lights_scene_idx on public.map_lights (scene_id);

drop trigger if exists map_walls_touch on public.map_walls;
create trigger map_walls_touch before update on public.map_walls
  for each row execute function public.map_touch_updated_at();

drop trigger if exists map_lights_touch on public.map_lights;
create trigger map_lights_touch before update on public.map_lights
  for each row execute function public.map_touch_updated_at();

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

alter table public.map_walls enable row level security;
alter table public.map_lights enable row level security;

drop policy if exists map_walls_select on public.map_walls;
create policy map_walls_select on public.map_walls
  for select to authenticated
  using (public.map_scene_role(scene_id) is not null);

drop policy if exists map_walls_insert on public.map_walls;
create policy map_walls_insert on public.map_walls
  for insert to authenticated
  with check (public.map_scene_role(scene_id) = 'narrator');

drop policy if exists map_walls_update on public.map_walls;
create policy map_walls_update on public.map_walls
  for update to authenticated
  using (public.map_scene_role(scene_id) = 'narrator')
  with check (public.map_scene_role(scene_id) = 'narrator');

drop policy if exists map_walls_delete on public.map_walls;
create policy map_walls_delete on public.map_walls
  for delete to authenticated
  using (public.map_scene_role(scene_id) = 'narrator');

drop policy if exists map_lights_select on public.map_lights;
create policy map_lights_select on public.map_lights
  for select to authenticated
  using (public.map_scene_role(scene_id) is not null);

drop policy if exists map_lights_insert on public.map_lights;
create policy map_lights_insert on public.map_lights
  for insert to authenticated
  with check (public.map_scene_role(scene_id) = 'narrator');

drop policy if exists map_lights_update on public.map_lights;
create policy map_lights_update on public.map_lights
  for update to authenticated
  using (public.map_scene_role(scene_id) = 'narrator')
  with check (public.map_scene_role(scene_id) = 'narrator');

drop policy if exists map_lights_delete on public.map_lights;
create policy map_lights_delete on public.map_lights
  for delete to authenticated
  using (public.map_scene_role(scene_id) = 'narrator');

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_walls') then
    alter publication supabase_realtime add table public.map_walls;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_lights') then
    alter publication supabase_realtime add table public.map_lights;
  end if;
end;
$$;
