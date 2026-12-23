-- Ejecutar tras map_encounters, map_discovery, encounter_asset_silhouette, map_heights y map_tags.
-- Cada alta usa los permisos del narrador y una sola transacción.
begin;
alter table public.encounter_design_assets add column if not exists scenario_key text;
create unique index if not exists encounter_asset_scenario_version
  on public.encounter_design_assets(chronicle_id,owner_user_id,scenario_key)
  where scenario_key is not null;

create or replace function public.import_map_scenario(p_chronicle_id uuid,p_name text,p_plan jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  result jsonb;
  sid uuid;
  config jsonb := p_plan->'scene';
  a jsonb;
  asset public.encounter_design_assets%rowtype;
  refs jsonb := '{}';
  ids jsonb := '{}';
  node uuid;
  pin uuid;
  t jsonb;
  p jsonb;
  prefix text := 'chronicle/'||p_chronicle_id||'/encounter-assets/';
begin
  if auth.uid() is null or public.is_narrator_or_chronicle_owner(p_chronicle_id) is not true then
    raise insufficient_privilege;
  end if;
  if p_plan->>'format' is distinct from 'babn.scenario/1' or config->>'background_url' is null
    or jsonb_array_length(p_plan->'instances')>1024 or jsonb_array_length(p_plan->'assets')>256
    then raise invalid_parameter_value; end if;

  result := public.create_map_encounter(p_chronicle_id,p_name);
  sid := (result->>'scene_id')::uuid;
  update public.map_scenes set
    background_url=config->>'background_url', grid_type=config->>'grid_type',
    grid_size=(config->>'grid_size')::float8, grid_opacity=(config->>'grid_opacity')::smallint,
    grid_meters_per_cell=(config->>'grid_meters_per_cell')::float8,
    grid_offset_x=(config->>'grid_offset_x')::float8, grid_offset_y=(config->>'grid_offset_y')::float8,
    lighting_enabled=(config->>'lighting_enabled')::boolean, ambient=(config->>'ambient')::float8,
    ambient_color=config->>'ambient_color', lighting_settings=config->'lighting_settings',
    weather=nullif(config->'weather','null'::jsonb)
    where id=sid and status='wip';
  if not found then raise insufficient_privilege; end if;

  for a in select value from jsonb_array_elements(p_plan->'assets') loop
    if a->>'key' is null or length(a->>'key')>101 or a->>'version' !~ '^[0-9a-f]{64}$'
       or a->>'version' is null or not starts_with(a->>'path',prefix)
       or position('..' in a->>'path')>0 then raise invalid_parameter_value; end if;
    if a ? 'silhouette' then
      insert into public.encounter_design_assets
        (chronicle_id,owner_user_id,name,category,image_path,silhouette,length_meters,scenario_key,is_shared)
        values (p_chronicle_id,auth.uid(),a->>'name','decor',a->>'path',a->'silhouette',
          (a->>'meters')::float8,a->>'version',false) returning * into asset;
    else
      select * into strict asset from public.encounter_design_assets where chronicle_id=p_chronicle_id
        and owner_user_id=auth.uid() and scenario_key=a->>'version' and image_path=a->>'path' and category='decor';
    end if;
    refs := refs || jsonb_build_object(a->>'key',jsonb_build_object('id',asset.id,'url',a->>'url',
      'name',asset.name,'rings',asset.silhouette->'rings'));
  end loop;

  -- Nunca se conservan IDs de la mesa original. Una misma pieza puede aportar
  -- decorado, POI y luz. Se identifican en tablas distintas con la misma clave nueva.
  for t in select value from jsonb_array_elements(p_plan->'instances') loop
    ids := ids || jsonb_build_object(t->>'id',gen_random_uuid());
  end loop;
  for t in select value from jsonb_array_elements(p_plan->'instances') loop
    a := refs->(t->>'key');
    if a is null then raise exception 'Falta un decorado'; end if;
    node := (ids->>(t->>'id'))::uuid;
    insert into public.map_tokens(id,scene_id,name,x,y,image_url,rotation,hidden,show_nameplate,resource)
      values(node,sid,a->>'name',(t->>'x')::float8,(t->>'y')::float8,a->>'url',(t->>'rotation')::real,
        (t->>'hidden')::boolean,false,jsonb_strip_nulls(jsonb_build_object(
          'kind','decor','assetId',a->'id','width',t->'width','aspect',t->'aspect','contours',a->'rings',
          'locked',t->'locked','movement',t->'movement','sight',t->'sight','light',t->'light',
          'layer',t->'z','scenarioPart',node,'parentPart',ids->(t->>'parent'))));
  end loop;

  insert into public.map_walls(scene_id,x1,y1,x2,y2,type,is_open,locked,secret,blocks,passable,limited,direction,floor,chain_id,elevation,wall_height,tags)
    select sid,x1,y1,x2,y2,type,is_open,locked,secret,blocks,passable,limited,direction,floor,chain_id,elevation,wall_height,coalesce(tags,'{}')
    from jsonb_to_recordset(p_plan->'walls') w(x1 float8,y1 float8,x2 float8,y2 float8,type text,
      is_open boolean,locked boolean,secret boolean,blocks text,passable boolean,limited boolean,direction text,floor text,chain_id text,elevation float8,wall_height float8,tags text[]);
  insert into public.map_lights(id,scene_id,x,y,bright,dim,color,intensity,animation,hidden,rotation,
     angle,inner_angle,kind,preset,source_radius,darkness,priority,active_below_ambient,elevation,tags)
    select coalesce((ids->>l.id)::uuid,gen_random_uuid()),sid,x,y,bright,dim,color,intensity,animation,hidden,
      rotation,angle,inner_angle,kind,preset,source_radius,darkness,priority,active_below_ambient,elevation,coalesce(tags,'{}')
    from jsonb_to_recordset(p_plan->'lights') l(id text,x float8,y float8,bright float8,dim float8,color text,
      intensity float8,animation text,hidden boolean,rotation float8,angle float8,inner_angle float8,kind text,
      preset text,source_radius float8,darkness boolean,priority float8,active_below_ambient float8,elevation float8,tags text[]);
  insert into public.map_fog(scene_id,ts,erasing,shape)
    select sid,ord,(value->>'erasing')::boolean,value->'shape'
    from jsonb_array_elements(p_plan->'fog') with ordinality as fog(value,ord);
  for p in select value from jsonb_array_elements(p_plan->'pins') loop
    pin := coalesce((ids->>(p->>'id'))::uuid,gen_random_uuid());
    insert into public.map_pins(id,scene_id,x,y,shown_to_players,data,body)
      values(pin,sid,(p->>'x')::float8,(p->>'y')::float8,(p->>'shown_to_players')::boolean,p->'data',p->>'body');
    if p->>'mode' in ('notify','pause') then
      perform public.map_discovery(sid,'configure','pin',pin,p->>'mode');
    end if;
  end loop;
  return result;
end;
$$;
revoke all on function public.import_map_scenario(uuid,text,jsonb) from public,anon;
grant execute on function public.import_map_scenario(uuid,text,jsonb) to authenticated;

-- Si se desplaza una pieza sola, se separa del mueble. El punto y la luz se
-- desplazan con su soporte. El trigger no concede permisos nuevos al actor.
create or replace function map_combat.move_scenario_parts()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  delta_angle float8 := radians(coalesce(new.rotation,0)-coalesce(old.rotation,0));
  c float8 := cos(delta_angle);
  s float8 := sin(delta_angle);
begin
  if pg_trigger_depth()>16 then raise invalid_parameter_value; end if;
  if pg_trigger_depth()=1 and new.resource ? 'parentPart' and (new.x,new.y) is distinct from (old.x,old.y) then
    update public.map_tokens set resource=resource-'parentPart' where id=new.id;
  end if;
  update public.map_tokens set
    x=new.x+(x-old.x)*c-(y-old.y)*s,
    y=new.y+(x-old.x)*s+(y-old.y)*c,
    rotation=coalesce(rotation,0)+degrees(delta_angle)
    where scene_id=new.scene_id and resource->>'kind'='decor'
      and resource->>'scenarioPart'=id::text and resource->>'parentPart'=new.id::text;
  update public.map_lights set x=new.x+(x-old.x)*c-(y-old.y)*s, y=new.y+(x-old.x)*s+(y-old.y)*c,
    rotation=case when rotation is null then null else rotation+degrees(delta_angle) end
    where scene_id=new.scene_id and id=new.id;
  update public.map_pins set x=new.x+(x-old.x)*c-(y-old.y)*s, y=new.y+(x-old.x)*s+(y-old.y)*c
    where scene_id=new.scene_id and id=new.id;
  return null;
end;
$$;
revoke all on function map_combat.move_scenario_parts() from public,anon,authenticated;
drop trigger if exists move_scenario_parts on public.map_tokens;
create trigger move_scenario_parts after update of x,y,rotation on public.map_tokens
  for each row when (new.resource->>'kind'='decor' and new.resource->>'scenarioPart'=new.id::text
    and (new.x,new.y,new.rotation) is distinct from (old.x,old.y,old.rotation))
  execute function map_combat.move_scenario_parts();
notify pgrst,'reload schema';
commit;
