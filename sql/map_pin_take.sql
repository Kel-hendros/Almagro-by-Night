-- Llevarse el objeto de un POI. Después de map_pins.sql, map_discovery.sql y world_documents.sql.
-- Solo agrega: tres funciones y dos disparadores nuevos. No cambia tablas ni datos.
--
-- Un POI con ficha de Objeto y «Se puede llevar» (`data.takeable`) le ofrece «Llevar» al jugador.
-- El pedido queda guardado en el encuentro (`data.takes`, por POI) hasta que el narrador lo aprueba
-- o lo rechaza. Mientras haya uno pendiente no se sale del turno del personaje activo y la
-- exploración queda en pausa, así que tampoco pasa de ronda.
-- Al aprobar, la ficha pasa a manos del personaje (`world_move`, que se la comparte a su jugador)
-- y el POI sale del mapa. Los demás pedidos por ese POI caen con él.
-- A cada jugador le queda su respuesta en `data.takeResults`, por hoja de personaje.
begin;

-- Deja `takes` sin listas vacías. Si no queda ningún pedido, lo quita y levanta la pausa que
-- había puesto un pedido, salvo que un descubrimiento siga esperando en pausa.
create or replace function map_combat.settle_takes(d jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  takes jsonb;
begin
  select coalesce(jsonb_object_agg(key,value),'{}') into takes from jsonb_each(coalesce(d->'takes','{}'))
    where jsonb_typeof(value)='array' and jsonb_array_length(value)>0;
  if takes<>'{}'::jsonb then return jsonb_set(d,'{takes}',takes); end if;
  if d->>'takesPaused'='true' and not exists(select from jsonb_each(coalesce(d->'discoveries','{}')) r
    where r.value ? 'firedBy' and r.value->>'mode'='pause' and r.value->>'ack' is distinct from 'true') then
    d := d-'explorePaused';
  end if;
  return d-'takes'-'takesPaused';
end;
$$;

-- Anota la respuesta para cada pedido de `actors`: una por hoja, la última pisa a la anterior.
create or replace function map_combat.take_results(d jsonb,asks jsonb,slot text,actors text[],accepted boolean)
returns jsonb language sql volatile set search_path = '' as $$
  select jsonb_set(d,'{takeResults}',coalesce(d->'takeResults','{}') || coalesce(jsonb_object_agg(
    a->>'sheet',jsonb_build_object('ok',accepted,'pin',slot,'key',gen_random_uuid())),'{}'))
  from jsonb_array_elements(asks) a where a->>'actor'=any(actors);
$$;

create or replace function map_combat.pin_take(p_pin_id uuid,p_op text,p_actor text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.ent_my_player_id();
  pin public.map_pins;
  who text;
  chronicle uuid;
  eid uuid;
  d jsonb;
  slot text := p_pin_id::text;
  asks jsonb;
  sheet uuid;
  recipient uuid;
begin
  select * into pin from public.map_pins where id=p_pin_id;
  if pin.id is null or auth.uid() is null or me is null then raise insufficient_privilege; end if;
  who := public.map_scene_role(pin.scene_id);
  if who is null or p_op is null or p_op not in ('ask','cancel','approve','deny')
    or (p_op in ('ask','cancel'))<>(who='player') then
    raise insufficient_privilege;
  end if;
  select e.id,e.data,s.chronicle_id into eid,d,chronicle
    from public.map_scenes s join public.encounters e on e.id=s.encounter_id
    where s.id=pin.scene_id and e.status='in_game' for update of e;
  if eid is null then raise serialization_failure; end if;
  asks := coalesce(d->'takes'->slot,'[]');

  if p_op='ask' then
    if not pin.shown_to_players or pin.data->>'takeable' is distinct from 'true'
      or not exists(select from public.world_documents w where w.id::text=pin.data->>'docId'
        and w.chronicle_id=chronicle and w.kind='object' and not w.is_archived) then
      raise insufficient_privilege;
    end if;
    select (i->>'characterSheetId')::uuid into sheet from jsonb_array_elements(d->'instances') i
      where i->>'id'=p_actor and i->>'isPC'='true' and i->>'characterSheetId' is not null
        and map_combat.controls_actor(d->'instances',p_actor);
    if sheet is null then raise insufficient_privilege; end if;
    if exists(select from jsonb_array_elements(asks) a where a->>'actor'=p_actor) then return d; end if;
    asks := asks || jsonb_build_object('actor',p_actor,'sheet',sheet,'player',me,'at',now());
  elsif p_op='cancel' then
    select coalesce(jsonb_agg(a),'[]') into asks from jsonb_array_elements(asks) a where a->>'player'<>me::text;
  elsif p_op='deny' then
    if not exists(select from jsonb_array_elements(asks) a where a->>'actor'=p_actor) then
      raise serialization_failure;
    end if;
    d := map_combat.take_results(d,asks,slot,array[p_actor],false);
    select coalesce(jsonb_agg(a),'[]') into asks from jsonb_array_elements(asks) a where a->>'actor'<>p_actor;
  else
    select (a->>'sheet')::uuid into sheet from jsonb_array_elements(asks) a where a->>'actor'=p_actor;
    if sheet is null then raise serialization_failure; end if;
    select p.id into recipient from public.character_sheets s join public.players p on p.user_id=s.user_id
      where s.id=sheet;
    -- Valida el acceso del narrador a la ficha y se la comparte al jugador como lector.
    perform public.world_move((pin.data->>'docId')::uuid,null,sheet,recipient);
    d := map_combat.take_results(d,asks,slot,array[p_actor],true);
    d := map_combat.take_results(d,asks,slot,
      array(select a->>'actor' from jsonb_array_elements(asks) a where a->>'actor'<>p_actor),false);
    update public.encounters set data=d where id=eid;
    -- El objeto ya no está en el mapa. Al irse el POI, su disparador retira todos sus pedidos.
    delete from public.map_pins where id=p_pin_id;
    select e.data into d from public.encounters e where e.id=eid;
    return d;
  end if;

  d := map_combat.settle_takes(jsonb_set(d,array['takes'],coalesce(d->'takes','{}') || jsonb_build_object(slot,asks)));
  update public.encounters set data=d where id=eid returning data into d;
  return d;
end;
$$;
create or replace function public.map_pin_take(p_pin_id uuid,p_op text,p_actor text default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select map_combat.pin_take(p_pin_id,p_op,p_actor);
$$;
revoke all on function map_combat.settle_takes(jsonb),map_combat.take_results(jsonb,jsonb,text,text[],boolean),
  map_combat.pin_take(uuid,text,text),
  public.map_pin_take(uuid,text,text) from public,anon;
grant execute on function map_combat.pin_take(uuid,text,text),
  public.map_pin_take(uuid,text,text) to authenticated;

-- El POI se borró o cambió de escena: sus pedidos ya no tienen a qué responder.
create or replace function map_combat.sync_take_target()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='DELETE' or old.scene_id is distinct from new.scene_id then
    update public.encounters e set data=map_combat.settle_takes(e.data #- array['takes',old.id::text])
      from public.map_scenes s
      where s.id=old.scene_id and e.id=s.encounter_id and e.data #> array['takes',old.id::text] is not null;
  end if;
  return null;
end;
$$;
revoke all on function map_combat.sync_take_target() from public,anon,authenticated;
-- Disparador nuevo: el `drop` solo permite volver a aplicar este archivo.
drop trigger if exists map_pin_take_target on public.map_pins;
create trigger map_pin_take_target after delete or update of scene_id on public.map_pins
  for each row execute function map_combat.sync_take_target();

-- Con un pedido sin resolver no se sale del turno del personaje activo, y la exploración queda en
-- pausa. Corre antes que map_exploration (orden alfabético), que es quien avanza la ronda y respeta
-- la pausa. Fuera de juego los pedidos y sus respuestas se descartan.
create or replace function map_combat.hold_for_takes()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status<>'in_game' then
    if new.data ?| array['takes','takesPaused','takeResults'] then
      new.data := new.data-'takes'-'takesPaused'-'takeResults';
    end if;
    return new;
  end if;
  if not (new.data ? 'takes') then return new; end if;
  if old.data ? 'takes' and old.data->>'activeInstanceId' is not null
    and new.data->>'activeInstanceId' is distinct from old.data->>'activeInstanceId' then
    raise exception 'take_pending' using errcode='P0001',
      hint='Hay un pedido de llevar un objeto sin resolver.';
  end if;
  if new.data->>'activeInstanceId' is null and new.data->>'combatReady' is distinct from 'true'
    and new.data->>'explorePaused' is distinct from 'true' then
    new.data := new.data || '{"explorePaused":true,"takesPaused":true}'::jsonb;
  end if;
  return new;
end;
$$;
revoke all on function map_combat.hold_for_takes() from public,anon,authenticated;
-- Disparador nuevo: el `drop` solo permite volver a aplicar este archivo.
drop trigger if exists map_combat_take_hold on public.encounters;
create trigger map_combat_take_hold before update of data,status on public.encounters
  for each row execute function map_combat.hold_for_takes();

notify pgrst,'reload schema';
commit;
