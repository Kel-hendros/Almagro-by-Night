-- Después de map_initiative.sql. Estados por participante, independientes de map_tokens.hidden.
begin;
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
  sheet jsonb;
  levels jsonb;
  needed int;
  minimum int := 1;
  enabled boolean := p_value > 0;
  step_size float8;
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
    if t.hidden or t.character_sheet_id is null
       or not exists (select from public.get_my_character_sheet_ids() sid where sid=t.character_sheet_id)
       or not exists (select from public.map_scenes where id=t.scene_id and status='in_game')
    then raise insufficient_privilege; end if;
  end if;

  if p_key is null or p_value is null or p_value < 0 or p_value > 120 then raise invalid_parameter_value; end if;
  conditions := coalesce(actor->'conditions','{}'::jsonb);
  effects := coalesce(actor->'effects','{}'::jsonb);
  case p_key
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
    if t.character_sheet_id is not null then
      select data into sheet from public.character_sheets where id=t.character_sheet_id;
      select jsonb_object_agg(id,lvl) into levels from (
        select item->>'id' as id, max((item->>'level')::int) lvl
        from jsonb_array_elements(sheet->'disciplines') item
        where item->>'id' in ('10','11','27','29','44','5') and item->>'level' ~ '^[0-9]{1,2}$'
        group by 1
      ) levels_by_id;
      if role_name <> 'narrator' and coalesce((levels->>needed::text)::int,0)<minimum then
        raise insufficient_privilege;
      end if;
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
    if t.character_sheet_id is null then
      sheet := t.resource;
      if sheet->>'kind'='npc' then
        select props into sheet from public.chronicle_entities where id=(t.resource->>'entityId')::uuid
          and chronicle_id=(select chronicle_id from public.map_scenes where id=t.scene_id);
      end if;
      select jsonb_object_agg(case name when 'obtenebracion' then '27' when 'fortaleza' then '11' else '5' end, lvl)
        into levels from (
          select translate(lower(f->>'name'),'ó','o') as name, (f->>'value')::int as lvl
          from jsonb_array_elements(sheet->'groups') g, jsonb_array_elements(g->'fields') f
          where f->>'value' ~ '^[0-9]{1,2}$'
          union all select translate(lower(key),'ó','o'), value::int from jsonb_each_text(sheet->'stats')
          where value ~ '^[0-9]{1,2}$'
        ) a where name in ('obtenebracion','fortaleza','celeridad');
    end if;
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
-- Conservar retratos personalizados. Solo sustituir el icono original de la invocación.
update public.map_tokens set image_url='images/map-powers/brazo-del-abismo.webp'
  where resource->>'summonType'='tentacle'
    and (image_url is null or image_url='images/svgs/tentaculo.svg');
notify pgrst,'reload schema';
commit;
