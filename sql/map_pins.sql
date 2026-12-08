-- Mapa de encuentros nuevo (map-engine): las chinchetas de una escena, cada una con su nota.
--
-- Solo agrega: una tabla nueva. No toca ni borra datos, ni cambia nada de lo que ya existe.
-- Requiere map_scenes.sql (usa map_scene_role).
--
-- Una chincheta es la de Atlas (`NotePin`): un punto del mapa con un ícono y un nombre. En Atlas su
-- nota es un archivo de la bóveda; acá la nota es de la chincheta y del encuentro: un texto (`body`)
-- que puede nombrar documentos de la crónica entre corchetes dobles (`[[Carta de Zarlanga]]`).
--
-- Las pone, las cambia y las saca el narrador. Un jugador solo recibe las que el narrador le revela
-- (`shown_to_players`): las demás, con su nota, no le llegan nunca.

create table if not exists public.map_pins (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  -- Dónde está, en unidades de mundo (píxeles de la imagen del mapa).
  x double precision not null,
  y double precision not null,
  -- "Revelar a los jugadores" (`readable` de Atlas): la ven en el mapa y pueden leer su nota.
  shown_to_players boolean not null default false,
  -- Lo demás de la chincheta como lo guarda Atlas: ícono, nombre, si muestra el nombre, su etiqueta.
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  -- La nota.
  body text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists map_pins_scene_idx on public.map_pins (scene_id);

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

alter table public.map_pins enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_pins' and policyname = 'map_pins_select') then
    create policy map_pins_select on public.map_pins
      for select to authenticated
      using (
        public.map_scene_role(scene_id) = 'narrator'
        or (shown_to_players and public.map_scene_role(scene_id) is not null)
      );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_pins' and policyname = 'map_pins_insert') then
    create policy map_pins_insert on public.map_pins
      for insert to authenticated
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_pins' and policyname = 'map_pins_update') then
    create policy map_pins_update on public.map_pins
      for update to authenticated
      using (public.map_scene_role(scene_id) = 'narrator')
      with check (public.map_scene_role(scene_id) = 'narrator');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'map_pins' and policyname = 'map_pins_delete') then
    create policy map_pins_delete on public.map_pins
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
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'map_pins') then
    alter publication supabase_realtime add table public.map_pins;
  end if;
end;
$$;
