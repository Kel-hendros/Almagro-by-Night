-- psql -v ON_ERROR_STOP=1 en una copia local con chronicle_notifications.sql, el mapa
-- y world_documents.sql instalados. Sin datos persistentes.
-- Prueba que compartir una ficha de Mundo avise como la entrega de una revelación.
begin;
do $test$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  pa uuid:=gen_random_uuid(); pb uuid:=gen_random_uuid(); pc uuid:=gen_random_uuid();
  cr uuid:=gen_random_uuid(); scene uuid:=gen_random_uuid(); pin uuid:=gen_random_uuid();
  npc uuid; know uuid; memo uuid; old uuid; n record;
begin
  insert into auth.users(id) values(a),(b),(c);
  insert into public.players(id,user_id,name) values(pa,a,'Narrador'),(pb,b,'Selene'),(pc,c,'Bruno');
  insert into public.chronicles(id,creator_id,name,invite_code) values(cr,pa,'Prueba avisos',left(cr::text,6));
  insert into public.chronicle_participants(chronicle_id,player_id,role)
    values(cr,pa,'narrator'),(cr,pb,'player'),(cr,pc,'player') on conflict do nothing;
  insert into public.revelations(chronicle_id,title,created_by_player_id,body_markdown)
    values(cr,'Vieja',pa,'Hola') returning id into old;

  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  npc:=public.world_create(cr,'npc','Roberto');
  know:=public.world_create(cr,'knowledge','La carta');
  memo:=public.world_create(cr,'note','Apunte');

  perform public.world_set_participant(npc,pb,'reader');
  perform public.world_set_participant(npc,pb,'editor');
  perform public.world_set_participant(know,pb,'reader');
  perform public.world_set_participant(memo,pb,'reader');
  perform public.world_set_participant(old,pb,'reader');
  perform public.world_set_participant(npc,null,'reader');

  perform set_config('role','none',true);
  select * into n from public.chronicle_notifications where metadata->>'revelationId'=npc::text and target_player_ids=array[pb];
  assert n.type='revelation' and n.title='Roberto' and n.visibility='targeted' and n.chronicle_id=cr
    and n.actor_player_id=pa and n.icon='user' and n.body='Te compartieron una ficha de Mundo','Aviso de ficha mal armado';
  assert (select count(*) from public.chronicle_notifications where metadata->>'revelationId'=npc::text
    and target_player_ids=array[pb])=1,'Cambiar el permiso volvió a avisar';
  assert (select count(*) from public.chronicle_notifications where metadata->>'revelationId'=npc::text
    and target_player_ids=array[pc])=1,'Compartir con todos no avisó al que faltaba';
  assert (select body from public.chronicle_notifications where metadata->>'revelationId'=know::text)
    ='Nuevo conocimiento disponible';
  assert (select count(*) from public.chronicle_notifications where metadata->>'revelationId'=old::text)=1,
    'Una revelación anterior avisó dos veces';
  assert not exists(select 1 from public.chronicle_notifications where metadata->>'revelationId'=memo::text),
    'Compartir una nota avisó';

  -- «Toda la crónica»: la ven todos sin ser participantes, avisa una vez a quien no la veía
  -- y quien entra después la encuentra. Cerrarla deja solo a los agregados uno por uno.
  declare
    open uuid; d uuid:=gen_random_uuid(); pd uuid:=gen_random_uuid(); failed boolean:=false;
  begin
    perform set_config('role','authenticated',true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
    open:=public.world_create(cr,'place','El Elíseo');
    perform public.world_set_participant(open,pb,'editor');
    perform public.world_set_everyone(open,true);
    perform public.world_set_everyone(open,true);
    perform set_config('role','none',true);
    assert (select count(*) from public.chronicle_notifications where metadata->>'revelationId'=open::text
      and target_player_ids=array[pc])=1,'Abrir a toda la crónica no avisó una sola vez al que faltaba';
    assert (select count(*) from public.world_participants where document_id=open)=1,'Abrir sumó participantes';
    insert into auth.users(id) values(d);
    insert into public.players(id,user_id,name) values(pd,d,'Recién llegada');
    insert into public.chronicle_participants(chronicle_id,player_id,role) values(cr,pd,'player');
    perform set_config('role','authenticated',true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',d)::text,true);
    assert public.world_access(open)='reader','Quien entró después no la lee';
    assert (public.world_catalog(cr)->'documents') @> jsonb_build_array(jsonb_build_object('id',open,'everyone',true)),
      'El catálogo no muestra la ficha abierta';
    assert public.world_access(npc) is null,'Abrir una ficha abrió otra';
    begin perform public.world_set_everyone(open,false); exception when others then failed:=true; end;
    assert failed,'Un lector pudo cerrar la ficha';
    perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
    assert public.world_access(open)='editor','El permiso propio no ganó sobre el de la crónica';
    perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
    perform public.world_set_everyone(open,false);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',d)::text,true);
    assert public.world_access(open) is null,'Cerrar la ficha no le quitó el acceso';
    perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
    assert public.world_access(open)='editor','Cerrar la ficha quitó a un participante';
    perform set_config('role','none',true);
    delete from public.chronicle_notifications where metadata->>'revelationId'=open::text;
  end;

  -- Quien abre una ficha desde una chincheta se suma solo: no se avisa a sí mismo.
  insert into public.map_scenes(id,chronicle_id,name,status) values(scene,cr,'Despacho','in_game');
  insert into public.map_pins(id,scene_id,x,y,shown_to_players,body)
    values(pin,scene,1,1,true,'Un [[doc:'||know||'|La carta]].');
  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
  assert public.open_map_pin_doc(pin,know)=know;
  -- Solo los de esta crónica: una base con datos tiene además avisos del sistema para todos.
  assert (select count(*) from public.chronicle_notifications where chronicle_id=cr)=1,'Bruno no ve solo su aviso';

  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  assert (select count(*) from public.chronicle_notifications where type='revelation')=3,
    'Selene no ve sus tres avisos';
  perform set_config('role','none',true);
  assert not exists(select 1 from public.chronicle_notifications where metadata->>'revelationId'=know::text
    and target_player_ids=array[pc]),'La chincheta avisó a quien la abrió';
  raise notice 'Mundo: aviso al compartir fichas, sin duplicar revelaciones ni avisar notas OK';
end;
$test$;
rollback;
