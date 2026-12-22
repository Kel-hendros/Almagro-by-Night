-- psql -v ON_ERROR_STOP=1 en una copia local con world_documents.sql instalado.
-- Sin datos persistentes. Prueba las coordenadas de las fichas y lo que dibuja el Mapa.
begin;
do $test$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); x uuid:=gen_random_uuid();
  pa uuid:=gen_random_uuid(); pb uuid:=gen_random_uuid(); pc uuid:=gen_random_uuid(); px uuid:=gen_random_uuid();
  cr uuid:=gen_random_uuid();
  house uuid; box uuid; coin uuid; stars uuid; memo uuid; hidden uuid; m jsonb;
begin
  insert into auth.users(id) values(a),(b),(c),(x);
  insert into public.players(id,user_id,name) values(pa,a,'Narrador'),(pb,b,'Selene'),(pc,c,'Bruno'),(px,x,'Otro');
  insert into public.chronicles(id,creator_id,name,invite_code) values(cr,pa,'Prueba mapa',left(cr::text,6));
  insert into public.chronicle_participants(chronicle_id,player_id,role)
    values(cr,pa,'narrator'),(cr,pb,'player'),(cr,pc,'player') on conflict do nothing;

  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  house:=public.world_create(cr,'place','Refugio');
  box:=public.world_create(cr,'object','Caja');
  coin:=public.world_create(cr,'object','Moneda');
  stars:=public.world_create(cr,'knowledge','Desde acá se ven las estrellas');
  hidden:=public.world_create(cr,'place','Sótano secreto');
  assert public.world_map(cr)='[]'::jsonb,'El mapa no empezó vacío';
  perform public.world_set_map_mark(house,-34.6,-58.4);
  perform public.world_set_map_mark(stars,-34.5,-58.5);
  perform public.world_set_map_mark(hidden,-34.7,-58.3);
  begin perform public.world_set_map_mark(box,95,0); assert false,'Aceptó una latitud imposible';
    exception when raise_exception then null; end;
  begin perform public.world_set_map_mark(box,-34,null); assert false,'Aceptó media coordenada';
    exception when raise_exception then null; end;
  -- La caja está en el refugio y la moneda en la caja: heredan el punto del refugio.
  perform public.world_move(box,house,null);
  perform public.world_move(coin,box,null);
  m:=public.world_map(cr);
  assert jsonb_array_length(m)=5,'El narrador no ve sus cinco fichas en el mapa';
  assert m @> jsonb_build_array(jsonb_build_object('id',coin,'lat',-34.6,'lng',-58.4,'inside',house)),
    'La moneda no heredó el punto del refugio';
  assert m @> jsonb_build_array(jsonb_build_object('id',house,'inside',null,'can_place',true));
  assert public.world_map_mark(coin)->>'inside_title'='Refugio';
  -- Coordenadas propias y ubicación no conviven.
  perform public.world_set_map_mark(box,-34.61,-58.41);
  assert public.world_get(box)#>'{organization,location}'='null'::jsonb,'Ubicar en el mapa no sacó la caja del refugio';
  assert public.world_map(cr) @> jsonb_build_array(jsonb_build_object('id',coin,'lat',-34.61,'inside',box));
  perform public.world_move(box,house,null);
  assert not exists(select 1 from public.world_map_marks where document_id=box),'Mover no quitó las coordenadas propias';
  perform public.world_move(house,null,null,null,'Almagro');
  assert jsonb_array_length(public.world_map(cr))=2,'Un lugar movido a un texto siguió en el mapa';
  perform public.world_set_map_mark(house,-34.6,-58.4);

  -- Cada uno ve en el mapa solo lo que puede leer.
  perform public.world_set_participant(box,pb,'reader');
  perform public.world_set_participant(stars,pb,'editor');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  m:=public.world_map(cr);
  assert jsonb_array_length(m)=1 and m @> jsonb_build_array(jsonb_build_object('id',stars,'can_place',true)),
    'Selene vio de más, o la caja heredó el punto de un lugar que no conoce';
  assert public.world_map_mark(box)->>'lat' is null and (public.world_map_mark(box)->>'can_place')::boolean=false;
  assert public.world_map_mark(hidden) is null,'Leyó el punto de una ficha ajena';
  begin perform public.world_set_map_mark(box,-34,-58); assert false,'Un lector ubicó una ficha';
    exception when raise_exception then null; end;
  begin perform public.world_set_map_mark(hidden,-34,-58); assert false,'Ubicó una ficha que no ve';
    exception when raise_exception then null; end;
  perform public.world_set_map_mark(stars,-34.55,-58.55);
  assert (select count(*) from public.world_map_marks)=1,'La tabla mostró puntos de fichas que no lee';
  -- Una nota privada con coordenadas: solo la ve quien la escribió.
  memo:=public.world_create(cr,'note','Acá vi algo raro');
  perform public.world_set_map_mark(memo,-34.62,-58.42);
  assert jsonb_array_length(public.world_map(cr))=2;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  m:=public.world_map(cr);
  assert not m @> jsonb_build_array(jsonb_build_object('id',memo)),'El narrador vio la nota privada de Selene';
  assert m @> jsonb_build_array(jsonb_build_object('id',stars,'lat',-34.55)),'No se movió el punto';
  perform public.world_set_participant(house,pb,'reader');
  perform public.world_set_map_mark(stars,null,null);
  perform public.world_manage(hidden,'archive');

  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  m:=public.world_map(cr);
  assert m @> jsonb_build_array(jsonb_build_object('id',box,'inside',house)),'Compartir el refugio no mostró la caja';
  assert not m @> jsonb_build_array(jsonb_build_object('id',stars)),'Quitar el punto no lo sacó del mapa';
  assert jsonb_array_length(m)=3;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  assert not public.world_map(cr) @> jsonb_build_array(jsonb_build_object('id',hidden)),'Una ficha archivada siguió en el mapa';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',x)::text,true);
  assert public.world_map(cr)='[]'::jsonb,'Alguien de fuera de la crónica vio el mapa';
  raise notice 'Mundo: coordenadas, herencia del contenedor, permisos y notas en el mapa OK';
end;
$test$;
rollback;
