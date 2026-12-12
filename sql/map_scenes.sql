-- Mapa de encuentros nuevo (map-engine): escenas y tokens.
--
-- Una escena pertenece a una crónica. El narrador la ve y la edita siempre; los
-- jugadores de la crónica la ven solo mientras está 'in_game'. Cada token es una
-- fila, así dos personas que mueven tokens distintos no se pisan.
--
-- Los jugadores no escriben en las tablas: mueven su token con move_map_token(),
-- que comprueba que el token sea de una ficha suya.
--
-- Los arrastres en vivo viajan por un canal privado de Realtime ('map:<id de escena>'),
-- al que solo entran quienes pueden ver la escena.

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table if not exists public.map_scenes (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,
  name text not null,
  status text not null default 'wip'
    check (status in ('wip', 'ready', 'in_game', 'archived')),
  grid_type text not null default 'square'
    check (grid_type in ('square', 'hex-horizontal', 'hex-vertical')),
  -- Lado de una celda, en píxeles de la imagen de fondo.
  grid_size double precision not null default 70 check (grid_size > 0),
  grid_offset_x double precision not null default 0,
  grid_offset_y double precision not null default 0,
  background_url text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists map_scenes_chronicle_idx on public.map_scenes (chronicle_id);

create table if not exists public.map_tokens (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  name text not null,
  -- Centro del token, en píxeles de la imagen de fondo.
  x double precision not null,
  y double precision not null,
  -- 1 ocupa una celda, 1.5 ocupa 2×2, 2 ocupa 3×3.
  size real not null default 1 check (size > 0),
  color integer not null default 8421504,
  image_url text,
  -- La ficha que este token representa: su dueño puede moverlo.
  character_sheet_id uuid references public.character_sheets(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- La biblioteca conserva la referencia a Mundo o la copia de estadísticas del arquetipo.
-- Los PJ siguen usando character_sheet_id para el control del jugador.
alter table public.map_tokens add column if not exists resource jsonb;

create index if not exists map_tokens_scene_idx on public.map_tokens (scene_id);

create or replace function public.map_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists map_scenes_touch on public.map_scenes;
create trigger map_scenes_touch before update on public.map_scenes
  for each row execute function public.map_touch_updated_at();

drop trigger if exists map_tokens_touch on public.map_tokens;
create trigger map_tokens_touch before update on public.map_tokens
  for each row execute function public.map_touch_updated_at();

-- ---------------------------------------------------------------------------
-- Quién es quién en una escena
-- ---------------------------------------------------------------------------

-- 'narrator', 'player' o null (sin acceso) para quien pregunta. SECURITY DEFINER para
-- que las políticas de map_tokens no dependan de las de map_scenes.
create or replace function public.map_scene_role(p_scene_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.is_narrator_or_chronicle_owner(s.chronicle_id) then 'narrator'
    when s.status = 'in_game'
      and s.chronicle_id in (select public.get_my_chronicle_ids()) then 'player'
  end
  from public.map_scenes s
  where s.id = p_scene_id;
$$;

-- El id de escena de un canal 'map:<uuid>'; null si el nombre no tiene esa forma.
create or replace function public.map_topic_scene(p_topic text)
returns uuid
language sql
immutable
set search_path = public
as $$
  select case
    when p_topic ~ '^map:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then substring(p_topic from 5)::uuid
  end;
$$;

revoke all on function public.map_scene_role(uuid) from public, anon;
grant execute on function public.map_scene_role(uuid) to authenticated;
revoke all on function public.map_topic_scene(text) from public, anon;
grant execute on function public.map_topic_scene(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

alter table public.map_scenes enable row level security;
alter table public.map_tokens enable row level security;

drop policy if exists map_scenes_select on public.map_scenes;
create policy map_scenes_select on public.map_scenes
  for select to authenticated
  using (
    public.is_narrator_or_chronicle_owner(chronicle_id)
    or (status = 'in_game' and chronicle_id in (select public.get_my_chronicle_ids()))
  );

drop policy if exists map_scenes_insert on public.map_scenes;
create policy map_scenes_insert on public.map_scenes
  for insert to authenticated
  with check (public.is_narrator_or_chronicle_owner(chronicle_id));

drop policy if exists map_scenes_update on public.map_scenes;
create policy map_scenes_update on public.map_scenes
  for update to authenticated
  using (public.is_narrator_or_chronicle_owner(chronicle_id))
  with check (public.is_narrator_or_chronicle_owner(chronicle_id));

drop policy if exists map_scenes_delete on public.map_scenes;
create policy map_scenes_delete on public.map_scenes
  for delete to authenticated
  using (public.is_narrator_or_chronicle_owner(chronicle_id));

drop policy if exists map_tokens_select on public.map_tokens;
create policy map_tokens_select on public.map_tokens
  for select to authenticated
  using (public.map_scene_role(scene_id) is not null);

drop policy if exists map_tokens_insert on public.map_tokens;
create policy map_tokens_insert on public.map_tokens
  for insert to authenticated
  with check (public.map_scene_role(scene_id) = 'narrator');

drop policy if exists map_tokens_update on public.map_tokens;
create policy map_tokens_update on public.map_tokens
  for update to authenticated
  using (public.map_scene_role(scene_id) = 'narrator')
  with check (public.map_scene_role(scene_id) = 'narrator');

drop policy if exists map_tokens_delete on public.map_tokens;
create policy map_tokens_delete on public.map_tokens
  for delete to authenticated
  using (public.map_scene_role(scene_id) = 'narrator');

-- ---------------------------------------------------------------------------
-- Mover un token
-- ---------------------------------------------------------------------------

-- El narrador mueve cualquiera; un jugador, solo el de una ficha suya.
create or replace function public.move_map_token(p_token_id uuid, p_x double precision, p_y double precision)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token record;
  v_role text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if p_x is null or p_y is null
    or p_x in ('NaN', 'Infinity', '-Infinity')
    or p_y in ('NaN', 'Infinity', '-Infinity') then
    raise exception 'Invalid position';
  end if;

  select t.id, t.scene_id, t.character_sheet_id
    into v_token
  from public.map_tokens t
  where t.id = p_token_id
  for update;

  if not found then
    raise exception 'Token not found';
  end if;

  v_role := public.map_scene_role(v_token.scene_id);
  if v_role is null then
    raise exception 'No access to this scene';
  end if;
  if v_role = 'player' and (
    v_token.character_sheet_id is null
    or v_token.character_sheet_id not in (select public.get_my_character_sheet_ids())
  ) then
    raise exception 'Players can only move their own token';
  end if;

  update public.map_tokens
  set x = p_x, y = p_y
  where id = p_token_id;
end;
$$;

revoke all on function public.move_map_token(uuid, double precision, double precision) from public, anon;
grant execute on function public.move_map_token(uuid, double precision, double precision) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

-- Los cambios guardados llegan a cada cliente según sus permisos de lectura.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_scenes') then
    alter publication supabase_realtime add table public.map_scenes;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_tokens') then
    alter publication supabase_realtime add table public.map_tokens;
  end if;
end;
$$;

-- El canal privado 'map:<id de escena>' (arrastres en vivo): entra y habla quien puede ver la escena.
drop policy if exists map_scene_channel_read on realtime.messages;
create policy map_scene_channel_read on realtime.messages
  for select to authenticated
  using (public.map_scene_role(public.map_topic_scene(realtime.topic())) is not null);

drop policy if exists map_scene_channel_write on realtime.messages;
create policy map_scene_channel_write on realtime.messages
  for insert to authenticated
  with check (public.map_scene_role(public.map_topic_scene(realtime.topic())) is not null);
