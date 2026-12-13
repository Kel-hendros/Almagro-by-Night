-- Después de map_pins.sql y map_movement.sql. La visión la resuelve el motor del
-- jugador. La mesa arbitra el primer aviso y la pausa con el mismo lock que los pasos.
begin;
create or replace function map_combat.discovery(
  p_scene_id uuid,p_op text,p_kind text,p_target uuid,p_mode text,p_actor text,p_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  who text := public.map_scene_role(p_scene_id);
  eid uuid;
  d jsonb;
  rules jsonb;
  slot text := p_kind || ':' || p_target::text;
  rule jsonb;
  point jsonb;
begin
  if auth.uid() is null or who is null or p_op is null or
    (p_op='fire' and who<>'player') or (p_op<>'fire' and who<>'narrator') then
    raise insufficient_privilege;
  end if;
  select e.id,e.data into eid,d from public.map_scenes s join public.encounters e on e.id=s.encounter_id
    where s.id=p_scene_id and (p_op in ('configure','ack') or e.status='in_game') for update of e;
  if eid is null or (p_op not in ('configure','ack') and d->>'exploreId' is null) then
    raise serialization_failure;
  end if;
  rules := coalesce(d->'discoveries','{}');
  rule := rules->slot;
  if p_op='pause' then
    d := d || '{"explorePaused":true}'::jsonb;
  elsif p_op='resume' then
    d := d-'explorePaused';
    select coalesce(jsonb_object_agg(key,case when value ? 'firedBy' and value->>'mode'='pause'
      then value || '{"ack":true}'::jsonb else value end),'{}') into rules from jsonb_each(rules);
  elsif slot is null or p_kind not in ('pin','npc') then raise invalid_parameter_value;
  elsif p_op='configure' then
    if p_mode='none' then
      rules := rules-slot;
    else
      if p_mode is null or p_mode not in ('notify','pause') then raise invalid_parameter_value; end if;
      if p_kind='pin' then
        -- No copiar la nota, nombre ni icono de una chincheta privada al encuentro.
        select jsonb_build_object('x',x,'y',y) into point from public.map_pins
          where scene_id=p_scene_id and id=p_target;
      else
        select '{}'::jsonb into point from public.map_tokens where scene_id=p_scene_id and id=p_target
          and character_sheet_id is null and resource->>'kind' in ('npc','archetype')
          and resource->>'summonedBy' is null;
      end if;
      if point is null then raise invalid_parameter_value; end if;
      rules := jsonb_set(rules,array[slot],point || jsonb_build_object(
        'kind',p_kind,'id',p_target,'mode',p_mode,'key',gen_random_uuid()));
    end if;
  elsif p_op in ('fire','ack') then
    if rule is null or p_key is null or rule->>'key' is distinct from p_key then raise serialization_failure; end if;
    if p_op='ack' then
      if not (rule ? 'firedBy') then raise invalid_parameter_value; end if;
      rule := rule || '{"ack":true}'::jsonb;
    else
      if not exists(select from jsonb_array_elements(d->'instances') i
        where i->>'id'=p_actor and i->>'isPC'='true' and i ? 'explore'
          and map_combat.controls_actor(d->'instances',p_actor)) then raise insufficient_privilege; end if;
      if rule ? 'firedBy' then return d; end if;
      if p_kind='npc' and not exists(select from public.map_tokens t
        join jsonb_array_elements(d->'instances') i on i->>'mapTokenId'=t.id::text
        where t.id=p_target and t.scene_id=p_scene_id and not t.hidden and i->>'visible'='true'
          and i->>'isPC'='false' and i->'conditions'->>'hidden' is distinct from 'true'
          and i->'effects'->>'obfuscateActive' is distinct from 'true'
          and not map_combat.controls_actor(d->'instances',i->>'id'))
      then raise insufficient_privilege; end if;
      rule := rule || jsonb_build_object('firedBy',p_actor);
      if rule->>'mode'='pause' then d := d || '{"explorePaused":true}'::jsonb; end if;
    end if;
    rules := jsonb_set(rules,array[slot],rule);
  else raise invalid_parameter_value;
  end if;
  update public.encounters set data=jsonb_set(d,'{discoveries}',rules) where id=eid returning data into d;
  return d;
end;
$$;
create or replace function public.map_discovery(p_scene_id uuid,p_op text,p_kind text default null,
  p_target uuid default null,p_mode text default null,p_actor text default null,p_key text default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select map_combat.discovery(p_scene_id,p_op,p_kind,p_target,p_mode,p_actor,p_key);
$$;
revoke all on function map_combat.discovery(uuid,text,text,uuid,text,text,text),
  public.map_discovery(uuid,text,text,uuid,text,text,text) from public,anon;
grant execute on function map_combat.discovery(uuid,text,text,uuid,text,text,text),
  public.map_discovery(uuid,text,text,uuid,text,text,text) to authenticated;

-- Al mover la chincheta, invalidar los informes sobre su ubicación anterior.
create or replace function map_combat.sync_discovery_target()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  slot text := tg_argv[0] || ':' || old.id::text;
  path text[] := array['discoveries',slot];
begin
  if tg_op='DELETE' or old.scene_id is distinct from new.scene_id then
    update public.encounters e set data=e.data #- path from public.map_scenes s
      where s.id=old.scene_id and e.id=s.encounter_id and e.data #> path is not null;
  elsif (old.x,old.y) is distinct from (new.x,new.y) then
    update public.encounters e set data=jsonb_set(e.data,path,(e.data #> path) ||
      jsonb_build_object('x',new.x,'y',new.y,'key',gen_random_uuid())) from public.map_scenes s
      where s.id=old.scene_id and e.id=s.encounter_id and e.data #> path is not null;
  end if;
  return null;
end;
$$;
revoke all on function map_combat.sync_discovery_target() from public,anon,authenticated;
drop trigger if exists map_pin_discovery on public.map_pins;
create trigger map_pin_discovery after delete or update of x,y,scene_id on public.map_pins
  for each row execute function map_combat.sync_discovery_target('pin');
drop trigger if exists map_npc_discovery on public.map_tokens;
create trigger map_npc_discovery after delete or update of scene_id on public.map_tokens
  for each row execute function map_combat.sync_discovery_target('npc');
notify pgrst,'reload schema';
commit;
