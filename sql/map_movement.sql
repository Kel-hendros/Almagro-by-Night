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
notify pgrst,'reload schema';
commit;
