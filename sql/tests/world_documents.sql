-- psql -v ON_ERROR_STOP=1 en una copia local con world_documents.sql instalado.
-- Sin datos persistentes. Usar una transacción independiente para cada corrida.
begin;
do $test$
declare
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); x uuid:=gen_random_uuid();
  pa uuid:=gen_random_uuid(); pb uuid:=gen_random_uuid(); pc uuid:=gen_random_uuid(); px uuid:=gen_random_uuid();
  flower uuid; box uuid; house uuid;
  cr uuid:=gen_random_uuid(); doc uuid; note uuid; rev uuid; comment_id uuid; version timestamptz;
  first_pj uuid:=gen_random_uuid(); second_pj uuid:=gen_random_uuid(); other_pj uuid:=gen_random_uuid();
  detached_pj uuid:=gen_random_uuid();
  test_kind text; sample uuid; catalog jsonb;
begin
  insert into auth.users(id) values(a),(b),(c),(x);
  insert into public.players(id,user_id,name) values(pa,a,'Narrador'),(pb,b,'Selene'),(pc,c,'Bruno'),(px,x,'Otro');
  insert into public.chronicles(id,creator_id,name,invite_code) values(cr,pa,'Prueba documentos',left(cr::text,6));
  insert into public.chronicle_participants(chronicle_id,player_id,role)
    values(cr,pa,'narrator'),(cr,pb,'player'),(cr,pc,'player') on conflict do nothing;
  insert into public.character_sheets(id,user_id,name,data) values
    (first_pj,b,'Vera','{}'),(second_pj,b,'Mora','{}'),(other_pj,c,'Leo','{}'),(detached_pj,b,'Otra','{}');
  insert into public.chronicle_characters(chronicle_id,character_sheet_id) values
    (cr,first_pj),(cr,second_pj),(cr,other_pj);
  insert into public.revelations(chronicle_id,title,created_by_player_id,body_markdown)
    values(cr,'Carta',pa,'Hola') returning id into rev;
  insert into public.revelation_players(revelation_id,player_id) values(rev,pb);
  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  doc:=public.world_create(cr,'npc','Roberto');
  assert public.world_get(doc)->>'permission'='author';
  assert (select item->'players' from jsonb_array_elements(public.world_catalog(cr)->'documents') item
    where item->>'id'=doc::text)='[]'::jsonb,'Incluyó al narrador en un documento privado';
  assert public.world_get(doc)->'subtype_id'='null'::jsonb;
  foreach test_kind in array array['npc','place','object','group','knowledge','note'] loop
    sample:=public.world_create(cr,test_kind,'Prueba',p_subtype_id=>'other');
    assert public.world_get(sample)->>'subtype_id'='other';
    perform public.world_manage(sample,'delete');
  end loop;
  begin
    perform public.world_create(cr,'place','Café',p_subtype_id=>'ghoul');
    assert false,'Aceptó un subtipo de otro tipo';
  exception when check_violation then null; end;
  begin
    perform public.world_save(doc,(public.world_get(doc)->>'updated_at')::timestamptz,'Roberto','',null,p_subtype_id=>'Personalizado');
    assert false,'Aceptó texto libre';
  exception when check_violation then null; end;
  perform public.world_save(rev,(public.world_get(rev)->>'updated_at')::timestamptz,'Carta','Hola',null,p_subtype_id=>'secret');
  perform public.world_comment(doc,'Primero');
  assert public.world_get(doc)#>>'{comments,0,signature_name}'='Narrador';
  comment_id:=(public.world_get(doc)#>>'{comments,0,id}')::uuid;
  begin perform public.world_set_participant(doc,px,'editor'); assert false,'Fuera de la crónica'; exception when raise_exception then null; end;
  perform public.world_set_participant(doc,pb,'reader');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  foreach test_kind in array array['npc','place','object','group'] loop
    sample:=public.world_create(cr,test_kind,'Ficha de Selene',p_subtype_id=>'other');
    assert public.world_get(sample)->>'author_id'=pb::text;
    assert public.world_get(sample)->>'permission'='author';
    assert public.world_catalog(cr)->'documents' @> jsonb_build_array(
      jsonb_build_object('id',sample,'kind',test_kind,'players',jsonb_build_array(pb)));
    perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
    assert public.world_get(sample) is null,'Otro jugador vio una ficha sin compartir';
    perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
    perform public.world_set_participant(sample,pc,'editor');
    perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
    assert public.world_access(sample)='editor';
    perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
    perform public.world_manage(sample,'delete');
  end loop;
  begin
    perform public.world_create(cr,'knowledge','Conocimiento de jugador');
    assert false,'Un jugador creó un Conocimiento';
  exception when raise_exception then
    assert sqlerrm='Solo el narrador puede crear Conocimientos';
  end;
  assert public.world_get(rev)->>'kind'='knowledge';
  assert public.world_get(rev)->>'subtype_id'='secret';
  assert public.world_get(doc)#>>'{comments,0,body}'='Primero';
  assert public.world_get(doc)->>'permission'='reader';
  catalog:=public.world_catalog(cr);
  assert catalog->'documents' @> jsonb_build_array(jsonb_build_object('id',doc,'kind','npc',
    'created_at',public.world_get(doc)->'created_at','players',jsonb_build_array(pb)));
  assert not (catalog->'people' ? pa::text),'Incluyó al narrador como jugador';
  assert catalog->'people'->pb::text->>'name'=(select item->>'name'
    from jsonb_array_elements(public.world_get(doc)->'people') item where item->>'id'=pb::text);
  assert not (catalog->'people' ? pc::text),'Muestra un perfil sin acceso a las fichas visibles';
  begin perform public.world_profiles(cr,array[pc]); assert false,'Consultó perfiles directamente';
  exception when insufficient_privilege then null; end;
  assert public.world_get(doc)->'link_options' @> jsonb_build_array(jsonb_build_object('id',rev,'linked',false));
  perform public.world_comment(doc,repeat('x',3991)||'[[doc:'||rev||'|Carta]]');
  assert public.world_get(doc)->'link_options' @> jsonb_build_array(jsonb_build_object('id',rev,'linked',false));
  perform public.world_comment(doc,null,(select (item->>'id')::uuid
    from jsonb_array_elements(public.world_get(doc)->'comments') item where item->>'player_id'=pb::text));
  begin perform public.world_comment(doc,repeat('x',4001)); assert false,'Comentario demasiado largo'; exception when check_violation then null; end;
  version:=(public.world_get(doc)->>'updated_at')::timestamptz;
  begin perform public.world_save(doc,version,'Cambio','',null,p_subtype_id=>'mortal'); assert false,'Lector editó'; exception when raise_exception then null; end;
  begin perform public.world_set_participant(doc,pb,'editor'); assert false,'Se ascendió'; exception when raise_exception then null; end;
  begin perform public.world_comment(doc,null,comment_id); assert false,'Borró comentario ajeno'; exception when raise_exception then null; end;
  perform public.world_set_participant(doc,pc,'reader');
  assert jsonb_array_length(public.world_get(doc)->'comment_characters')=2;
  begin perform public.world_comment(doc,'Falso',null,other_pj); assert false,'Firmó con PJ ajeno'; exception when raise_exception then null; end;
  begin perform public.world_comment(doc,'Falso',null,detached_pj); assert false,'Firmó sin pertenecer a la crónica'; exception when raise_exception then null; end;
  perform public.world_comment(doc,'Segundo',null,second_pj);
  assert public.world_get(doc)#>>'{comments,0,signature_name}'='Mora';
  assert public.world_get(doc)#>>'{comments,1,body}'='Primero';
  perform public.world_comment(doc,'Segundo editado',(public.world_get(doc)#>>'{comments,0,id}')::uuid,first_pj);
  assert public.world_get(doc)#>>'{comments,0,character_sheet_id}'=second_pj::text;
  note:=public.world_create(cr,'note','Sospechoso 1',p_subtype_id=>'hypothesis');
  assert public.world_get(note)->>'subtype_id'='hypothesis';
  assert not (public.world_catalog(cr)->'documents' @> jsonb_build_array(jsonb_build_object('id',note)));
  begin perform public.world_set_link(doc,note,true); assert false,'Vinculó desde solo lectura'; exception when raise_exception then null; end;
  begin perform public.world_set_link(note,note,true); assert false,'Se vinculó a sí mismo'; exception when raise_exception then null; end;
  perform public.world_set_link(note,doc,true);
  assert public.world_get(note)->'link_options' @> jsonb_build_array(jsonb_build_object('id',doc,'linked',true));
  assert public.world_get(doc)->'link_options' @> jsonb_build_array(jsonb_build_object('id',note,'linked',true,'removable',true));
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  assert not (public.world_get(doc)->'link_options' @> jsonb_build_array(jsonb_build_object('id',note)));
  begin perform public.world_set_link(doc,note,false); assert false,'Quitó relación privada'; exception when raise_exception then null; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  perform public.world_set_participant(note,pc,'reader');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
  assert public.world_get(doc)->'link_options' @> jsonb_build_array(jsonb_build_object('id',note,'linked',true,'removable',false));
  begin perform public.world_set_link(doc,note,false); assert false,'Un lector quitó una relación'; exception when raise_exception then null; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  perform public.world_set_participant(note,pc,'editor');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
  assert public.world_get(rev) is null;
  assert public.world_get(note)->>'permission'='editor';
  assert jsonb_array_length(public.world_get(doc)->'comments')=2;
  begin perform public.world_set_participant(note,pa,'reader'); assert false,'Reenvió nota'; exception when raise_exception then null; end;
  begin perform public.world_manage(note,'delete'); assert false,'Borró nota ajena'; exception when raise_exception then null; end;
  perform public.world_save(note,(public.world_get(note)->>'updated_at')::timestamptz,'Pista','**Hola**',null);
  assert public.world_get(note)->>'subtype_id'='hypothesis','Una edición anterior borró el subtipo';
  perform public.world_save(note,(public.world_get(note)->>'updated_at')::timestamptz,'Pista','**Hola**',null,p_subtype_id=>'research');
  assert public.world_get(note)->>'subtype_id'='research';
  assert exists(select 1 from public.list_chronicle_notes_archive(cr) where id=note and body_markdown='**Hola**');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  assert public.world_get(note) is null;
  perform public.world_manage(rev,'archive');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  assert public.world_get(rev) is null;
  assert public.check_revelation_access(rev)->>'access'='denied';
  assert not (public.world_catalog(cr)->'documents' @> jsonb_build_array(jsonb_build_object('id',rev)));
  assert not exists(select from public.revelations where id=rev);
  assert not exists(select from public.revelation_players where revelation_id=rev);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  perform public.world_manage(rev,'restore');
  perform public.world_set_participant(rev,null,'editor');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  assert public.world_access(rev)='reader','La invitación masiva cambió un permiso previo';
  assert public.check_revelation_access(rev)->>'access'='player';
  assert exists(select from public.revelations where id=rev);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
  assert public.world_access(rev)='editor';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  perform public.world_set_participant(rev,pb,'remove');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  assert public.check_revelation_access(rev)->>'access'='denied';
  assert not exists(select from public.revelations where id=rev);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  assert public.check_note_access(note)->>'access'='denied';
  assert not exists(select 1 from public.list_chronicle_notes_archive(cr) where id=note);
  assert not exists(select 1 from public.chronicle_notes where id=note);
  perform public.world_set_participant(doc,pb,'editor');
  assert public.world_catalog(cr)->'documents' @> jsonb_build_array(jsonb_build_object('id',doc,'players',jsonb_build_array(pb,pc)));
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  perform public.world_save(doc,version,'Roberto Piu','## Texto',null,p_subtype_id=>'ghoul');
  begin perform public.world_save(doc,version,'Anterior','',null); assert false,'Sobrescribió edición'; exception when raise_exception then null; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  perform public.world_set_participant(doc,pb,'reader');
  perform public.world_set_participant(doc,pc,'remove');
  assert public.world_get(doc)->>'title'='Roberto Piu';
  assert public.world_get(doc)->>'subtype_id'='ghoul';
  assert public.world_catalog(cr)->'documents' @> jsonb_build_array(jsonb_build_object('id',doc,
    'subtype_id','ghoul','players',jsonb_build_array(pb)));
  perform public.world_save(doc,(public.world_get(doc)->>'updated_at')::timestamptz,'Roberto Piu','## Texto',null,p_subtype_id=>null);
  assert public.world_get(doc)->'subtype_id'='null'::jsonb;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
  assert public.world_get(doc) is null;
  assert not exists(select from public.world_documents where id=doc);
  assert not (public.world_catalog(cr)->'documents' @> jsonb_build_array(jsonb_build_object('id',doc)));
  begin perform public.world_comment(doc,'Hola'); assert false,'Comentó sin acceso'; exception when raise_exception then null; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  assert public.world_access(doc)='reader';
  assert public.world_get(note)->'link_options' @> jsonb_build_array(jsonb_build_object('id',doc,'title','Roberto Piu','linked',true));
  perform public.world_set_link(doc,note,false);
  assert not (public.world_get(note)->'link_options' @> jsonb_build_array(jsonb_build_object('id',doc,'linked',true)));
  perform public.world_set_link(note,doc,true);
  perform public.world_manage(note,'delete');
  assert public.world_get(note) is null;
  assert not (public.world_get(doc)->'link_options' @> jsonb_build_array(jsonb_build_object('id',note)));
  perform set_config('request.jwt.claims',jsonb_build_object('sub',x)::text,true);
  assert public.world_get(doc) is null;
  assert public.world_catalog(cr)='{"documents":[],"people":{}}'::jsonb;
  begin
    perform public.world_create(cr,'place','Lugar de un usuario ajeno');
    assert false,'Creó un documento sin pertenecer a la crónica';
  exception when raise_exception then
    assert sqlerrm='Sin acceso a la crónica';
  end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  flower:=public.world_create(cr,'object','Maceta');
  box:=public.world_create(cr,'object','Caja fuerte',p_subtype_id=>'container');
  assert public.world_get(box)->>'subtype_id'='container';
  house:=public.world_create(cr,'place','Refugio');
  perform public.world_set_participant(flower,pb,'reader');
  perform public.world_set_participant(box,pb,'reader');
  perform public.world_move(box,house,null);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  assert public.world_get(box)#>'{organization,location}'='{"hidden":true}'::jsonb;
  begin perform public.world_move(flower,house,null); assert false,'Ubicó en destino privado'; exception when raise_exception then null; end;
  perform public.world_move(flower,box,null);
  assert public.world_get(box)#>>'{organization,contents,0,title}'='Maceta';
  -- La casa oculta está por encima de la caja, fuera del ciclo visible.
  begin
    perform public.world_move(box,flower,null);
    assert false,'Creó un ciclo visible';
  exception when raise_exception then
    assert sqlerrm='No podés mover una ficha dentro de sí misma ni de su contenido';
  end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  perform public.world_set_participant(house,pb,'reader');
  perform public.world_set_participant(box,pb,'remove');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  begin
    perform public.world_move(house,flower,null);
    assert false,'Creó un ciclo a través de una caja oculta';
  exception when raise_exception then
    assert sqlerrm='No es posible asignar esa ubicación';
  end;
  assert public.world_get(house)#>'{organization,location}'='null'::jsonb;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  perform public.world_set_participant(box,pb,'reader');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  begin
    perform public.world_move(house,flower,null);
    assert false,'Creó un ciclo después de revelar la caja';
  exception when raise_exception then
    assert sqlerrm='No podés mover una ficha dentro de sí misma ni de su contenido';
  end;
  -- El texto libre reemplaza el vínculo aunque coincida con un documento visible.
  perform public.world_move(flower,null,null,p_location_text=>'  Caja   fuerte  ');
  assert public.world_get(flower)#>'{organization,location}'='{"kind":"text","title":"Caja fuerte"}'::jsonb;
  assert public.world_get(box)#>'{organization,contents}'='[]'::jsonb;
  begin perform public.world_move(flower,box,null,null,'Otra'); assert false,'Mezcló texto y enlace'; exception when raise_exception then null; end;
  begin perform public.world_move(flower,null,null,null,'   '); assert false,'Aceptó texto vacío'; exception when raise_exception then null; end;
  perform public.world_move(flower,null,null,null,'Buenos Aires');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  house:=public.world_create(cr,'place','Buenos Aires');
  perform public.world_set_participant(house,pb,'reader');
  assert public.world_get(flower)#>>'{organization,location,kind}'='text';
  assert public.world_get(house)#>'{organization,contents}'='[]'::jsonb;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  perform public.world_move(flower,house,null);
  assert public.world_get(house)#>>'{organization,contents,0,title}'='Maceta';
  perform public.world_move(flower,box,null);
  begin perform public.world_move(box,box,null); assert false,'Se contiene a sí misma'; exception when raise_exception then null; end;
  begin perform public.world_move(box,null,detached_pj); assert false,'PJ ajeno a crónica'; exception when raise_exception then null; end;
  begin perform public.world_move(box,null,other_pj); assert false,'Compartió sin confirmar'; exception when raise_exception then null; end;
  perform public.world_set_favorite(box,first_pj,'  Mis   pistas  ',true);
  perform public.world_set_favorite(box,first_pj,'MIS PISTAS',true);
  perform public.world_set_favorite(box,first_pj,'Caja',true);
  assert jsonb_array_length(public.world_get(box)#>'{organization,favorites}')=2;
  assert public.world_sheet(first_pj)->'documents' @> jsonb_build_array(jsonb_build_object('id',box,'categories',jsonb_build_array('Caja','Mis pistas')));
  assert public.world_sheet(second_pj)->'documents' @> jsonb_build_array(jsonb_build_object('id',box,'categories','[]'::jsonb));
  assert public.world_sheet(other_pj) is null;
  begin perform public.world_set_favorite(box,other_pj,'Ajeno',true); assert false,'Guardó para otro'; exception when raise_exception then null; end;
  perform public.world_set_favorite(box,first_pj,'caja',false);
  assert jsonb_array_length(public.world_get(box)#>'{organization,favorites}')=1;
  perform public.world_move(box,null,other_pj,pc);
  assert public.world_get(flower)#>>'{organization,location,title}'='Caja fuerte';
  assert public.world_get(box)#>>'{organization,location,kind}'='pc';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c)::text,true);
  assert public.world_access(box)='reader';
  assert public.world_get(flower) is null;
  assert public.world_get(box)#>'{organization,contents}'='[]'::jsonb;
  assert public.world_get(box)#>'{organization,favorites}'='[]'::jsonb;
  assert public.world_sheet(other_pj)->'documents' @> jsonb_build_array(jsonb_build_object('id',box,'carried',true));
  perform public.world_move(box,null,null,null,'Buenos Aires');
  assert public.world_sheet(other_pj)->'documents' @> jsonb_build_array(jsonb_build_object('id',box,'carried',false));
  assert public.world_get(box)#>>'{organization,location,title}'='Buenos Aires';
  perform public.world_move(box,null,null);
  assert public.world_get(box)#>'{organization,location}'='null'::jsonb;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  perform public.world_set_participant(box,pb,'remove');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
  assert not (public.world_sheet(first_pj)->'documents' @> jsonb_build_array(jsonb_build_object('id',box)));
  assert public.world_get(flower)#>'{organization,favorites}'='[]'::jsonb;
  begin perform public.world_move(box,null,null); assert false,'Movió sin acceso'; exception when raise_exception then null; end;
  begin perform public.world_move(box,null,null,null,'Buenos Aires'); assert false,'Ubicó por texto sin acceso'; exception when raise_exception then null; end;
  -- El rol en la crónica, y no la autoría ni la presencia de un PJ, define a quién ocultar.
  perform set_config('role','none',true);
  update public.chronicle_participants set role='narrator' where chronicle_id=cr and player_id=pc;
  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
  assert not (public.world_catalog(cr)->'people' ? pc::text),'Incluyó al segundo narrador';
  assert public.world_get(box)->'people' @> jsonb_build_array(jsonb_build_object('id',pc,'permission','reader'));
  raise notice 'Mundo: catálogo, subtipos, permisos, notas, revelaciones, versiones, comentarios, ubicaciones y guardados OK';
end;
$test$;
rollback;
