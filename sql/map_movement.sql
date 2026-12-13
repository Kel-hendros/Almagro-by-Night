-- Después de map_initiative.sql. Una fila privada por encuentro, sin historial de posiciones.
begin;
create table if not exists map_combat.turn_travel (
  encounter_id uuid primary key references public.encounters(id) on delete cascade,
  action_id text not null,
  token_id uuid not null,
  start_x double precision not null,
  start_y double precision not null,
  meters double precision not null default 0,
  baseline double precision not null default 0,
  notice text,
  initial_notice text,
  revision bigint not null default 0
);
alter table map_combat.turn_travel enable row level security;
revoke all on map_combat.turn_travel from public,anon,authenticated;

-- El cliente mide los tramos recorridos. El servidor decide quién mueve, a qué
-- turno pertenecen y a dónde se puede volver. El límite es solo informativo.
create or replace function map_combat.map_turn_travel(
  p_token_id uuid,p_turn text,p_op text,p_x double precision,p_y double precision,
  p_meters double precision,p_notice text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t public.map_tokens%rowtype;
  e uuid;
  d jsonb;
  actor jsonb;
  role_name text;
  detailed boolean;
  forced boolean;
  travel map_combat.turn_travel%rowtype;
begin
  if auth.uid() is null or p_op is null or p_op not in ('read','move','reset') then raise insufficient_privilege; end if;
  if p_op='read' then
    select * into t from public.map_tokens where id=p_token_id;
  else
    select * into t from public.map_tokens where id=p_token_id for update;
  end if;
  if t.id is null then raise insufficient_privilege; end if;
  role_name := public.map_scene_role(t.scene_id);
  if role_name is null or (role_name<>'narrator' and t.hidden) then raise insufficient_privilege; end if;
  select enc.id,enc.data into e,d from public.map_scenes s join public.encounters enc on enc.id=s.encounter_id
    where s.id=t.scene_id and enc.status='in_game' for share of enc;
  if e is null or p_turn is distinct from coalesce(d->>'moveTurnId',d->>'activeInstanceId') then
    raise serialization_failure;
  end if;
  select i into actor from jsonb_array_elements(d->'instances') a
    join jsonb_array_elements(d->'instances') i on i->>'id'=coalesce(a->>'extraActionSourceInstanceId',a->>'id')
    where a->>'id'=d->>'activeInstanceId' and i->>'mapTokenId'=t.id::text;
  if actor is null then raise insufficient_privilege; end if;
  detailed := role_name='narrator' or ((t.character_sheet_id is not null or actor->>'isSummon'='true')
    and map_combat.controls_actor(d->'instances',actor->>'id'));
  if detailed is not true and p_op='read' and t.character_sheet_id is null then return null; end if;

  select * into travel from map_combat.turn_travel where encounter_id=e and action_id=p_turn and token_id=t.id;
  if p_op='reset' then
    if detailed is not true or travel.encounter_id is null then raise insufficient_privilege; end if;
    perform public.move_map_token(t.id,travel.start_x,travel.start_y);
    update map_combat.turn_travel set meters=baseline,notice=initial_notice,revision=revision+1
      where encounter_id=e returning * into travel;
  elsif p_op='move' then
    if p_meters is null or p_meters<0 or p_meters>='Infinity'::double precision
      or p_notice not in ('used','over') then raise invalid_parameter_value; end if;
    perform public.move_map_token(t.id,p_x,p_y);
    forced := role_name='narrator' and t.character_sheet_id is not null;
    if travel.encounter_id is null then
      travel.start_x := t.x;
      travel.start_y := t.y;
      travel.meters := 0;
      travel.baseline := 0;
    end if;
    if forced then
      -- El desplazamiento del narrador no se puede deshacer desde la ficha.
      travel.start_x := p_x;
      travel.start_y := p_y;
      travel.baseline := travel.meters;
      travel.initial_notice := travel.notice;
    else
      travel.meters := travel.meters + p_meters;
      travel.notice := p_notice;
    end if;
    insert into map_combat.turn_travel as old values
      (e,p_turn,t.id,travel.start_x,travel.start_y,travel.meters,travel.baseline,travel.notice,travel.initial_notice,1)
    on conflict (encounter_id) do update set
      action_id=excluded.action_id,token_id=excluded.token_id,start_x=excluded.start_x,start_y=excluded.start_y,
      meters=excluded.meters,baseline=excluded.baseline,notice=excluded.notice,
      initial_notice=excluded.initial_notice,revision=old.revision+1 returning * into travel;
  end if;
  if detailed is not true then
    if t.character_sheet_id is null then return null; end if;
    return jsonb_build_object('notice',travel.notice,'revision',coalesce(travel.revision,0));
  end if;
  return jsonb_build_object('meters',coalesce(travel.meters,0),'undo',coalesce(travel.meters>travel.baseline,false),
    'revision',coalesce(travel.revision,0),'notice',travel.notice);
end;
$$;
create or replace function public.map_turn_travel(
  p_token_id uuid,p_turn text,p_op text default 'read',p_x double precision default null,
  p_y double precision default null,p_meters double precision default null,p_notice text default null
) returns jsonb language sql security invoker set search_path = '' as $$
  select map_combat.map_turn_travel(p_token_id,p_turn,p_op,p_x,p_y,p_meters,p_notice);
$$;
revoke all on function map_combat.map_turn_travel(uuid,text,text,double precision,double precision,double precision,text),
  public.map_turn_travel(uuid,text,text,double precision,double precision,double precision,text) from public,anon;
grant execute on function map_combat.map_turn_travel(uuid,text,text,double precision,double precision,double precision,text),
  public.map_turn_travel(uuid,text,text,double precision,double precision,double precision,text) to authenticated;
-- Fuera de combate hay un recorrido por actor y un único cierre por grupo.
-- El estado viaja con la lista que ya leen la ficha y la iniciativa.
create or replace function map_combat.sync_exploration()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := new.data;
  roster jsonb := d->'instances';
  groups jsonb;
  cycle text := d->>'exploreId';
  number int := coalesce((d->>'exploreRound')::int,1);
  advance boolean;
begin
  if not exists (select from public.map_scenes where encounter_id=new.id) or jsonb_typeof(roster) is distinct from 'array' then
    return new;
  end if;
  if new.status<>'in_game' or d->>'activeInstanceId' is not null or d->>'combatReady'='true' then
    if cycle is not null then
      select coalesce(jsonb_agg(i-'explore' order by pos),'[]') into roster
        from jsonb_array_elements(roster) with ordinality a(i,pos);
      -- Los avisos resueltos al pasar a combate no vuelven al explorar.
      if d ? 'discoveries' then
        select jsonb_set(d,'{discoveries}',coalesce(jsonb_object_agg(key,
          case when value ? 'firedBy' then value || '{"ack":true}'::jsonb else value end),'{}'))
          into d from jsonb_each(d->'discoveries');
      end if;
      new.data := (d-'exploreRound'-'exploreId'-'explorePaused') || jsonb_build_object('instances',roster);
    end if;
    return new;
  end if;

  -- Agrupar por el primer PJ visible de cada rama. Un PNJ suelto no espera turno.
  with recursive members as (
    select i, i->>'id' id, i->>'followsId' parent
    from jsonb_array_elements(roster) i where i->>'visible'='true'
      and i->>'mapTokenId' is not null and i->>'isExtraAction' is distinct from 'true'
  ), tree as (
    select id, case when i->>'isPC'='true' then id end leader from members m
      where not exists(select from members p where p.id=m.parent)
    union all
    select m.id,coalesce(t.leader,case when m.i->>'isPC'='true' then m.id end)
      from tree t join members m on m.parent=t.id
  )
  select coalesce(jsonb_object_agg(id,leader),'{}') into groups from tree where leader is not null;

  select coalesce(bool_and(coalesce(i->'explore'->>'done'='true',false)
    and (i->'explore'->>'key') is not distinct from cycle),false) into advance
    from jsonb_array_elements(roster) i where groups->>(i->>'id')=i->>'id';
  if d->>'explorePaused'='true' then advance := false; end if;
  if advance then number := number+1; end if;
  if cycle is null or advance then cycle := gen_random_uuid()::text; end if;

  select coalesce(jsonb_agg(case
    when not (groups ? (i->>'id')) then i-'explore'
    when i->'explore'->>'key'=cycle then
      jsonb_set(i,'{explore,leader}',groups->(i->>'id'))
    else i || jsonb_build_object('explore',jsonb_build_object(
      'key',cycle,'round',number,'leader',groups->(i->>'id'),'meters',0,'step',0,'done',false))
      || case when i->>'isPC'='true' then jsonb_build_object('normalTurnId',cycle) else '{}' end
    end order by pos),'[]') into roster
    from jsonb_array_elements(roster) with ordinality a(i,pos)
    where not advance or i->>'isExtraAction' is distinct from 'true';
  -- La cabecera de la ficha recibe la instancia del PJ, sin detalles de la pausa.
  if d->>'explorePaused'='true' or old.data->>'explorePaused'='true' then
    select coalesce(jsonb_agg(case when not (i ? 'explore') then i
      when d->>'explorePaused'='true' then jsonb_set(i,'{explore,paused}','true')
      else i #- '{explore,paused}' end order by pos),'[]') into roster
      from jsonb_array_elements(roster) with ordinality a(i,pos);
  end if;
  new.data := d || jsonb_build_object('exploreId',cycle,'exploreRound',number,'instances',roster);
  return new;
end;
$$;
revoke all on function map_combat.sync_exploration() from public,anon,authenticated;
drop trigger if exists map_exploration on public.encounters;
create trigger map_exploration before update of data,status on public.encounters
  for each row execute function map_combat.sync_exploration();

-- Equivalente a ABNSheetMovement.combatRange. El cliente anticipa el límite
-- mientras arrastra. La base lo valida con la ficha actual al soltar.
create or replace function map_combat.explore_range(t public.map_tokens)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  profile jsonb := t.resource;
  dex int;
  wound int;
  top_speed int;
begin
  if t.character_sheet_id is not null then
    select data into profile from public.character_sheets where id=t.character_sheet_id;
    dex := coalesce(nullif(profile->>'destreza-value','')::int,0)+coalesce(nullif(profile->>'tempDestreza','')::int,0);
    select coalesce(max(pos),0) into wound from unnest(array['magullado','lastimado','lesionado',
      'herido','malherido','tullido','incapacitado']) with ordinality a(level,pos)
      where profile->>(level||'-value') in ('1','2','3');
  else
    if profile->>'kind'='npc' then
      select props into profile from public.chronicle_entities where id=(t.resource->>'entityId')::uuid
        and chronicle_id=(select chronicle_id from public.map_scenes where id=t.scene_id) and kind='npc';
    end if;
    select nullif(f->>'value','')::int into dex from jsonb_array_elements(profile->'groups') g,
      jsonb_array_elements(g->'fields') f where f->>'name'='Destreza' limit 1;
    dex := coalesce(dex,nullif(profile->'stats'->>'Destreza','')::int,0);
    wound := coalesce(coalesce((profile->>'maxHealth')::int,7)-(profile->>'health')::int,0);
  end if;
  top_speed := 20+3*greatest(0,dex);
  top_speed := case when wound>=7 then 0 when wound=6 then 1 when wound=5 then 3
    when wound=4 then 7 when wound=3 then top_speed/2 else top_speed end;
  return jsonb_build_object('free',case when wound>=4 then 0 else top_speed/2.0 end,'max',top_speed);
end;
$$;
revoke all on function map_combat.explore_range(public.map_tokens) from public,anon,authenticated;

create or replace function map_combat.explore(
  p_token_id uuid,p_turn text,p_op text,p_step int,p_spent double precision,
  p_x double precision,p_y double precision,p_meters double precision
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t public.map_tokens%rowtype;
  e uuid;
  d jsonb;
  actor jsonb;
  leader jsonb;
  trip jsonb;
  limits jsonb;
  idx int;
  gm boolean;
  scale double precision;
  total double precision;
  extra int;
  exhausted boolean;
begin
  if auth.uid() is null or p_op is null or p_op not in ('range','move','finish','reopen','next') then
    raise insufficient_privilege;
  end if;
  select * into t from public.map_tokens where id=p_token_id for update;
  if not found or t.hidden or public.map_scene_role(t.scene_id) is null then raise insufficient_privilege; end if;
  gm := public.map_scene_role(t.scene_id)='narrator';
  -- Serializar solo la confirmación. Dos jugadores pueden arrastrar al mismo tiempo.
  select enc.id,enc.data,s.grid_meters_per_cell/s.grid_size into e,d,scale
    from public.map_scenes s join public.encounters enc on enc.id=s.encounter_id
    where s.id=t.scene_id and enc.status='in_game' for update of enc;
  if e is null or p_turn is null or d->>'exploreId' is distinct from p_turn then raise serialization_failure; end if;
  select i,pos-1 into actor,idx from jsonb_array_elements(d->'instances') with ordinality a(i,pos)
    where i->>'mapTokenId'=t.id::text and i ? 'explore';
  trip := actor->'explore';
  if trip is null or (not gm and not map_combat.controls_actor(d->'instances',actor->>'id')) then raise insufficient_privilege; end if;
  select i into leader from jsonb_array_elements(d->'instances') i where i->>'id'=trip->>'leader';
  if leader is null then raise insufficient_privilege; end if;
  if p_op='range' then return map_combat.explore_range(t); end if;
  if d->>'explorePaused'='true' then raise insufficient_privilege; end if;
  if p_op='reopen' then
    if not gm or leader->'explore'->>'done'<>'true' then raise insufficient_privilege; end if;
  elsif leader->'explore'->>'done'='true' then raise insufficient_privilege;
  end if;
  if p_op in ('finish','reopen') then
    if actor->>'id'<>leader->>'id' then raise insufficient_privilege; end if;
    trip := trip || jsonb_build_object('done',p_op='finish');
  else
    if gm or trip->>'exhausted'='true' or p_step is distinct from (trip->>'step')::int
      or p_spent is distinct from (trip->>'meters')::double precision then raise serialization_failure; end if;
    select count(*) into extra from jsonb_array_elements(d->'instances') i
      where i->>'extraActionSourceInstanceId'=actor->>'id' and i->>'extraActionType'='celeridad';
    if p_op='move' then
      limits := map_combat.explore_range(t);
      total := p_spent+p_meters;
      if p_x is null or p_y is null or p_meters is null or p_meters<0
        or total > (limits->>'max')::double precision+0.000001
        or sqrt((t.x-p_x)^2+(t.y-p_y)^2)*scale > p_meters+0.00001 then raise invalid_parameter_value; end if;
      update public.map_tokens set x=p_x,y=p_y where id=t.id;
      exhausted := total >= (limits->>'max')::double precision-0.000001;
      trip := trip || jsonb_build_object('meters',total,'used',total>(limits->>'free')::double precision+0.000001,
        'exhausted',exhausted);
    elsif extra<=p_step then raise invalid_parameter_value;
    end if;
    if (exhausted or p_op='next') and extra>p_step then
      trip := trip || jsonb_build_object('meters',0,'used',false,'exhausted',false,'step',p_step+1);
    end if;
  end if;
  d := jsonb_set(d,array['instances',idx::text,'explore'],trip);
  -- Un seguidor es opcional. Al gastar todos los recorridos se cierra el grupo.
  if p_op='move' and not exists(select from jsonb_array_elements(d->'instances') i
    where i->'explore'->>'leader'=leader->>'id' and i->'explore'->>'exhausted' is distinct from 'true') then
    select pos-1 into idx from jsonb_array_elements(d->'instances') with ordinality a(i,pos) where i->>'id'=leader->>'id';
    d := jsonb_set(d,array['instances',idx::text,'explore','done'],'true');
  end if;
  update public.encounters set data=d where id=e returning data into d;
  return d;
end;
$$;
create or replace function public.map_explore(p_token_id uuid,p_turn text,p_op text,
  p_step int default null,p_spent double precision default null,p_x double precision default null,
  p_y double precision default null,p_meters double precision default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select map_combat.explore(p_token_id,p_turn,p_op,p_step,p_spent,p_x,p_y,p_meters);
$$;
revoke all on function map_combat.explore(uuid,text,text,int,double precision,double precision,double precision,double precision),
  public.map_explore(uuid,text,text,int,double precision,double precision,double precision,double precision) from public,anon;
grant execute on function map_combat.explore(uuid,text,text,int,double precision,double precision,double precision,double precision),
  public.map_explore(uuid,text,text,int,double precision,double precision,double precision,double precision) to authenticated;

-- Solo inicializar las mesas en juego que todavía no iniciaron combate.
update public.encounters e set data=data where status='in_game' and data->>'activeInstanceId' is null
  and not (data ? 'exploreId') and exists(select from public.map_scenes where encounter_id=e.id);

notify pgrst,'reload schema';
commit;
