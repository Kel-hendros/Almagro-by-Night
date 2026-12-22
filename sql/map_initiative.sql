-- Después de map_encounters.sql y map_tokens_vision_light.sql.
-- Las fichas conservan sus datos privados. El encuentro sólo necesita la identidad
-- y el orden de los participantes, incluso cuando el jugador pliega la mesa.
begin;
create schema if not exists map_combat;

create or replace function map_combat.refresh_map_roster(scene uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  enc uuid;
  d jsonb;
  roster jsonb;
  extra jsonb;
  active text;
  removed jsonb;
begin
  select e.id, e.data into enc, d from public.map_scenes s
    join public.encounters e on e.id = s.encounter_id
    where s.id = scene for update of e;
  if not found then return; end if;

  -- Una única iniciativa por ficha, incluso con varias representaciones del PJ.
  -- Conservar los ids que la ficha y las acciones adicionales ya conocen.
  with previous as (
    select item, pos from jsonb_array_elements(d->'instances') with ordinality as i(item,pos)
      where not coalesce((item->>'isExtraAction')::boolean,false)
  ), tokens as (
    select distinct on (coalesce(t.character_sheet_id,t.id)) t.*
    from public.map_tokens t where t.scene_id = scene
      and (t.character_sheet_id is not null or t.resource->>'kind' in ('npc','archetype')
        or (t.resource is null and exists (select from previous where item->>'id'=t.id::text and item->>'mapTokenId' is null)))
    order by coalesce(t.character_sheet_id,t.id), t.hidden, t.id
  )
  select coalesce(jsonb_agg(coalesce(p.item,'{}'::jsonb) || jsonb_build_object(
    'id',coalesce(p.item->>'id',t.id::text), 'mapTokenId',t.id,
    'name',t.name, 'visible',not t.hidden, 'isPC',t.character_sheet_id is not null,
    'characterSheetId',t.character_sheet_id
  ) || case when t.resource->>'summonedBy' is not null
    then jsonb_build_object('followsId',t.resource->>'summonedBy','isSummon',true)
    else '{}'::jsonb end order by p.pos, t.name, t.id),'[]'::jsonb) into roster
  from tokens t left join lateral (
    select * from previous where
      (t.character_sheet_id is not null and item->>'characterSheetId'=t.character_sheet_id::text)
      or (t.character_sheet_id is null and item->>'characterSheetId' is null and coalesce(item->>'mapTokenId',item->>'id')=t.id::text)
    order by pos limit 1
  ) p on true;

  -- No descartar participantes manuales anteriores que no provienen de un token.
  roster := roster || coalesce((
    select jsonb_agg(i order by pos)
      from jsonb_array_elements(d->'instances') with ordinality a(i,pos)
      where i->>'mapTokenId' is null and i->>'isExtraAction' is distinct from 'true'
        and not exists (select from jsonb_array_elements(roster) r where r->>'id'=i->>'id')
  ),'[]'::jsonb);
  -- Los seguidores se enlazan al participante estable, aunque cambie la copia de su ficha.
  -- Si se retira al líder, los que quedan recuperan su iniciativa independiente.
  select coalesce(jsonb_agg(case when i->>'followsId' is not null and not exists (
      select from jsonb_array_elements(roster) l where l->>'id'=i->>'followsId'
    ) then i - 'followsId' - 'isSummon' else i end order by pos),'[]'::jsonb)
    into roster from jsonb_array_elements(roster) with ordinality a(i,pos);
  select coalesce(jsonb_agg(a.item order by a.pos),'[]'::jsonb) into extra
    from jsonb_array_elements(d->'instances') with ordinality a(item,pos)
    where (a.item->>'isExtraAction')::boolean
      and exists (select from jsonb_array_elements(roster) r where r->>'id'=a.item->>'extraActionSourceInstanceId');
  roster := roster || extra;
  active := d->>'activeInstanceId';
  -- Ocultar al participante conserva su turno, incluidas sus acciones adicionales.
  if active is not null and not exists (
    select from jsonb_array_elements(roster) i where i->>'id'=active
  ) then
    -- Conservar solo el lugar de la invocación hasta que el narrador avance.
    -- Volver al invocador le daría otro turno y repetiría los brazos anteriores.
    select i into removed from jsonb_array_elements(d->'instances') i where i->>'id'=active;
    removed := coalesce(removed,d->'dismissedTurn');
    if removed->>'isSummon'='true' and removed->>'id'=active and exists (
      select from jsonb_array_elements(roster) l where l->>'id'=removed->>'followsId'
    ) then
      d := d || jsonb_build_object('dismissedTurn',jsonb_build_object(
        'id',active,'isSummon',true,'name',removed->>'name','followsId',removed->>'followsId'));
    else
      d := d - 'dismissedTurn';
      select l->>'id' into active from jsonb_array_elements(roster) l
        where l->>'id'=removed->>'followsId';
    end if;
  end if;
  d := coalesce(d,'{}'::jsonb) || jsonb_build_object('instances',roster,'activeInstanceId',active);
  update public.encounters set data=d where id=enc and data is distinct from d;
end;
$$;

create or replace function map_combat.on_map_participant()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and
    (old.scene_id,old.character_sheet_id,old.name,old.hidden,old.resource->>'kind') is not distinct from
    (new.scene_id,new.character_sheet_id,new.name,new.hidden,new.resource->>'kind') then return null; end if;
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.scene_id <> new.scene_id) then
    perform map_combat.refresh_map_roster(old.scene_id);
  end if;
  if tg_op <> 'DELETE' then perform map_combat.refresh_map_roster(new.scene_id); end if;
  return null;
