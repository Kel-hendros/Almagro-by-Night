-- Mapa de encuentros nuevo (map-engine): lo que los tokens ya exploraron de una escena.
--
-- Solo agrega: una tabla nueva. No toca ni borra datos, ni cambia nada de lo que ya existe.
-- Requiere map_scenes.sql (usa map_scene_role).
--
-- Lo explorado se guarda como en Atlas: una imagen (PNG, hecha texto `data:`) del tamaño del
-- mapa donde está marcado lo que algún token ya vio. Hay una sola por escena. La ve quien puede
-- ver la escena (el motor la necesita para mostrar lo recordado); la guarda el narrador, cuya
-- pantalla es la que lleva la memoria de la escena.
--
-- No va por los avisos de cambios de las tablas (la imagen es grande): el narrador avisa por el
-- canal de la escena y cada pantalla la vuelve a leer.

create table if not exists public.map_explored (
  scene_id uuid primary key references public.map_scenes(id) on delete cascade,
  -- La imagen de lo explorado; null cuando se olvidó todo.
  mask text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

alter table public.map_explored enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_explored' and policyname = 'map_explored_select') then
    create policy map_explored_select on public.map_explored
      for select to authenticated
      using (public.map_scene_role(scene_id) is not null);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_explored' and policyname = 'map_explored_insert') then
    create policy map_explored_insert on public.map_explored
      for insert to authenticated
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_explored' and policyname = 'map_explored_update') then
    create policy map_explored_update on public.map_explored
      for update to authenticated
      using (public.map_scene_role(scene_id) = 'narrator')
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_explored' and policyname = 'map_explored_delete') then
    create policy map_explored_delete on public.map_explored
      for delete to authenticated
      using (public.map_scene_role(scene_id) = 'narrator');
  end if;
end;
$$;
