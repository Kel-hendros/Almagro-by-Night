-- Después de map_initiative.sql. Estados por participante, independientes de map_tokens.hidden.
begin;
-- Obtener las disciplinas del actor, nunca las de su líder.
create or replace function map_combat.actor_levels(t public.map_tokens)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  profile jsonb;
  levels jsonb;
begin
  if t.character_sheet_id is not null then
    select data into profile from public.character_sheets where id=t.character_sheet_id;
    select jsonb_object_agg(id,lvl) into levels from (
      select item->>'id' as id, max((item->>'level')::int) lvl
      from jsonb_array_elements(profile->'disciplines') item
      where item->>'id' in ('10','11','27','29','44','5') and item->>'level' ~ '^[0-9]{1,2}$'
      group by 1
    ) levels_by_id;
  else
    profile := t.resource;
    if profile->>'kind'='npc' then
      select props into profile from public.chronicle_entities where id=(t.resource->>'entityId')::uuid
        and kind='npc' and archived_at is null
        and chronicle_id=(select chronicle_id from public.map_scenes where id=t.scene_id);
    end if;
    with traits as (
      select f->>'name' as label, f->>'value' as val
        from jsonb_array_elements(profile->'groups') g, jsonb_array_elements(g->'fields') f
      union all select key,value from jsonb_each_text(profile->'stats')
    ), normalized as (
      select case translate(lower(trim(label)),'óÓ','oo')
        when 'obtenebracion' then '27' when 'obtenebration' then '27'
        when 'fortaleza' then '11' when 'fortitude' then '11'
        when 'celeridad' then '5' when 'celerity' then '5'
        when 'ofuscacion' then '29' when 'obfuscate' then '29'
        when 'extincion' then '10' when 'quietus' then '10'
        when 'vuelo' then '44' when 'flight' then '44'
      end as id, val
      from traits where val ~ '^[0-9]{1,2}$'
    )
    select jsonb_object_agg(id,lvl) into levels from (
      select id,max(val::int) lvl from normalized where id is not null group by id
    ) levels_by_id;
  end if;
  return coalesce(levels,'{}'::jsonb);
end;
$$;
revoke all on function map_combat.actor_levels(public.map_tokens) from public,anon,authenticated;

