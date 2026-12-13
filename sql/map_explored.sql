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
notify pgrst, 'reload schema';
commit;
