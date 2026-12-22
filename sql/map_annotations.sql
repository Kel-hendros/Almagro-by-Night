-- Mapa de encuentros nuevo (map-engine): lo que se dibuja y se escribe sobre una escena con el lápiz.
--
-- Solo agrega: una tabla nueva. No toca ni borra datos, ni cambia nada de lo que ya existe.
-- Requiere map_scenes.sql (usa map_scene_role).
--
-- Cada fila es un dibujo (`DrawingStroke` de Atlas: un trazo, una línea, una forma, un sello, celdas
-- pintadas) o un texto (`TextElement`), guardado como lo guarda Atlas. Su lugar entre los demás lo
-- dice su `order`, adentro de `data`. Lo ve quien puede ver la escena; lo edita el narrador.
--
-- El id es el que le pone Atlas al dibujarlo (`drawing_<momento>_<azar>`), no un uuid: por eso es texto.

create table if not exists public.map_annotations (
  id text primary key,
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  kind text not null check (kind in ('drawing', 'text')),
  -- El dibujo o el texto como lo guarda Atlas, sin su id ni su tipo.
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists map_annotations_scene_idx on public.map_annotations (scene_id);

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

alter table public.map_annotations enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_annotations' and policyname = 'map_annotations_select') then
    create policy map_annotations_select on public.map_annotations
      for select to authenticated
      using (public.map_scene_role(scene_id) is not null);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_annotations' and policyname = 'map_annotations_insert') then
    create policy map_annotations_insert on public.map_annotations
      for insert to authenticated
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_annotations' and policyname = 'map_annotations_update') then
    create policy map_annotations_update on public.map_annotations
      for update to authenticated
      using (public.map_scene_role(scene_id) = 'narrator')
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_annotations' and policyname = 'map_annotations_delete') then
    create policy map_annotations_delete on public.map_annotations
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
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_annotations') then
    alter publication supabase_realtime add table public.map_annotations;
  end if;
end;
$$;