-- Para una ficha ajena o un PNJ de Mundo, exponer únicamente los poderes utilizables.
create or replace function map_combat.follower_powers(p_encounter_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  roster jsonb;
  scene uuid;
  token public.map_tokens%rowtype;
  levels jsonb;
  result jsonb := '{}';
  powers jsonb;
begin
  select e.data->'instances',s.id into roster,scene
    from public.encounters e join public.map_scenes s on s.encounter_id=e.id
    where e.id=p_encounter_id and e.status='in_game';
  if auth.uid() is null or scene is null or public.map_scene_role(scene) is distinct from 'player'
    then raise insufficient_privilege; end if;
  for token in select t.* from public.map_tokens t
    join jsonb_array_elements(roster) i on i->>'mapTokenId'=t.id::text
    where t.scene_id=scene and not t.hidden and i->>'followsId' is not null
      and (t.character_sheet_id is not null or t.resource->>'kind'='npc')
      and map_combat.controls_actor(roster,i->>'id')
  loop
    levels := map_combat.actor_levels(token);
    select coalesce(jsonb_agg(power),'[]'::jsonb) into powers from (values
      ('power_obfuscation_veil','29',1),('power_fly','44',1),('power_quietus_silence_sphere','10',1),
      ('power_obtenebration_night_shroud','27',2),('power_obtenebration_tentacles','27',3)
    ) v(power,disc,minimum) where (levels->>disc)::int>=minimum;
    result := result || jsonb_build_object(token.id::text,powers);
  end loop;
  return result;
end;
$$;
create or replace function public.follower_powers(p_encounter_id uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select map_combat.follower_powers(p_encounter_id);
$$;
revoke all on function map_combat.follower_powers(uuid),public.follower_powers(uuid) from public,anon;
grant execute on function map_combat.follower_powers(uuid),public.follower_powers(uuid) to authenticated;

create or replace function map_combat.change_map_trait(
  p_encounter_id uuid, p_token_id uuid, p_key text, p_value numeric
) returns void language plpgsql security definer set search_path = '' as $$
declare
  t public.map_tokens%rowtype;
  d jsonb;
  actor jsonb;
  pos int;
  role_name text;
  conditions jsonb;
  effects jsonb;
  levels jsonb;
  needed int;
  minimum int := 1;
  enabled boolean := p_value > 0;
  step_size float8;
  center_point jsonb;
  summoned int := 0;
  arm_number int := 0;
  v record;
  strength int;
  dex int;
begin
  select e.data, s.grid_size into d, step_size
    from public.encounters e join public.map_scenes s on s.encounter_id=e.id
    join public.map_tokens tok on tok.scene_id=s.id
    where e.id=p_encounter_id and tok.id=p_token_id for update of e;
  if not found or auth.uid() is null then raise insufficient_privilege; end if;
  select * into strict t from public.map_tokens where id=p_token_id;
  role_name := public.map_scene_role(t.scene_id);
  if role_name is null then raise insufficient_privilege; end if;
  select i, ord-1 into actor,pos from jsonb_array_elements(d->'instances') with ordinality a(i,ord)
    where i->>'isExtraAction' is distinct from 'true' and i->>'mapTokenId'=t.id::text;
  if actor is null then raise insufficient_privilege; end if;
  if role_name <> 'narrator' then
    if t.hidden or not map_combat.controls_actor(d->'instances',actor->>'id')
       or not exists (select from public.map_scenes where id=t.scene_id and status='in_game')
    then raise insufficient_privilege; end if;
  end if;

  if p_key is null or p_value is null or p_value < 0 or p_value > 120 then raise invalid_parameter_value; end if;
  conditions := coalesce(actor->'conditions','{}'::jsonb);
  effects := coalesce(actor->'effects','{}'::jsonb);
  case p_key
    when 'dismiss_summon' then
      -- El permiso de controlar un seguidor común nunca habilita borrarlo.
      if p_value<>0 or actor->>'isSummon' is distinct from 'true' or actor->>'followsId' is null
        then raise insufficient_privilege; end if;
      delete from public.map_tokens where id=t.id and scene_id=t.scene_id
        and character_sheet_id is null and resource->>'kind'='archetype'
        and nullif(resource->>'summonType','') is not null
        and resource->>'summonedBy'=actor->>'followsId';
      if not found then raise insufficient_privilege; end if;
      -- El trigger ya actualizó la iniciativa.
      return;
    when 'flying','blinded','prone','hidden' then
      if p_value not in (0,1) then raise invalid_parameter_value; end if;
      if p_key='hidden' and effects->>'obfuscateActive'='true' then raise invalid_parameter_value; end if;
      conditions := jsonb_set(conditions,array[p_key],to_jsonb(enabled));
    when 'power_fly' then
      needed := 44;
      conditions := jsonb_set(conditions,'{flying}',to_jsonb(enabled));
    when 'power_obfuscation_veil' then
      needed := 29;
      if enabled and effects->>'obfuscateActive' is distinct from 'true' then
        effects := effects || jsonb_build_object('obfuscateActive',true,
          'obfuscateAppliedHidden',conditions->>'hidden' is distinct from 'true');
        conditions := jsonb_set(conditions,'{hidden}','true');
      elsif not enabled then
        if effects->>'obfuscateAppliedHidden'='true' then conditions := conditions - 'hidden'; end if;
        effects := effects - 'obfuscateActive' - 'obfuscateAppliedHidden';
      end if;
    when 'power_quietus_silence_sphere' then
      needed := 10;
      effects := jsonb_set(effects,'{silence_sphere}',to_jsonb(enabled));
    when 'power_obtenebration_night_shroud' then
      needed := 27;
      minimum := 2;
      if enabled and p_value < 0.5 then raise invalid_parameter_value; end if;
      effects := jsonb_set(effects,'{night_shroud}',to_jsonb(p_value));
      if not enabled then
        effects := effects - 'shroud_light';
      elsif not (effects ? 'shroud_light') then
        -- Nace en la casilla libre más cercana. El origen no sigue al token.
        select jsonb_build_object('x',t.x+dx*step_size,'y',t.y+dy*step_size) into center_point
          from generate_series(-3,3) dx, generate_series(-3,3) dy
          where t.x+dx*step_size>=step_size/2 and t.y+dy*step_size>=step_size/2
            and not exists (select from public.map_tokens m where m.scene_id=t.scene_id
              and abs(m.x-t.x-dx*step_size)<step_size*greatest(m.size,1)-0.01
              and abs(m.y-t.y-dy*step_size)<step_size*greatest(m.size,1)-0.01)
          order by dx*dx+dy*dy,dy,dx limit 1;
        effects := effects || jsonb_build_object('shroud_light',jsonb_build_object('id',gen_random_uuid())
          || coalesce(center_point,jsonb_build_object('x',t.x,'y',t.y)));
      end if;
    when 'power_obtenebration_tentacles' then
      needed := 27;
      minimum := 3;
      if p_value<>trunc(p_value) or p_value>12 then raise invalid_parameter_value; end if;
    else raise invalid_parameter_value;
  end case;

  -- El jugador puede retirar un efecto aunque haya cambiado la ficha.
  if needed is not null and enabled then
    if role_name <> 'narrator' and d->>'activeInstanceId' is not null and not exists (
      select from jsonb_array_elements(d->'instances') i where i->>'id'=d->>'activeInstanceId'
        and (i->>'id'=actor->>'id' or i->>'extraActionSourceInstanceId'=actor->>'id')
    ) then raise insufficient_privilege; end if;
    levels := map_combat.actor_levels(t);
    if role_name <> 'narrator' and coalesce((levels->>needed::text)::int,0)<minimum then
      raise insufficient_privilege;
    end if;
  end if;

  if p_key='power_obtenebration_tentacles' then
    if not enabled then
      delete from public.map_tokens where scene_id=t.scene_id and resource->>'summonedBy'=actor->>'id'
        and resource->>'summonType'='tentacle';
      return;
    end if;
    if exists (select from public.map_tokens where scene_id=t.scene_id and resource->>'summonedBy'=actor->>'id')
      then raise exception 'Ya hay brazos invocados'; end if;
    strength := coalesce((levels->>'27')::int,3) + coalesce((levels->>'11')::int,0);
    dex := coalesce((levels->>'27')::int,3) + coalesce((levels->>'5')::int,0);
    for v in
      select t.x+dx*step_size px,t.y+dy*step_size py from generate_series(-6,6) dx, generate_series(-6,6) dy
      where t.x+dx*step_size>=step_size/2 and t.y+dy*step_size>=step_size/2
      and not exists (select from public.map_tokens m where m.scene_id=t.scene_id
        and abs(m.x-t.x-dx*step_size)<step_size*greatest(m.size,1)-0.01
        and abs(m.y-t.y-dy*step_size)<step_size*greatest(m.size,1)-0.01)
      order by dx*dx+dy*dy,dy,dx limit p_value::int
    loop
      summoned := summoned + 1;
      -- Una numeración por escena, incluso con más de un invocador.
      loop
        arm_number := arm_number + 1;
        exit when not exists (select from public.map_tokens m where m.scene_id=t.scene_id
          and m.name='Tentáculo '||arm_number);
      end loop;
      insert into public.map_tokens(scene_id,x,y,name,image_url,color,hidden,resource)
      values(t.scene_id,v.px,v.py,'Tentáculo '||arm_number,'images/map-powers/brazo-del-abismo.webp',t.color,t.hidden,
        jsonb_build_object('kind','archetype','summonType','tentacle','summonedBy',actor->>'id',
          'health',4,'maxHealth',4,'stats',jsonb_build_object('Fuerza',strength,'Destreza',dex)));
    end loop;
    if summoned < p_value then raise exception 'No hay lugar para los brazos'; end if;
    -- El trigger del roster incorporó las invocaciones. No sobrescribir ese documento.
    return;
  end if;
  actor := actor || jsonb_build_object('conditions',conditions,'effects',effects);
  update public.encounters set data=jsonb_set(d,array['instances',pos::text],actor) where id=p_encounter_id;
end;
$$;
create or replace function public.change_map_trait(
  p_encounter_id uuid, p_token_id uuid, p_key text, p_value numeric
) returns void language sql security invoker set search_path = '' as $$
  select map_combat.change_map_trait(p_encounter_id,p_token_id,p_key,p_value);
$$;
revoke all on function map_combat.change_map_trait(uuid,uuid,text,numeric),
  public.change_map_trait(uuid,uuid,text,numeric) from public,anon;
grant execute on function map_combat.change_map_trait(uuid,uuid,text,numeric),
  public.change_map_trait(uuid,uuid,text,numeric) to authenticated;
-- Los Mantos ya activos conservan su diámetro y el último centro sobre el mapa.
with converted as (
  select e.id, jsonb_agg(case when t.id is not null and not (i->'effects' ? 'shroud_light')
      and jsonb_typeof(i#>'{effects,night_shroud}')='number' and i#>'{effects,night_shroud}'>'0'::jsonb
    then jsonb_set(i,'{effects,shroud_light}',jsonb_build_object('id',gen_random_uuid(),'x',t.x,'y',t.y))
    else i end order by pos) as roster
  from public.encounters e join public.map_scenes s on s.encounter_id=e.id
    cross join lateral jsonb_array_elements(e.data->'instances') with ordinality a(i,pos)
    left join public.map_tokens t on t.scene_id=s.id and i->>'mapTokenId'=t.id::text
  group by e.id
)
update public.encounters e set data=jsonb_set(e.data,'{instances}',c.roster) from converted c
  where e.id=c.id and c.roster is distinct from e.data->'instances';

-- El Manto es una fuente de oscuridad de la partida. Moverla no requiere
-- permisos sobre las luces del escenario ni crea un participante en la ronda.
create or replace function map_combat.move_map_shroud(
  p_encounter_id uuid, p_light_id uuid, p_x double precision, p_y double precision
) returns void language plpgsql security definer set search_path = '' as $$
declare
  d jsonb;
  scene uuid;
  actor jsonb;
  idx int;
  role_name text;
begin
  if auth.uid() is null then raise insufficient_privilege; end if;
  if p_x is null or p_y is null or p_x not between 0 and 1e7 or p_y not between 0 and 1e7
    then raise invalid_parameter_value; end if;
  select e.data,s.id into d,scene from public.encounters e join public.map_scenes s on s.encounter_id=e.id
    where e.id=p_encounter_id for update of e;
  role_name := public.map_scene_role(scene);
  if role_name is null then raise insufficient_privilege; end if;
  select i,ord-1 into actor,idx from jsonb_array_elements(d->'instances') with ordinality a(i,ord)
    where i#>>'{effects,shroud_light,id}'=p_light_id::text and i->>'isExtraAction' is distinct from 'true';
  if actor is null then raise insufficient_privilege; end if;
  if role_name <> 'narrator' then
    if not map_combat.controls_actor(d->'instances',actor->>'id') or not exists (
      select from public.map_tokens where scene_id=scene and id::text=actor->>'mapTokenId' and not hidden
    ) then raise insufficient_privilege; end if;
    if d->>'activeInstanceId' is not null and not exists (
      select from jsonb_array_elements(d->'instances') i where i->>'id'=d->>'activeInstanceId'
        and coalesce(i->>'extraActionSourceInstanceId',i->>'id')=actor->>'id'
    ) then raise insufficient_privilege; end if;
  end if;
  update public.encounters set data=jsonb_set(d,array['instances',idx::text,'effects','shroud_light'],
    jsonb_build_object('id',p_light_id,'x',p_x,'y',p_y)) where id=p_encounter_id;
end;
$$;
create or replace function public.move_map_shroud(
  p_encounter_id uuid, p_light_id uuid, p_x double precision, p_y double precision
) returns void language sql security invoker set search_path = '' as $$
  select map_combat.move_map_shroud(p_encounter_id,p_light_id,p_x,p_y);
$$;
revoke all on function map_combat.move_map_shroud(uuid,uuid,double precision,double precision),
  public.move_map_shroud(uuid,uuid,double precision,double precision) from public,anon;
grant execute on function map_combat.move_map_shroud(uuid,uuid,double precision,double precision),
  public.move_map_shroud(uuid,uuid,double precision,double precision) to authenticated;
-- Conservar retratos personalizados. Solo sustituir el icono original de la invocación.
update public.map_tokens set image_url='images/map-powers/brazo-del-abismo.webp'
  where resource->>'summonType'='tentacle'
    and (image_url is null or image_url='images/svgs/tentaculo.svg');
notify pgrst,'reload schema';
commit;
