-- Aplicar después de map_scenes.sql. Conservar las imágenes antiguas fuera
-- de las memorias individuales. No se puede separar lo que vio cada jugador.
begin;
create table if not exists public.map_explored (
  scene_id uuid primary key references public.map_scenes(id) on delete cascade,
  mask text,
  updated_at timestamptz not null default now()
);
alter table public.map_explored enable row level security;
drop policy if exists map_explored_select on public.map_explored;
create policy map_explored_select on public.map_explored for select to authenticated
  using (public.map_scene_role(scene_id) = 'narrator');
drop policy if exists map_explored_insert on public.map_explored;
drop policy if exists map_explored_update on public.map_explored;
drop policy if exists map_explored_delete on public.map_explored;

-- Una máscara por cuenta y escena. La identidad viene de la sesión, también
-- cuando una persona controla más de una ficha o cambia de seguidor.
create table if not exists public.map_player_explored (
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mask text not null,
  revision integer not null default 1,
  primary key (scene_id, user_id)
);
create index if not exists map_player_explored_user on public.map_player_explored(user_id);
alter table public.map_player_explored enable row level security;
revoke all on public.map_player_explored from public, anon, authenticated;
grant select,insert,update on public.map_player_explored to authenticated;
drop policy if exists own_map_memory on public.map_player_explored;
create policy own_map_memory on public.map_player_explored for all to authenticated
  using (user_id = (select auth.uid()) and public.map_scene_role(scene_id) = 'player')
  with check (user_id = (select auth.uid()) and public.map_scene_role(scene_id) = 'player');

-- Solo las pinceladas deliberadas del narrador son comunes a todos.
create table if not exists public.map_revealed (
  scene_id uuid primary key references public.map_scenes(id) on delete cascade,
  mask text
);
alter table public.map_revealed enable row level security;
revoke all on public.map_revealed from public, anon, authenticated;
grant select,insert,update on public.map_revealed to authenticated;
drop policy if exists map_revealed_select on public.map_revealed;
create policy map_revealed_select on public.map_revealed for select to authenticated
  using (public.map_scene_role(scene_id) is not null);
drop policy if exists map_revealed_insert on public.map_revealed;
create policy map_revealed_insert on public.map_revealed for insert to authenticated
  with check (public.map_scene_role(scene_id) = 'narrator');
drop policy if exists map_revealed_update on public.map_revealed;
create policy map_revealed_update on public.map_revealed for update to authenticated
  using (public.map_scene_role(scene_id) = 'narrator')
  with check (public.map_scene_role(scene_id) = 'narrator');
-- Vista de jugador del narrador. Resolver la cuenta desde un PJ visible en
-- esta escena, sin dar acceso directo a las filas personales ni a otras crónicas.
create schema if not exists map_combat;
create or replace function map_combat.preview_map_player(p_scene_id uuid, p_sheet_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  owner_id uuid;
  sheets uuid[];
begin
  if auth.uid() is null or public.map_scene_role(p_scene_id) is distinct from 'narrator' then
    raise insufficient_privilege;
  end if;
  select f.user_id into owner_id
  from public.map_tokens t join public.character_sheets f on f.id=t.character_sheet_id
  where t.scene_id=p_scene_id and not t.hidden and f.id=p_sheet_id;
  if owner_id is null then raise insufficient_privilege; end if;
  select array_agg(distinct f.id) into sheets
  from public.map_tokens t join public.character_sheets f on f.id=t.character_sheet_id
  where t.scene_id=p_scene_id and not t.hidden and f.user_id=owner_id;
  return jsonb_build_object('sheets',sheets,'mask',(
    select mask from public.map_player_explored where scene_id=p_scene_id and user_id=owner_id
  ));
end;
$$;
create or replace function public.preview_map_player(p_scene_id uuid, p_sheet_id uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select map_combat.preview_map_player(p_scene_id, p_sheet_id);
$$;
grant usage on schema map_combat to authenticated;
revoke all on function map_combat.preview_map_player(uuid,uuid), public.preview_map_player(uuid,uuid) from public, anon;
grant execute on function map_combat.preview_map_player(uuid,uuid), public.preview_map_player(uuid,uuid) to authenticated;

-- Un guardado pendiente de otra pestaña no puede restaurar una imagen anterior
-- al reinicio, aunque todavía no haya recibido el cambio de escena por Realtime.
alter table public.map_scenes add column if not exists memory_epoch integer not null default 0;
create unique index if not exists map_scenes_memory_epoch on public.map_scenes(id,memory_epoch);
alter table public.map_player_explored add column if not exists memory_epoch integer not null default 0;
alter table public.map_revealed add column if not exists memory_epoch integer not null default 0;
alter table public.map_player_explored drop constraint if exists map_player_memory_epoch;
alter table public.map_player_explored add constraint map_player_memory_epoch
  foreign key(scene_id,memory_epoch) references public.map_scenes(id,memory_epoch) on delete cascade;
alter table public.map_revealed drop constraint if exists map_revealed_memory_epoch;
alter table public.map_revealed add constraint map_revealed_memory_epoch
  foreign key(scene_id,memory_epoch) references public.map_scenes(id,memory_epoch) on delete cascade;

create or replace function map_combat.forget_map_explored(p_scene_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  next_epoch integer;
begin
  if auth.uid() is null or public.map_scene_role(p_scene_id) is distinct from 'narrator' then
    raise insufficient_privilege;
  end if;
  perform 1 from public.map_scenes where id=p_scene_id for update;
  delete from public.map_player_explored where scene_id=p_scene_id;
  delete from public.map_revealed where scene_id=p_scene_id;
  update public.map_scenes set memory_epoch=memory_epoch+1 where id=p_scene_id
    returning memory_epoch into strict next_epoch;
  return next_epoch;
end;
$$;
create or replace function public.forget_map_explored(p_scene_id uuid)
returns integer language sql security invoker set search_path = '' as $$
  select map_combat.forget_map_explored(p_scene_id);
$$;
revoke all on function map_combat.forget_map_explored(uuid), public.forget_map_explored(uuid) from public, anon;
grant execute on function map_combat.forget_map_explored(uuid), public.forget_map_explored(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
