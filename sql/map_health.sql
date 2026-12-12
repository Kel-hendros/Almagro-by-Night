-- Después de map_initiative.sql. Sólo se escribe al confirmar un ajuste de salud.
begin;
create or replace function map_combat.change_map_health(
  p_encounter_id uuid, p_token_id uuid, p_type integer, p_delta integer, p_expected integer[]
) returns integer[] language plpgsql security definer set search_path = '' as $$
declare
  t public.map_tokens%rowtype;
  chronicle uuid;
  sheet jsonb;
  profile jsonb;
  entity uuid;
  keys constant text[] := array['magullado-value','lastimado-value','lesionado-value',
    'herido-value','malherido-value','tullido-value','incapacitado-value'];
  wounds integer[] := array[0,0,0]; -- Contundente, letal, agravado
  maximum integer := 7;
  remaining integer;
  field text;
  kind integer;
  n integer;
begin
  select tok.* into t from public.map_tokens tok
    join public.map_scenes s on s.id=tok.scene_id
    where tok.id=p_token_id and s.encounter_id=p_encounter_id
      and auth.uid() is not null and public.map_scene_role(s.id)='narrator'
    for update of tok;
  if not found then raise insufficient_privilege; end if;
  select chronicle_id into chronicle from public.map_scenes where id=t.scene_id;
  if p_type is null or p_type not between 1 and 3 or p_delta is null or p_delta=0 then
    raise invalid_parameter_value;
  end if;

  if t.character_sheet_id is not null then
    -- El vínculo del token por sí solo no da permisos sobre una ficha de otra crónica.
    select cs.data into sheet from public.character_sheets cs
      join public.chronicle_characters cc on cc.character_sheet_id=cs.id
      where cs.id=t.character_sheet_id and cc.chronicle_id=chronicle for update of cs;
    if not found or sheet is null then raise insufficient_privilege; end if;
    foreach field in array keys loop
      kind := coalesce(nullif(sheet->>field,'')::integer,0);
      if kind not between 0 and 3 then raise invalid_parameter_value; end if;
      if kind>0 then wounds[kind] := wounds[kind]+1; end if;
    end loop;
  else
    if t.resource->>'kind'='archetype' then
      profile := t.resource;
    elsif t.resource->>'kind'='npc' then
      entity := (t.resource->>'entityId')::uuid;
      select coalesce(props,'{}') into profile from public.chronicle_entities
        where id=entity and chronicle_id=chronicle and chronicle_entities.kind='npc' and archived_at is null for update;
      if not found then raise insufficient_privilege; end if;
    else raise invalid_parameter_value;
    end if;
    maximum := coalesce((profile->>'maxHealth')::integer,7);
    remaining := coalesce((profile->>'health')::integer,maximum);
    -- Las heridas antiguas sin tipo se presentan como contundentes.
    if profile->'wounds' is null then
      wounds[1] := maximum-remaining;
    else
      select array_agg(v::integer order by i) into wounds
        from jsonb_array_elements_text(profile->'wounds') with ordinality a(v,i);
    end if;
    if maximum<1 or remaining not between 0 and maximum or cardinality(wounds) is distinct from 3
      or array_position(wounds,null) is not null or 0>any(wounds)
      or wounds[1]+wounds[2]+wounds[3]<>maximum-remaining then raise invalid_parameter_value; end if;
  end if;
  if wounds is distinct from p_expected then raise serialization_failure; end if;
  if p_delta < -wounds[p_type] or p_delta > maximum-wounds[1]-wounds[2]-wounds[3] then
    raise invalid_parameter_value;
  end if;
  wounds[p_type] := wounds[p_type]+p_delta;
  if t.character_sheet_id is not null then
    n := 0;
    foreach field in array keys loop
      n := n+1;
      kind := case when n<=wounds[3] then 3 when n<=wounds[3]+wounds[2] then 2
        when n<=wounds[3]+wounds[2]+wounds[1] then 1 else 0 end;
      sheet := jsonb_set(sheet,array[field],to_jsonb(kind::text));
    end loop;
    update public.character_sheets set data=sheet || jsonb_build_object('mapHealthRevision',gen_random_uuid()),
      updated_at=now() where id=t.character_sheet_id;
  else
    profile := profile || jsonb_build_object('health',remaining-p_delta,'wounds',wounds);
    if entity is null then
      update public.map_tokens set resource=profile where id=t.id;
    else
      update public.chronicle_entities set props=profile,updated_at=now() where id=entity;
    end if;
  end if;
  return wounds;
end;
$$;
create or replace function public.change_map_health(
  p_encounter_id uuid, p_token_id uuid, p_type integer, p_delta integer, p_expected integer[]
) returns integer[] language sql security invoker set search_path = '' as $$
  select map_combat.change_map_health(p_encounter_id,p_token_id,p_type,p_delta,p_expected);
$$;
revoke all on function map_combat.change_map_health(uuid,uuid,integer,integer,integer[]),
  public.change_map_health(uuid,uuid,integer,integer,integer[]) from public,anon;
grant execute on function map_combat.change_map_health(uuid,uuid,integer,integer,integer[]),
  public.change_map_health(uuid,uuid,integer,integer,integer[]) to authenticated;
notify pgrst,'reload schema';
commit;
