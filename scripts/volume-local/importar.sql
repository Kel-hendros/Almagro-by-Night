begin;
create temp table paquete on commit drop as
 select convert_from(decode('PAYLOAD_BASE64','base64'),'UTF8')::jsonb as d;
select id as narrator from auth.users where email='narrador@atlas.test' \gset
select set_config('request.jwt.claims',json_build_object('sub',:'narrator','role','authenticated')::text,true) as claims \gset
select pair->>'id' as eid, pair->>'scene_id' as sid from paquete,
 lateral create_map_encounter((d->>'cid')::uuid,d->>'name') pair \gset
select (d->'origin'->>0)::float as ox,(d->'origin'->>1)::float as oy from paquete \gset
create temp table tramos on commit drop as
 select gen_random_uuid() as id,w from paquete,jsonb_array_elements(d->'walls') w;
insert into map_walls(id,scene_id,type,x1,y1,x2,y2,wall_height,elevation,is_open,blocks,locked)
 select id,:'sid',w->>'type',:ox+100*(w->'start'->>0)::float,:oy+100*(w->'start'->>1)::float,
 :ox+100*(w->'end'->>0)::float,:oy+100*(w->'end'->>1)::float,
 (w->>'height')::float,(w->>'elevation')::float,(w->>'open')::boolean,w->>'blocks',coalesce((w->>'locked')::boolean,false) from tramos;
insert into map_lights(scene_id,x,y,bright,dim,color,intensity,elevation)
 select :'sid',:ox+100*(l->>'x')::float,:oy+100*(l->>'z')::float,least(.85,(l->>'dim')::float),
 (l->>'dim')::float,l->>'color',(l->>'power')::float,(l->>'elevation')::float
 from paquete,jsonb_array_elements(d->'lights') l;
update map_scenes set volume=jsonb_build_object('format','babn.room/1','manifest',concat(d->>'folder','/',d->>'manifest'),
 'origin',d->'origin','bindings',coalesce((select jsonb_object_agg(w->>'bind',id) from tramos where w->>'type'='door'),'{}'::jsonb)),
 weather=nullif(d->'weather','null'::jsonb),grid_type='square',grid_size=100,grid_meters_per_cell=1,grid_opacity=0,background_url=null,lighting_enabled=true,ambient=(d->>'ambient')::float
 from paquete where id=:'sid';
select :'sid';
commit;
