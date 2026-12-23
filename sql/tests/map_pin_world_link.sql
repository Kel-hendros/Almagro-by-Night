-- psql -v ON_ERROR_STOP=1 en una copia local con el mapa (map_scenes, map_pins) y
-- world_documents.sql instalados. Sin datos persistentes.
-- Prueba que el enlace `[[Título]]` de una chincheta abra y entregue fichas de Mundo.
begin;
do $test$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); x uuid:=gen_random_uuid();
  pa uuid:=gen_random_uuid(); pb uuid:=gen_random_uuid(); pc uuid:=gen_random_uuid(); px uuid:=gen_random_uuid();
  cr uuid:=gen_random_uuid(); scene uuid:=gen_random_uuid();
  shown uuid:=gen_random_uuid(); hidden uuid:=gen_random_uuid(); plain uuid:=gen_random_uuid();
  by_id uuid:=gen_random_uuid(); by_id_hidden uuid:=gen_random_uuid(); ring uuid; ring2 uuid;
  letter uuid; secret uuid; memo uuid; old uuid;
begin
  insert into auth.users(id) values(a),(b),(c),(x);
  insert into public.players(id,user_id,name) values(pa,a,'Narrador'),(pb,b,'Selene'),(pc,c,'Bruno'),(px,x,'Otro');
  insert into public.chronicles(id,creator_id,name,invite_code) values(cr,pa,'Prueba chinchetas',left(cr::text,6));
  insert into public.chronicle_participants(chronicle_id,player_id,role)
    values(cr,pa,'narrator'),(cr,pb,'player'),(cr,pc,'player') on conflict do nothing;
  insert into public.map_scenes(id,chronicle_id,name,status) values(scene,cr,'Despacho','in_game');
  insert into public.map_pins(id,scene_id,x,y,shown_to_players,body) values
    (shown,scene,1,1,true,'Hay una [[Carta de Liandra]], un [[Secreto de Selene]], un [[Apunte]] y la [[Vieja|carta vieja]].'),
    (hidden,scene,2,2,false,'Hay una [[Carta de Liandra]].'),
    (plain,scene,3,3,true,'Nada que enlazar.');
  insert into public.revelations(chronicle_id,title,created_by_player_id,body_markdown)
    values(cr,'Vieja',pa,'Hola') returning id into old;

  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  letter:=public.world_create(cr,'knowledge','Carta de Liandra');
  memo:=public.world_create(cr,'note','Apunte');
  assert public.open_map_pin_link(shown,'carta de liandra')=letter,'El narrador no abrió su Conocimiento';
  assert public.open_map_pin_link(shown,'Apunte') is null,'Una chincheta abrió una nota del Diario';
  assert public.open_map_pin_link(shown,'No existe') is null;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  secret:=public.world_create(cr,'npc','Secreto de Selene');
  assert public.world_access(letter) is null;
  assert public.open_map_pin_link(plain,'Carta de Liandra') is null,'Entregó sin que la nota lo nombre';
  assert public.open_map_pin_link(hidden,'Carta de Liandra') is null,'Entregó desde una chincheta oculta';
  assert public.world_access(letter) is null;
  assert public.open_map_pin_link(shown,'Carta de Liandra')=letter,'No entregó el Conocimiento de Mundo';
  assert public.world_access(letter)='reader';
  assert public.open_map_pin_link(shown,'Carta de Liandra')=letter,'No volvió a abrir lo ya entregado';
  assert public.open_map_pin_link(shown,'Apunte') is null,'Entregó una nota del narrador';
  assert public.world_access(memo) is null;
  assert public.open_map_pin_link(shown,'Vieja')=old,'No entregó la revelación anterior';
  assert public.world_access(old)='reader';

  perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
  assert public.open_map_pin_link(shown,'Secreto de Selene') is null,'Entregó la ficha privada de otro jugador';
  assert public.world_access(secret) is null;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',x)::text,true);
  assert public.open_map_pin_link(shown,'Carta de Liandra') is null,'Entregó a alguien de fuera de la crónica';

  -- Enlaces por ID: dos fichas con el mismo título no se confunden y renombrar no rompe.
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  ring:=public.world_create(cr,'object','Anillo');
  ring2:=public.world_create(cr,'object','Anillo');
  perform set_config('role','none',true);
  insert into public.map_pins(id,scene_id,x,y,shown_to_players,body) values
    (by_id,scene,4,4,true,'Un [[doc:'||ring2||'|Anillo]], un [[doc:'||secret||'|Secreto]] y un [[doc:'||memo||'|Apunte]].'),
    (by_id_hidden,scene,5,5,false,'Un [[doc:'||ring||'|Anillo]].');
  update public.world_documents set title='Anillo de plata' where id=ring2;
  perform set_config('role','authenticated',true);
  assert public.open_map_pin_doc(by_id,ring2)=ring2,'El narrador no abrió por ID';
  assert public.open_map_pin_doc(by_id,memo) is null,'Abrió una nota por ID';

  perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
  assert public.open_map_pin_doc(by_id,ring) is null,'Entregó una ficha que la nota no nombra';
  assert public.open_map_pin_doc(by_id_hidden,ring) is null,'Entregó por ID desde una chincheta oculta';
  assert public.open_map_pin_doc(by_id,secret) is null,'Entregó por ID la ficha privada de otro jugador';
  assert public.open_map_pin_doc(by_id,memo) is null,'Entregó por ID una nota';
  assert public.open_map_pin_doc(by_id,ring2)=ring2,'No entregó la ficha renombrada';
  assert public.world_access(ring2)='reader' and public.world_access(ring) is null;
  assert public.world_access(secret) is null and public.world_access(memo) is null;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',x)::text,true);
  assert public.open_map_pin_doc(by_id,ring2) is null,'Entregó por ID a alguien de fuera de la crónica';

  perform set_config('role','none',true);
  assert exists(select 1 from public.revelation_players where revelation_id=old and player_id=pb),
    'La revelación anterior no quedó entregada en su tabla';
  assert (select count(*) from public.world_participants where player_id=pc)=1,'Quedaron permisos de más';
  assert not exists(select 1 from public.world_participants where player_id=px),'Quedaron permisos de más';
  raise notice 'Chinchetas: enlaces por título y por ID, entrega, notas y fichas privadas OK';
end;
$test$;
rollback;
