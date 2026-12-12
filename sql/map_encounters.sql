-- Aplicar después de map_scenes.sql y encounter_bridge.sql. Sin migrar filas antiguas.
begin;

alter table public.map_scenes add column if not exists encounter_id uuid
  references public.encounters(id) on delete cascade;
create unique index if not exists map_scenes_one_per_encounter on public.map_scenes(encounter_id);
-- Un encuentro antiguo puede seguir marcado en juego. Preservar su fila y su estado.
-- La unicidad se comprueba al sincronizar la escena, en la misma transacción.
create unique index if not exists map_scenes_one_live_encounter on public.map_scenes(chronicle_id)
  where encounter_id is not null and status = 'in_game';
drop index if exists public.idx_encounters_one_active_per_chronicle;

-- Los permisos de los tokens y del canal privado ya dependen de map_scenes.status.
-- Para una escena vinculada, la única fuente de nombre y estado es el encuentro.
create or replace function public.guard_encounter_scene()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.encounter_id is distinct from old.encounter_id then
    raise exception 'No se puede reasignar la escena';
  end if;
  if new.encounter_id is not null then
    perform 1 from public.encounters e
      where e.id = new.encounter_id and e.chronicle_id = new.chronicle_id
        and e.status = new.status and e.name = new.name for share;
    if not found then
      raise exception 'La crónica, el estado y el nombre deben coincidir con el encuentro';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_encounter_scene on public.map_scenes;
create trigger guard_encounter_scene before insert or update of encounter_id, chronicle_id, status, name
  on public.map_scenes for each row execute function public.guard_encounter_scene();

-- Solo la creación conjunta puede enlazar una escena. El borrado sigue al del encuentro.
drop policy if exists map_scenes_standalone_insert on public.map_scenes;
create policy map_scenes_standalone_insert on public.map_scenes as restrictive
  for insert to authenticated with check (encounter_id is null);
drop policy if exists map_scenes_standalone_delete on public.map_scenes;
create policy map_scenes_standalone_delete on public.map_scenes as restrictive
  for delete to authenticated using (encounter_id is null);

-- El listado también funciona para narradores que no sean administradores globales.
drop policy if exists encounters_narrator_read on public.encounters;
create policy encounters_narrator_read on public.encounters for select to authenticated
  using (public.is_narrator_or_chronicle_owner(chronicle_id));

-- Solo entran en la aplicación los encuentros con una escena visible para el actor.
-- La política SELECT de map_scenes ya limita por crónica, rol y estado.
drop policy if exists encounters_chronicle_read on public.encounters;
create policy encounters_chronicle_read on public.encounters as restrictive for select to authenticated
  using (exists (select 1 from public.map_scenes s where s.encounter_id = encounters.id));

-- La barra de la ficha tiene que respetar la misma política que la Mesa.
alter function public.get_active_encounter_for_chronicle(uuid) security invoker;

create or replace function public.create_map_encounter(p_chronicle_id uuid, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  encounter uuid;
  scene uuid;
begin
  if auth.uid() is null or public.is_narrator_or_chronicle_owner(p_chronicle_id) is not true then
    raise insufficient_privilege;
  end if;
  if nullif(btrim(p_name), '') is null then raise exception 'Falta el nombre'; end if;

  insert into public.encounters (chronicle_id, user_id, name, status, data)
    values (p_chronicle_id, auth.uid(), btrim(p_name), 'wip',
      '{"instances":[],"tokens":[],"round":1,"activeInstanceId":null}'::jsonb)
    returning id into encounter;
  insert into public.map_scenes (chronicle_id, encounter_id, name, status)
    values (p_chronicle_id, encounter, btrim(p_name), 'wip')
    returning id into scene;
  return jsonb_build_object('id', encounter, 'scene_id', scene);
end;
$$;

-- El trigger sync_encounter_scene propaga el nombre al mapa en la misma transacción.
create or replace function public.rename_map_encounter(p_encounter_id uuid, p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare
  saved_name text;
begin
  if nullif(btrim(p_name), '') is null then
    raise exception 'Falta el nombre del encuentro' using errcode = '22023';
  end if;
  update public.encounters e set name = btrim(p_name)
    where e.id = p_encounter_id and auth.uid() is not null
      and public.is_narrator_or_chronicle_owner(e.chronicle_id)
      and exists (select 1 from public.map_scenes s where s.encounter_id = e.id)
    returning e.name into saved_name;
  if not found then raise insufficient_privilege; end if;
  return saved_name;
end;
$$;
revoke all on function public.rename_map_encounter(uuid,text) from public, anon;
grant execute on function public.rename_map_encounter(uuid,text) to authenticated;

create or replace function public.set_map_encounter_status(p_encounter_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.encounters e set status = p_status
    where e.id = p_encounter_id and auth.uid() is not null
      and public.is_narrator_or_chronicle_owner(e.chronicle_id)
      and exists (select 1 from public.map_scenes s where s.encounter_id = e.id);
  if not found then raise insufficient_privilege; end if;
end;
$$;

-- Al salir de En juego, RLS ya impide que los jugadores reciban el UPDATE.
-- Enviar solo un aviso de invalidación. Cada cliente vuelve a consultar con sus permisos.
create or replace function public.sync_encounter_scene()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (old.status, old.name) is distinct from (new.status, new.name)
    and auth.uid() is not null and not public.is_narrator_or_chronicle_owner(old.chronicle_id)
    and exists (select 1 from public.map_scenes where encounter_id = old.id) then
    raise insufficient_privilege;
  end if;
  if new.chronicle_id is distinct from old.chronicle_id
    and exists (select 1 from public.map_scenes where encounter_id = new.id) then
    raise exception 'No se puede trasladar un encuentro con mapa a otra crónica';
  end if;
  update public.map_scenes set name = new.name, status = new.status
    where encounter_id = new.id and (name, status) is distinct from (new.name, new.status);
  if found and new.chronicle_id is not null and (old.status = 'in_game' or new.status = 'in_game')
    and (old.status, old.name) is distinct from (new.status, new.name) then
    perform realtime.send('{}'::jsonb, 'changed', 'mesa:' || new.chronicle_id::text, true);
  end if;
  return new;
end;
$$;
drop trigger if exists sync_encounter_scene on public.encounters;
create trigger sync_encounter_scene after update of status, name, chronicle_id on public.encounters
  for each row execute function public.sync_encounter_scene();

drop policy if exists mesa_channel_read on realtime.messages;
create policy mesa_channel_read on realtime.messages for select to authenticated
  using (realtime.topic() in (select 'mesa:' || c.id::text from public.get_my_chronicle_ids() as c(id)));

revoke all on function public.guard_encounter_scene(), public.sync_encounter_scene(),
  public.create_map_encounter(uuid,text), public.set_map_encounter_status(uuid,text) from public, anon;
grant execute on function public.create_map_encounter(uuid,text),
  public.set_map_encounter_status(uuid,text) to authenticated;

commit;