end;
$$;
revoke all on function map_combat.on_map_participant(), map_combat.refresh_map_roster(uuid) from public, anon, authenticated;
drop trigger if exists map_participants on public.map_tokens;
create trigger map_participants after insert or delete or update of scene_id, character_sheet_id, name, hidden, resource
  on public.map_tokens for each row execute function map_combat.on_map_participant();

-- Sólo los encuentros de Atlas, sin tocar encuentros anteriores ni mapas independientes.
do $$ declare s uuid; begin
  for s in select id from public.map_scenes where encounter_id is not null loop
    perform map_combat.refresh_map_roster(s);
  end loop;
end $$;

-- Devuelve el puesto del grupo sin copiar la tirada. Se admite que un seguidor
-- tenga invocaciones propias. Nunca se acepta un ciclo ni un enlace entre escenas.
create or replace function map_combat.turn_leader(roster jsonb, participant text, forbidden text default null)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  member jsonb;
  visited text[] := '{}';
begin
  while participant is not null loop
    if participant=forbidden or participant=any(visited) then raise invalid_parameter_value; end if;
    visited := array_append(visited,participant);
    select i into member from jsonb_array_elements(roster) i where i->>'id'=participant;
    if member is null then raise invalid_parameter_value; end if;
    participant := member->>'followsId';
  end loop;
  return member;
end;
$$;
revoke all on function map_combat.turn_leader(jsonb,text,text) from public, anon, authenticated;

-- El mapa conserva a todos. La participación la decide la raíz de cada grupo.
-- En mesas anteriores conservar las tiradas (incluido 0) y los grupos ya armados.
create or replace function map_combat.in_initiative(roster jsonb, participant text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  leader jsonb := map_combat.turn_leader(roster,participant);
begin
  return leader->>'isPC' is not distinct from 'true' or leader->>'mapTokenId' is null
    or coalesce((leader->>'inInitiative')::boolean, leader->>'initiative' is not null or exists (
      select from jsonb_array_elements(roster) i where i->>'followsId'=leader->>'id'
        and i->>'isSummon' is distinct from 'true'));
end;
$$;
revoke all on function map_combat.in_initiative(jsonb,text) from public,anon,authenticated;

create or replace function map_combat.set_map_follower(p_encounter_id uuid, p_target text, p_leader text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  d jsonb;
  scene uuid;
  follower jsonb;
  idx int;
begin
  select e.data,s.id into d,scene from public.encounters e join public.map_scenes s on s.encounter_id=e.id
    where e.id=p_encounter_id for update of e;
  if auth.uid() is null or scene is null or public.map_scene_role(scene) is distinct from 'narrator'
    then raise insufficient_privilege; end if;
  select i,ord-1 into follower,idx from jsonb_array_elements(d->'instances') with ordinality a(i,ord)
    where i->>'id'=p_target and i->>'mapTokenId' is not null
      and i->>'isExtraAction' is distinct from 'true' and i->>'isSummon' is distinct from 'true';
  if follower is null or not map_combat.in_initiative(d->'instances',p_target) then raise invalid_parameter_value; end if;
  if p_leader is null then
    follower := follower - 'followsId';
  else
    if not exists (select from jsonb_array_elements(d->'instances') i
        where i->>'id'=p_leader and i->>'mapTokenId' is not null
          and i->>'isExtraAction' is distinct from 'true' and i->>'isSummon' is distinct from 'true')
      then raise invalid_parameter_value; end if;
    perform map_combat.turn_leader(d->'instances',p_leader,p_target);
    if not map_combat.in_initiative(d->'instances',p_leader) then raise invalid_parameter_value; end if;
    follower := jsonb_set(follower,'{followsId}',to_jsonb(p_leader));
  end if;
  -- Si recupera su iniciativa propia, sigue participando.
  follower := follower || '{"inInitiative":true}'::jsonb;
  d := jsonb_set(d,array['instances',idx::text],follower);
  update public.encounters set data=d where id=p_encounter_id returning data into d;
  return d;
end;
$$;
create or replace function public.set_map_follower(p_encounter_id uuid,p_target text,p_leader text)
returns jsonb language sql security invoker set search_path = '' as $$
  select map_combat.set_map_follower(p_encounter_id,p_target,p_leader);
$$;
revoke all on function map_combat.set_map_follower(uuid,text,text),public.set_map_follower(uuid,text,text) from public,anon;
grant execute on function map_combat.set_map_follower(uuid,text,text),public.set_map_follower(uuid,text,text) to authenticated;

-- El control se deriva de la cadena actual, sin copiar dueños ni permisos a los tokens.
-- La función solo se invoca desde las operaciones que validan la escena y el rol.
create or replace function map_combat.controls_actor(roster jsonb, participant text)
returns boolean language plpgsql stable set search_path = '' as $$
declare
  member jsonb;
  visited text[] := '{}';
begin
  while participant is not null and not participant=any(visited) loop
    visited := array_append(visited, participant);
    select i into member from jsonb_array_elements(roster) i
      where i->>'id'=participant and i->>'isExtraAction' is distinct from 'true';
    if member is null or member->>'visible' is distinct from 'true' then return false; end if;
    if member->>'isPC'='true' and exists (
      select from public.get_my_character_sheet_ids() sid where sid::text=member->>'characterSheetId'
    ) then return true; end if;
    participant := member->>'followsId';
  end loop;
  return false;
end;
$$;
revoke all on function map_combat.controls_actor(jsonb,text) from public,anon,authenticated;

-- Extiende move_map_token de map_scenes.sql una vez que existe el roster de los encuentros.
create or replace function public.move_map_token(p_token_id uuid,p_x double precision,p_y double precision)
returns void language plpgsql security definer set search_path = '' as $$
declare
  t public.map_tokens%rowtype;
  actor_role text;
  encounter_data jsonb;
begin
  if auth.uid() is null then raise insufficient_privilege; end if;
  if p_x is null or p_y is null or p_x in ('NaN','Infinity','-Infinity') or p_y in ('NaN','Infinity','-Infinity')
    then raise invalid_parameter_value; end if;
  select * into t from public.map_tokens where id=p_token_id for update;
  if not found then raise insufficient_privilege; end if;
  actor_role := public.map_scene_role(t.scene_id);
  if actor_role is null then raise insufficient_privilege; end if;
  if actor_role <> 'narrator' then
    if t.hidden then raise insufficient_privilege; end if;
    -- Serializar el movimiento con Siguiente turno. Una acción de Celeridad
    -- corresponde exclusivamente al token de su participante de origen.
    select e.data into encounter_data from public.map_scenes s
      join public.encounters e on e.id=s.encounter_id
      where s.id=t.scene_id and e.status='in_game' for share of e;
    -- Un PJ o seguidor que explora guarda posición y metros en la misma operación.
    if encounter_data ? 'exploreId' or
       (encounter_data->>'combatReady'='true' and encounter_data->>'activeInstanceId' is null)
    then raise insufficient_privilege; end if;
    if encounter_data->>'activeInstanceId' is not null and not exists (
      select from jsonb_array_elements(encounter_data->'instances') a
        join jsonb_array_elements(encounter_data->'instances') i
          on i->>'id'=coalesce(a->>'extraActionSourceInstanceId',a->>'id')
      where a->>'id'=encounter_data->>'activeInstanceId' and i->>'mapTokenId'=t.id::text
    ) then raise insufficient_privilege; end if;
    if not exists (select from public.get_my_character_sheet_ids() sid where sid=t.character_sheet_id)
      and not exists (
        select from jsonb_array_elements(encounter_data->'instances') i
        where i->>'mapTokenId'=t.id::text and i->>'followsId' is not null
          and map_combat.controls_actor(encounter_data->'instances',i->>'id')
      ) then raise insufficient_privilege; end if;
  end if;
  update public.map_tokens set x=p_x,y=p_y where id=t.id;
end;
$$;
revoke all on function public.move_map_token(uuid,double precision,double precision) from public,anon;
grant execute on function public.move_map_token(uuid,double precision,double precision) to authenticated;

-- Actualizar bajo bloqueo de fila. Dos fichas que tiran juntas no se pisan.
-- El cliente nunca reemplaza el documento del encuentro.
create or replace function map_combat.change_map_initiative(
  p_encounter_id uuid, p_action text, p_target text, p_value integer, p_previous jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  d jsonb;
  scene uuid;
  playing boolean;
  gm boolean;
  roster jsonb;
  target jsonb;
  turn_round integer;
  leaving text[];
  next_id text;
begin
  select e.data, s.id, e.status='in_game' into d, scene, playing
    from public.encounters e join public.map_scenes s on s.encounter_id=e.id
    where e.id=p_encounter_id for update of e;
  if scene is null or auth.uid() is null or public.map_scene_role(scene) is null then raise insufficient_privilege; end if;
  gm := public.map_scene_role(scene)='narrator';
  roster := d->'instances';
  turn_round := coalesce((d->>'round')::integer,1);
  if p_action='sheet' then
    if playing is not true or p_value is null or p_value not between 0 and 999
       or not exists (select from public.get_my_character_sheet_ids() sid where sid::text=p_target) then
      raise insufficient_privilege;
    end if;
    select i into target from jsonb_array_elements(roster) i
      where i->>'characterSheetId'=p_target and i->>'isPC'='true'
        and i->>'isExtraAction' is distinct from 'true' limit 1;
    if target is null or target->>'followsId' is not null then return null; end if;
    p_target := target->>'id';
  elsif not gm then raise insufficient_privilege;
  end if;

  if p_action in ('include','exclude') then
    if p_action='exclude' then
      -- El cliente calcula el sucesor con las mismas reglas de salud y Celeridad
      -- que la flecha. Validar la foto y cambiar ambos en una sola escritura.
      next_id := p_previous->>'nextId';
      p_value := (p_previous->>'round')::int;
      p_previous := p_previous->'snapshot';
    end if;
    if d is distinct from p_previous then raise serialization_failure; end if;
    select i into target from jsonb_array_elements(roster) i where i->>'id'=p_target
      and i->>'mapTokenId' is not null and i->>'isPC'='false'
      and i->>'isExtraAction' is distinct from 'true' and i->>'isSummon' is distinct from 'true';
    if target is null or map_combat.in_initiative(roster,p_target)=(p_action='include')
      then raise invalid_parameter_value; end if;

    if p_action='include' then
      if p_value not between 0 and 999 or (d->>'activeInstanceId' is not null and p_value is null)
        then raise invalid_parameter_value; end if;
      -- Al final usa 0 y queda detrás de los empates. Sigue siendo editable.
      select jsonb_agg(case when i->>'id'=p_target then
        (i-'followsId') || jsonb_build_object('inInitiative',true,'initiative',p_value)
        else i end order by (i->>'id'=p_target and coalesce(p_value=0,false)),pos) into roster
        from jsonb_array_elements(roster) with ordinality a(i,pos);
    else
      -- Retirar la rama, conservando los enlaces internos. Un PJ que seguía
      -- a ese PNJ recupera su puesto propio junto con sus seguidores.
      with recursive branch(id) as (
        select p_target union
        select i->>'id' from branch b join jsonb_array_elements(roster) i on i->>'followsId'=b.id
          where i->>'isPC' is distinct from 'true'
      ) select array_agg(id) into leaving from branch;
      select jsonb_agg(case
        when i->>'id'=p_target then (i-'initiative'-'followsId') || '{"inInitiative":false}'::jsonb
        when i->>'isPC'='true' and i->>'followsId'=any(leaving) then
          (i-'followsId') || jsonb_build_object('initiative',coalesce((i->>'initiative')::int,
            (map_combat.turn_leader(roster,p_target)->>'initiative')::int))
        else i end order by pos) into roster
        from jsonb_array_elements(roster) with ordinality a(i,pos)
        where coalesce(i->>'extraActionSourceInstanceId','')<>all(leaving);
      if exists (select from jsonb_array_elements(d->'instances') i where i->>'id'=d->>'activeInstanceId'
          and coalesce(i->>'extraActionSourceInstanceId',i->>'id')=any(leaving))
        or d->'dismissedTurn'->>'followsId'=any(leaving) then
        if next_id is null then
          d := (d-'dismissedTurn'-'moveTurnId') || '{"activeInstanceId":null,"combatReady":true}'::jsonb;
        else
          p_action := 'advance';
          p_target := next_id;
        end if;
      end if;
    end if;
  end if;

  if p_action in ('sheet','score') then
    if p_value not between 0 and 999 or not exists (
      select from jsonb_array_elements(roster) i where i->>'id'=p_target and i->>'isExtraAction' is distinct from 'true'
        and i->>'followsId' is null and map_combat.in_initiative(roster,p_target)
    ) then raise invalid_parameter_value; end if;
    select jsonb_agg(case when i->>'id'=p_target then
      i || jsonb_build_object('initiative',p_value,'inInitiative',true) else i end order by pos)
      into roster from jsonb_array_elements(roster) with ordinality a(i,pos);
  elsif p_action='prepare' then
    if playing is not true or d is distinct from p_previous or d->>'activeInstanceId' is not null then
      raise serialization_failure;
    end if;
    select coalesce(jsonb_agg(i order by pos),'[]') into roster
      from jsonb_array_elements(roster) with ordinality a(i,pos) where i->>'isExtraAction' is distinct from 'true';
    d := d || jsonb_build_object('combatReady',true,'round',1);
  elsif p_action in ('advance','reset') then
    if d is distinct from p_previous then raise serialization_failure; end if;
    if p_action='reset' then
      select coalesce(jsonb_agg(case when i->>'initiative' is not null and i->>'isPC'='false'
        then (i-'initiative') || '{"inInitiative":true}'::jsonb else i-'initiative' end order by pos),'[]'::jsonb) into roster
        from jsonb_array_elements(roster) with ordinality a(i,pos) where i->>'isExtraAction' is distinct from 'true';
      p_target := null;
      turn_round := 1;
    else
      if playing is not true or p_value is null or p_value not in (turn_round,turn_round+1)
        or not exists (select from jsonb_array_elements(roster) i where i->>'id'=p_target
            and map_combat.in_initiative(roster,coalesce(i->>'extraActionSourceInstanceId',p_target))
            and map_combat.turn_leader(roster,p_target)->>'initiative' is not null
            and coalesce((i->>'extraActionRound')::integer,p_value)>=p_value) then raise invalid_parameter_value; end if;
      -- La ficha conserva el gasto incluso entre rondas. La marca perdura si
      -- estaba cerrada y solo cambia al comenzar un turno normal de ese PJ.
      select jsonb_agg(case
        when i->>'id'=p_target and i->>'isPC'='true'
          and i->>'isExtraAction' is distinct from 'true' and i->>'extraActionSourceInstanceId' is null
          and (p_value<>turn_round or d->>'activeInstanceId' is distinct from p_target)
        then i || jsonb_build_object('normalTurnId',gen_random_uuid())
        else i end order by pos) into roster
        from jsonb_array_elements(roster) with ordinality a(i,pos)
        where i->>'isExtraAction' is distinct from 'true' or (i->>'extraActionRound')::integer>=p_value;
      turn_round := p_value;
    end if;
    -- También las acciones extra tienen su propio recorrido, independiente del cupo de sangre.
    if p_target is null then
      d := d - 'moveTurnId' - 'combatReady';
    elsif d->>'activeInstanceId' is distinct from p_target or coalesce((d->>'round')::int,1)<>turn_round then
      d := d || jsonb_build_object('moveTurnId',gen_random_uuid());
    end if;
    d := (d - 'dismissedTurn') || jsonb_build_object('activeInstanceId',p_target,'round',turn_round);
  elsif p_action is null or p_action not in ('include','exclude') then raise invalid_parameter_value;
  end if;
  d := d || jsonb_build_object('instances',roster);
  if exists (select from public.encounters where id=p_encounter_id and data is distinct from d) then
    update public.encounters set data=d where id=p_encounter_id returning data into d;
  end if;
  return d;
end;
$$;
create or replace function public.change_map_initiative(
  p_encounter_id uuid, p_action text, p_target text default null, p_value integer default null, p_previous jsonb default null
) returns jsonb language sql security invoker set search_path = '' as $$
  select map_combat.change_map_initiative(p_encounter_id,p_action,p_target,p_value,p_previous);
$$;
grant usage on schema map_combat to authenticated;
revoke all on function map_combat.change_map_initiative(uuid,text,text,integer,jsonb),
  public.change_map_initiative(uuid,text,text,integer,jsonb) from public, anon;
grant execute on function map_combat.change_map_initiative(uuid,text,text,integer,jsonb),
  public.change_map_initiative(uuid,text,text,integer,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
