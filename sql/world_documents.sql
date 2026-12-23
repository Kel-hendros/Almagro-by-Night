-- Mundo: un documento, un nivel de acceso por jugador. Aplicar después de
-- chronicle_entities.sql, chronicle_notes.sql, revelations.sql y check_revelation_access.sql.
-- Las notas y revelaciones conservan sus IDs, archivos y rutas anteriores.
begin;

create table if not exists public.world_documents (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references public.chronicles on delete cascade,
  author_id uuid references public.players on delete set null,
  kind text not null check (kind in ('npc','place','object','group','knowledge','note')),
  title text not null check (btrim(title) <> '' and length(title) <= 160),
  body_markdown text not null default '',
  image_url text,
  is_archived boolean not null default false,
  note_id uuid unique references public.chronicle_notes on delete cascade,
  revelation_id uuid unique references public.revelations on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind='note') = (note_id is not null)),
  check (note_id is null or note_id=id),
  check (revelation_id is null or (revelation_id=id and kind='knowledge'))
);
create index if not exists world_documents_list on public.world_documents(chronicle_id,kind,updated_at desc);

-- Claves estables del sistema. Los nombres visibles viven en world-screen.js.
alter table public.world_documents add column if not exists subtype_id text;
alter table public.world_documents drop constraint if exists world_documents_subtype_check;
alter table public.world_documents add constraint world_documents_subtype_check check (
  subtype_id is null or subtype_id='other' or case kind
    when 'npc' then subtype_id in ('vampire','ghoul','mortal','werewolf')
    when 'place' then subtype_id in ('haven','hq','elysium','business','residence','interest')
    when 'object' then subtype_id in ('weapon','vehicle','artifact','document','relic','container')
    when 'group' then subtype_id in ('clan','sect','coterie','organization')
    when 'knowledge' then subtype_id in ('rumor','secret','legend','event')
    when 'note' then subtype_id in ('hypothesis','reminder','research')
    else false
  end
);

-- «Toda la crónica»: la lee cualquier miembro, también quien entre después, sin sumarlo
-- como participante. Los permisos uno por uno siguen valiendo por encima.
alter table public.world_documents add column if not exists everyone boolean not null default false;

create table if not exists public.world_participants (
  document_id uuid not null references public.world_documents on delete cascade,
  player_id uuid not null references public.players on delete cascade,
  permission text not null check (permission in ('reader','editor')),
  primary key(document_id,player_id)
);
create index if not exists world_participants_player on public.world_participants(player_id);
create table if not exists public.world_comments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.world_documents on delete cascade,
  player_id uuid references public.players on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index if not exists world_comment_order on public.world_comments(document_id,created_at);
-- El jugador conserva la autoría. La ficha elegida al publicar identifica al PJ.
alter table public.world_comments
  add column if not exists character_sheet_id uuid references public.character_sheets(id) on delete set null,
  add column if not exists signature_name text;
alter table public.world_comments alter column created_at set default clock_timestamp();
-- Contar los caracteres que se editan, sin cobrar espacio por los IDs de las menciones.
alter table public.world_comments drop constraint if exists world_comments_body_check;
alter table public.world_comments add constraint world_comments_body_check
  check (length(regexp_replace(btrim(body),
    '\[\[doc:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\|([^\]\n]+)\]\]', '[[\2]]','gi')) between 1 and 4000);

-- Sin escrituras directas ni consultas de participantes de otra ficha.
alter table public.world_documents enable row level security;
alter table public.world_participants enable row level security;
alter table public.world_comments enable row level security;
revoke all on public.world_documents, public.world_participants, public.world_comments from public,anon,authenticated;

create or replace function public.world_member(p_chronicle uuid,p_player uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.chronicle_participants
    where chronicle_id=p_chronicle and player_id=p_player)
    or exists(select 1 from public.chronicles where id=p_chronicle and creator_id=p_player);
$$;

create or replace function public.world_access(p_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case when d.author_id=me.id then 'author'
    when d.is_archived then null
    else coalesce(p.permission,case when d.everyone then 'reader' end) end
  from public.world_documents d
  cross join (select public.ent_my_player_id() id) me
  left join public.world_participants p on p.document_id=d.id and p.player_id=me.id
  where d.id=p_id and public.world_member(d.chronicle_id,me.id);
$$;

drop policy if exists world_documents_read on public.world_documents;
create policy world_documents_read on public.world_documents for select to authenticated
  using (public.world_access(id) is not null);
grant select on public.world_documents to authenticated;

-- Puente con las pantallas y las integraciones que aún escriben las tablas originales.
-- Las actualizaciones se reflejan en la misma transacción. Nunca se heredan permisos
-- por cambiar el dueño o la crónica de un documento.
create or replace function public.world_source_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name='chronicle_notes' then
    if tg_op='UPDATE' and (new.id,new.player_id,new.chronicle_id) is distinct from
      (old.id,old.player_id,old.chronicle_id) then raise exception 'La autoría es permanente'; end if;
    insert into public.world_documents(id,note_id,chronicle_id,author_id,kind,title,body_markdown,is_archived,created_at,updated_at)
    values (new.id,new.id,new.chronicle_id,new.player_id,'note',new.title,new.body_markdown,new.is_archived,new.created_at,new.updated_at)
    on conflict (note_id) do update set title=excluded.title,body_markdown=excluded.body_markdown,
      is_archived=excluded.is_archived,updated_at=excluded.updated_at;
  elsif tg_table_name='revelations' then
    if tg_op='UPDATE' and (new.id,new.created_by_player_id,new.chronicle_id) is distinct from
      (old.id,old.created_by_player_id,old.chronicle_id) then raise exception 'La autoría es permanente'; end if;
    insert into public.world_documents(id,revelation_id,chronicle_id,author_id,kind,title,body_markdown,image_url,created_at,updated_at)
    values (new.id,new.id,new.chronicle_id,new.created_by_player_id,'knowledge',new.title,new.body_markdown,new.image_url,new.created_at,new.updated_at)
    on conflict (revelation_id) do update set title=excluded.title,body_markdown=excluded.body_markdown,
      image_url=excluded.image_url,updated_at=excluded.updated_at;
  elsif tg_op='DELETE' then
    delete from public.world_participants where document_id=old.revelation_id and player_id=old.player_id;
  else
    insert into public.world_participants(document_id,player_id,permission)
      select id,new.player_id,'reader' from public.world_documents
      where revelation_id=new.revelation_id and author_id is distinct from new.player_id
      on conflict do nothing;
  end if;
  return null;
end;
$$;

create or replace trigger world_note_source after insert or update on public.chronicle_notes
  for each row execute function public.world_source_changed();
create or replace trigger world_knowledge_source after insert or update on public.revelations
  for each row execute function public.world_source_changed();
create or replace trigger world_delivery after insert or delete on public.revelation_players
  for each row execute function public.world_source_changed();

insert into public.world_documents(id,note_id,chronicle_id,author_id,kind,title,body_markdown,is_archived,created_at,updated_at)
select id,id,chronicle_id,player_id,'note',title,body_markdown,is_archived,created_at,updated_at
  from public.chronicle_notes on conflict (note_id) do nothing;
insert into public.world_documents(id,revelation_id,chronicle_id,author_id,kind,title,body_markdown,image_url,created_at,updated_at)
select id,id,chronicle_id,created_by_player_id,'knowledge',title,body_markdown,image_url,created_at,updated_at
  from public.revelations on conflict (revelation_id) do nothing;
insert into public.world_participants(document_id,player_id,permission)
select r.revelation_id,r.player_id,'reader' from public.revelation_players r
  join public.world_documents d on d.revelation_id=r.revelation_id
  where r.player_id<>d.author_id on conflict do nothing;

-- Entrega 1: las fichas del narrador arrancan privadas. No copiar entity_narrator_meta.
-- Conservar las tablas originales. No volver a importar fichas eliminadas al reaplicar.
create table if not exists public.world_imported_entities (entity_id uuid primary key);
alter table public.world_imported_entities enable row level security;
revoke all on public.world_imported_entities from public,anon,authenticated;
with imported as (
  insert into public.world_imported_entities
    select id from public.chronicle_entities where kind in ('npc','place','object','group','knowledge')
    on conflict do nothing returning entity_id
)
insert into public.world_documents(id,chronicle_id,author_id,kind,title,body_markdown,image_url,is_archived,created_at,updated_at)
select e.id,e.chronicle_id,coalesce(e.created_by_player_id,c.creator_id),e.kind,e.name,
  concat_ws(E'\n\n',nullif(e.summary,''),(
    select string_agg(concat_ws(E'\n\n', '## ' || nullif(b.title,''),b.body_md), E'\n\n' order by b.sort_key,b.created_at)
    from public.entity_blocks b where b.entity_id=e.id and b.body_md<>'' and b.kind in ('markdown','location','name')
  )),e.image_url,e.archived_at is not null,e.created_at,e.updated_at
from public.chronicle_entities e join imported i on i.entity_id=e.id join public.chronicles c on c.id=e.chronicle_id;

-- Las rutas anteriores tampoco deben mostrar contenido archivado o ya revocado.
-- El creador debe poder leer el RETURNING antes de que se ejecute el trigger de alta.
drop policy if exists revelations_select on public.revelations;
create policy revelations_select on public.revelations for select to authenticated
  using (created_by_player_id=public.ent_my_player_id() or public.world_access(id) is not null);
drop policy if exists world_legacy_update on public.revelations;
create policy world_legacy_update on public.revelations as restrictive for update to authenticated
  using (public.world_access(id) in ('editor','author'));
drop policy if exists world_legacy_delete on public.revelations;
create policy world_legacy_delete on public.revelations as restrictive for delete to authenticated
  using (public.world_access(id)='author');
drop policy if exists world_legacy_deliveries on public.revelation_players;
create policy world_legacy_deliveries on public.revelation_players as restrictive for select to authenticated
  using (public.world_access(revelation_id) is not null);
drop policy if exists world_legacy_invite on public.revelation_players;
create policy world_legacy_invite on public.revelation_players as restrictive for insert to authenticated
  with check (public.world_access(revelation_id)='author');
drop policy if exists world_legacy_revoke on public.revelation_players;
create policy world_legacy_revoke on public.revelation_players as restrictive for delete to authenticated
  using (public.world_access(revelation_id)='author');

-- Conservar el formato de respuesta de las versiones anteriores.
do $$
begin
  if to_regprocedure('public.world_legacy_revelation(uuid)') is null then
    alter function public.check_revelation_access(uuid) rename to world_legacy_revelation;
  end if;
end;
$$;
revoke all on function public.world_legacy_revelation(uuid) from public,anon,authenticated;
create or replace function public.check_revelation_access(p_revelation_id uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select case when public.world_access(p_revelation_id) is not null
    then public.world_legacy_revelation(p_revelation_id)
    else '{"access":"denied","reason":"not_revealed"}'::jsonb end;
$$;

-- Las dos rutas antiguas de lectura también deben respetar la privacidad de las notas.
drop policy if exists chronicle_notes_select_narrator on public.chronicle_notes;
create or replace function public.list_chronicle_notes_archive(p_chronicle_id uuid)
returns table(id uuid,chronicle_id uuid,player_id uuid,player_name text,title text,body_markdown text,
  tags text[],is_archived boolean,created_at timestamptz,updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select n.id,n.chronicle_id,n.player_id,p.name,n.title,n.body_markdown,n.tags,n.is_archived,n.created_at,n.updated_at
    from public.chronicle_notes n join public.players p on p.id=n.player_id
    where n.chronicle_id=p_chronicle_id and public.world_access(n.id) is not null
    order by n.updated_at desc,n.created_at desc;
$$;
create or replace function public.check_note_access(p_note_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object(
    'access',case when n.player_id=public.ent_my_player_id() then 'owner' else 'reader' end,
    'note',to_jsonb(n),'owner_name',p.name,'chronicle_id',n.chronicle_id,'player_id',n.player_id)
  from public.chronicle_notes n join public.players p on p.id=n.player_id
  where n.id=p_note_id and public.world_access(n.id) is not null),
  '{"access":"denied","reason":"not_owner"}'::jsonb);
$$;

-- La relación se ve en ambas fichas. El origen determina quién puede quitarla.
create table if not exists public.world_links (
  source_id uuid not null references public.world_documents(id) on delete cascade,
  target_id uuid not null references public.world_documents(id) on delete cascade,
  primary key (source_id,target_id),
  check (source_id <> target_id)
);
create unique index if not exists world_links_pair on public.world_links
  (least(source_id,target_id),greatest(source_id,target_id));
create index if not exists world_links_target on public.world_links(target_id);
alter table public.world_links enable row level security;
revoke all on public.world_links from public,anon,authenticated;

create or replace function public.world_set_link(p_id uuid,p_other uuid,p_link boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  origin uuid;
begin
  perform 1 from public.world_documents where id in (p_id,p_other) order by id for share;
  if p_link is null or p_id=p_other or public.world_access(p_id) is null
      or public.world_access(p_other) is null or not exists (
        select from public.world_documents a join public.world_documents b using(chronicle_id)
        where a.id=p_id and b.id=p_other and not a.is_archived and not b.is_archived
      ) then raise exception 'Documento no disponible'; end if;
  if p_link then
    if public.world_access(p_id) not in ('author','editor') then
      raise exception 'Necesitás permiso de edición para relacionar documentos';
    end if;
    insert into public.world_links values(p_id,p_other) on conflict do nothing;
  else
    select source_id into origin from public.world_links
      where (source_id=p_id and target_id=p_other) or (source_id=p_other and target_id=p_id)
      for update;
    if origin is null then return; end if;
    if public.world_access(origin) not in ('author','editor') then
      raise exception 'Solo quienes editan el documento de origen pueden desvincularlo';
    end if;
    delete from public.world_links where source_id=origin
      and target_id=case when origin=p_id then p_other else p_id end;
  end if;
end;
$$;

-- Una sola consulta para los vínculos, la búsqueda y las menciones.
-- Los lectores también pueden mencionar documentos en los comentarios.
-- Solo devuelve títulos de documentos visibles en la misma crónica.
create or replace function public.world_link_options(p_id uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',b.id,'title',b.title,'kind',b.kind,'subtype_id',b.subtype_id,'linked',l.source_id is not null,
    'removable',l.source_id is not null and public.world_access(l.source_id) in ('author','editor')
  ) order by lower(b.title),b.id),'[]'::jsonb)
  from public.world_documents a join public.world_documents b using(chronicle_id)
  left join public.world_links l on (l.source_id=a.id and l.target_id=b.id)
    or (l.source_id=b.id and l.target_id=a.id)
  where a.id=p_id and a.id<>b.id and not b.is_archived and not a.is_archived
    and public.world_access(b.id) is not null;
$$;
revoke all on function public.world_link_options(uuid) from public,anon,authenticated;

-- Ubicación compartida y accesos personales de la hoja. El destino puede ser
-- un documento, un PJ o texto libre. La falta de fila significa "sin asignar".
create table if not exists public.world_locations (
  document_id uuid primary key references public.world_documents on delete cascade,
  chronicle_id uuid not null references public.chronicles on delete cascade,
  container_id uuid references public.world_documents on delete cascade,
  character_sheet_id uuid,
  foreign key (chronicle_id,character_sheet_id)
    references public.chronicle_characters(chronicle_id,character_sheet_id) on delete cascade
);
alter table public.world_locations add column if not exists location_text text;
alter table public.world_locations drop constraint if exists world_locations_check;
alter table public.world_locations add constraint world_locations_check check (
  num_nonnulls(container_id,character_sheet_id,location_text)=1
  and document_id is distinct from container_id
  and (location_text is null or location_text ~ '[^[:space:]]')
);
create index if not exists world_contents on public.world_locations(container_id);
create index if not exists world_carried on public.world_locations(character_sheet_id);

create table if not exists public.world_favorites (
  player_id uuid not null references public.players on delete cascade,
  chronicle_id uuid not null references public.chronicles on delete cascade,
  character_sheet_id uuid not null,
  document_id uuid not null references public.world_documents on delete cascade,
  category text not null check (length(btrim(category))>0),
  category_key text generated always as (lower(category)) stored,
  primary key(player_id,character_sheet_id,document_id,category_key),
  foreign key (chronicle_id,character_sheet_id)
    references public.chronicle_characters(chronicle_id,character_sheet_id) on delete cascade
);
create index if not exists world_favorite_doc on public.world_favorites(document_id);
alter table public.world_locations enable row level security;
alter table public.world_favorites enable row level security;
revoke all on public.world_locations,public.world_favorites from public,anon,authenticated;

create or replace function public.world_set_favorite(p_id uuid,p_sheet uuid,p_category text,p_add boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  cr uuid;
  actor uuid:=public.ent_my_player_id();
  label text:=btrim(regexp_replace(p_category,'[[:space:]]+',' ','g'));
begin
  select d.chronicle_id into cr from public.world_documents d
    join public.chronicle_characters cc on cc.chronicle_id=d.chronicle_id
    join public.character_sheets s on s.id=cc.character_sheet_id
    where d.id=p_id and not d.is_archived and s.id=p_sheet and s.user_id=auth.uid() for share of d,s,cc;
  if cr is null or public.world_access(p_id) is null then raise exception 'Personaje o documento no disponible'; end if;
  if coalesce(label,'')='' or p_add is null then raise exception 'Escribí una categoría'; end if;
  if p_add then
    insert into public.world_favorites(player_id,chronicle_id,character_sheet_id,document_id,category)
      values(actor,cr,p_sheet,p_id,label) on conflict do nothing;
  else
    delete from public.world_favorites where player_id=actor and character_sheet_id=p_sheet
      and document_id=p_id and category_key=lower(label);
  end if;
end;
$$;

-- Reemplazar la firma anterior sin dejar dos candidatas para las llamadas de PostgREST.
drop function if exists public.world_move(uuid,uuid,uuid,uuid);
create or replace function public.world_move(p_id uuid,p_container uuid,p_sheet uuid,
  p_share_with uuid default null,p_location_text text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  cr uuid;
  recipient uuid;
  hidden_path boolean;
  label text := btrim(regexp_replace(p_location_text,'[[:space:]]+',' ','g'));
begin
  select chronicle_id into cr from public.world_documents where id=p_id and kind in ('object','npc','place');
  if cr is null or public.world_access(p_id) is null then raise exception 'Documento no disponible'; end if;
  -- Serializar movimientos de la misma crónica para impedir ciclos entre dos transacciones.
  perform pg_advisory_xact_lock(hashtextextended(cr::text,0));
  perform 1 from public.world_documents where id=p_id and not is_archived for update;
  if not found or public.world_access(p_id) is null then raise exception 'Documento no disponible'; end if;
  if num_nonnulls(p_container,p_sheet,label)>1 then raise exception 'Elegí un único destino'; end if;
  if label='' then raise exception 'Escribí una ubicación'; end if;
  if p_container is not null then
    perform 1 from public.world_documents where id=p_container and chronicle_id=cr
      and kind in ('npc','object','place') and not is_archived for share;
    if not found or public.world_access(p_container) is null then raise exception 'Destino no disponible'; end if;
    -- Solo importa el tramo que cerraría el ciclo, no los destinos por encima de la ficha.
    with recursive chain(id) as (
      select p_container union
      select l.container_id from public.world_locations l join chain c on c.id=l.document_id
        where c.id<>p_id and l.container_id is not null
    )
    select exists (
      select from chain c join public.world_documents d on d.id=c.id
      where d.is_archived or public.world_access(c.id) is null
    ) into hidden_path from chain where id=p_id;
    if found then
      if hidden_path then raise exception 'No es posible asignar esa ubicación'; end if;
      raise exception 'No podés mover una ficha dentro de sí misma ni de su contenido';
    end if;
  elsif p_sheet is not null then
    select p.id into recipient from public.chronicle_characters cc
      join public.character_sheets s on s.id=cc.character_sheet_id
      join public.players p on p.user_id=s.user_id
      where cc.chronicle_id=cr and s.id=p_sheet and public.world_member(cr,p.id) for share of s,cc;
    if recipient is null then raise exception 'Personaje no disponible'; end if;
    if not exists(select from public.world_documents where id=p_id and author_id=recipient)
       and not exists(select from public.world_participants where document_id=p_id and player_id=recipient) then
      if p_share_with is distinct from recipient then
        raise exception 'Para entregar la ficha tenés que confirmar que querés compartirla. Volvé a abrirla.';
      end if;
      perform public.world_set_participant(p_id,recipient,'reader');
    end if;
  elsif label is null then
    delete from public.world_locations where document_id=p_id;
    return;
  end if;
  -- Una ficha tiene coordenadas propias o está en otro lado, no las dos cosas.
  if to_regclass('public.world_map_marks') is not null then
    delete from public.world_map_marks where document_id=p_id;
  end if;
  insert into public.world_locations(document_id,chronicle_id,container_id,character_sheet_id,location_text)
    values(p_id,cr,p_container,p_sheet,label)
    on conflict (document_id) do update set container_id=excluded.container_id,
      character_sheet_id=excluded.character_sheet_id,location_text=excluded.location_text;
end;
$$;

-- Solo se llama desde world_get, después de validar el acceso de quien consulta.
create or replace function public.world_organization(p_id uuid,cr uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with characters as (
    select s.id,coalesce(nullif(s.name,''),'Personaje') as title,p.id as player_id,cc.added_at
    from public.chronicle_characters cc join public.character_sheets s on s.id=cc.character_sheet_id
    join public.players p on p.user_id=s.user_id
    where cc.chronicle_id=cr and public.world_member(cr,p.id)
  )
  select jsonb_build_object(
    'characters',coalesce((select jsonb_agg(to_jsonb(c) order by c.added_at,c.id) from characters c),'[]'::jsonb),
    'location',(select case
      when l.location_text is not null then jsonb_build_object('kind','text','title',l.location_text)
      when d.id is not null then jsonb_build_object('id',d.id,'kind',d.kind,'title',d.title)
      when c.id is not null then jsonb_build_object('id',c.id,'kind','pc','title',c.title)
      else jsonb_build_object('hidden',true) end
      from public.world_locations l left join characters c on c.id=l.character_sheet_id
      left join public.world_documents d on d.id=l.container_id and not d.is_archived
        and public.world_access(d.id) is not null where l.document_id=p_id),
    'contents',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'kind',d.kind,'title',d.title) order by d.title)
      from public.world_locations l join public.world_documents d on d.id=l.document_id
      where l.container_id=p_id and not d.is_archived and public.world_access(d.id) is not null),'[]'::jsonb),
    'favorites',coalesce((select jsonb_agg(distinct jsonb_build_object(
      'sheet',f.character_sheet_id,'category',f.category,'selected',f.document_id=p_id))
      from public.world_favorites f join characters c on c.id=f.character_sheet_id and c.player_id=f.player_id
      join public.world_documents d on d.id=f.document_id
      where f.player_id=public.ent_my_player_id() and not d.is_archived
        and public.world_access(d.id) is not null),'[]'::jsonb)
  );
$$;
revoke all on function public.world_organization(uuid,uuid) from public,anon,authenticated;

-- Índice para la hoja activa. Solo el dueño de ese PJ recibe sus categorías.
create or replace function public.world_sheet(p_sheet uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('chronicle_id',cc.chronicle_id,'title',s.name,
    'documents',coalesce((select jsonb_agg(jsonb_build_object(
      'id',d.id,'title',d.title,'kind',d.kind,'subtype_id',d.subtype_id,'carried',l.document_id is not null,
      'categories',coalesce((select jsonb_agg(f.category order by f.category_key)
        from public.world_favorites f where f.document_id=d.id and f.character_sheet_id=s.id
          and f.player_id=public.ent_my_player_id()),'[]'::jsonb)) order by lower(d.title),d.id)
      from public.world_documents d left join public.world_locations l
        on l.document_id=d.id and l.character_sheet_id=s.id
      where d.chronicle_id=cc.chronicle_id and not d.is_archived and public.world_access(d.id) is not null
    ),'[]'::jsonb))
  from public.chronicle_characters cc join public.character_sheets s on s.id=cc.character_sheet_id
  where s.id=p_sheet and s.user_id=auth.uid() and public.world_member(cc.chronicle_id,public.ent_my_player_id());
$$;

-- Misma identidad en el catálogo y en Participantes. Solo las funciones que
-- validan el acceso pueden solicitar perfiles.
create or replace function public.world_profiles(p_chronicle_id uuid,p_players uuid[])
returns table(id uuid,name text,player_name text,avatar text)
language sql stable security definer set search_path = '' as $$
  select p.id,coalesce(nullif(ch.name,''),p.name),p.name,ch.avatar_url
  from public.players p
  left join lateral (
    select s.name,coalesce(nullif(s.data->>'avatarThumbUrl',''),nullif(s.avatar_url,''),
      nullif(s.data->>'avatar_url','')) as avatar_url
    from public.chronicle_characters cc join public.character_sheets s on s.id=cc.character_sheet_id
    where cc.chronicle_id=p_chronicle_id and s.user_id=p.user_id
    order by cc.added_at,s.id limit 1
  ) ch on true
  where p.id=any(p_players);
$$;
revoke all on function public.world_profiles(uuid,uuid[]) from public,anon,authenticated;

-- Una sola copia de cada retrato, aunque el jugador aparezca en muchas filas.
create or replace function public.world_catalog(p_chronicle_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with visible as materialized (
    select d.id,d.kind,d.subtype_id,d.title,d.body_markdown,d.is_archived,d.created_at,d.updated_at,d.author_id,d.everyone
    from public.world_documents d
    where d.chronicle_id=p_chronicle_id and d.kind<>'note' and public.world_access(d.id) is not null
  ), players as (
    -- En Mundo mostramos quién lo sabe. Los narradores y el dueño de la
    -- crónica se administran en la ficha, pero no se cuentan como jugadores.
    select cp.player_id
    from public.chronicle_participants cp join public.chronicles c on c.id=cp.chronicle_id
    where cp.chronicle_id=p_chronicle_id and cp.role<>'narrator' and cp.player_id is distinct from c.creator_id
  ), members as (
    select d.id as document_id,p.player_id from visible d join players p on p.player_id=d.author_id
    union all
    select a.document_id,a.player_id
    from visible d join public.world_participants a on a.document_id=d.id
    join players p on p.player_id=a.player_id
    where a.player_id is distinct from d.author_id
  ), audiences as (
    select document_id,jsonb_agg(player_id) as ids from members group by document_id
  )
  select jsonb_build_object(
    'documents',coalesce((select jsonb_agg((to_jsonb(d)-'author_id') || jsonb_build_object('players',coalesce(a.ids,'[]'::jsonb)))
      from visible d left join audiences a on a.document_id=d.id),'[]'::jsonb),
    'people',coalesce((select jsonb_object_agg(p.id,jsonb_build_object('name',p.name,'avatar',p.avatar))
      from public.world_profiles(p_chronicle_id,array(select distinct player_id from members)) p),'{}'::jsonb)
  );
$$;

-- La lista de candidatos contiene únicamente miembros actuales. Un acceso se
-- adjudica al jugador, aunque tenga más de una ficha en la misma crónica.
create or replace function public.world_get(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  d public.world_documents;
  access_level text := public.world_access(p_id);
  roster jsonb;
begin
  if access_level is null then return null; end if;
  select * into d from public.world_documents where id=p_id;
  select jsonb_agg(to_jsonb(p) || jsonb_build_object(
    'permission',case when p.id=d.author_id then 'author' else a.permission end)
    order by p.name,p.id) into roster
  from public.world_profiles(d.chronicle_id,array(
    select player_id from public.chronicle_participants where chronicle_id=d.chronicle_id
    union select creator_id from public.chronicles where id=d.chronicle_id
    union select d.author_id
  )) p
  left join public.world_participants a on a.document_id=p_id and a.player_id=p.id;
  return to_jsonb(d) || jsonb_build_object('permission',access_level,'me',public.ent_my_player_id(),
    'organization',case when not d.is_archived then public.world_organization(p_id,d.chronicle_id) end,
    'people',coalesce(roster,'[]'::jsonb),'link_options',public.world_link_options(p_id),
    'tags',coalesce((select tags from public.chronicle_notes where id=d.note_id),
                    (select tags from public.revelations where id=d.revelation_id),
                    (select tags from public.chronicle_entities where id=d.id),'{}'::text[]),
    -- Solo mis personajes y las firmas usadas aquí, sin repetir retratos por comentario.
    'comment_characters',coalesce((select jsonb_agg(jsonb_build_object(
      'id',s.id,'name',coalesce(nullif(s.name,''),'Personaje'),'mine',s.user_id=auth.uid(),
      'avatar',coalesce(nullif(s.data->>'avatarThumbUrl',''),nullif(s.avatar_url,''),nullif(s.data->>'avatar_url',''))
    ) order by cc.added_at,s.id)
      from public.chronicle_characters cc
      join public.character_sheets s on s.id=cc.character_sheet_id
      where cc.chronicle_id=d.chronicle_id and (s.user_id=auth.uid() or exists (
        select from public.world_comments cm join public.players p on p.id=cm.player_id
        where cm.document_id=p_id and cm.character_sheet_id=s.id and p.user_id=s.user_id
      ))),'[]'::jsonb),
    'comments',coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at desc,c.id desc)
      from public.world_comments c where c.document_id=p_id),'[]'::jsonb));
end;
$$;

create or replace function public.world_set_participant(p_id uuid,p_player_id uuid,p_permission text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  d public.world_documents;
  actor uuid := public.ent_my_player_id();
  current_permission text;
  candidate uuid;
begin
  select * into d from public.world_documents where id=p_id for update;
  if public.world_access(p_id) is null or d.is_archived then raise exception 'Documento no disponible'; end if;
  if p_player_id is null and p_permission in ('reader','editor') then
    for candidate in
      select m.player_id from (
        select player_id from public.chronicle_participants where chronicle_id=d.chronicle_id
        union select creator_id from public.chronicles where id=d.chronicle_id
      ) m where m.player_id is distinct from d.author_id
        and not exists(select 1 from public.world_participants where document_id=p_id and player_id=m.player_id)
    loop
      perform public.world_set_participant(p_id,candidate,p_permission);
    end loop;
    return;
  end if;
  if p_player_id is null or p_player_id=d.author_id or not public.world_member(d.chronicle_id,p_player_id)
    or p_permission is null or p_permission not in ('reader','editor','remove') then
    raise exception 'Participante o permiso no válido';
  end if;
  select permission into current_permission from public.world_participants
    where document_id=p_id and player_id=p_player_id;
  -- Un lector de Mundo solo puede invitar a un nuevo lector. Ni siquiera un
  -- editor puede promoverse, degradar a otro o reenviar una nota privada.
  if actor is distinct from d.author_id and
    (d.kind='note' or current_permission is not null or p_permission<>'reader') then
    raise exception 'Solo el autor puede cambiar estos permisos';
  end if;
  if p_permission='remove' then
    delete from public.revelation_players where revelation_id=d.revelation_id and player_id=p_player_id;
    delete from public.world_participants where document_id=p_id and player_id=p_player_id;
    return;
  end if;
  if d.revelation_id is not null then
    insert into public.revelation_players(revelation_id,player_id) values(d.id,p_player_id)
      on conflict do nothing;
  end if;
  insert into public.world_participants(document_id,player_id,permission)
    values(p_id,p_player_id,p_permission)
    on conflict (document_id,player_id) do update set permission=excluded.permission;
end;
$$;

-- Abre o cierra la ficha para toda la crónica. Al abrirla avisa una sola vez a quienes
-- todavía no la veían; quien entre a la crónica después la encuentra sin aviso.
create or replace function public.world_set_everyone(p_id uuid,p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  d public.world_documents;
  actor uuid := public.ent_my_player_id();
  targets uuid[];
begin
  select * into d from public.world_documents where id=p_id for update;
  if p_on is null or d.is_archived or public.world_access(p_id) is distinct from 'author' then
    raise exception 'Solo el autor puede cambiar estos permisos';
  end if;
  if d.everyone=p_on then return; end if;
  if p_on and d.kind<>'note' then
    select array_agg(m.player_id) into targets from (
      select player_id from public.chronicle_participants where chronicle_id=d.chronicle_id
      union select creator_id from public.chronicles where id=d.chronicle_id
    ) m where m.player_id is distinct from actor and m.player_id is distinct from d.author_id
      and not exists(select 1 from public.world_participants where document_id=p_id and player_id=m.player_id);
  end if;
  update public.world_documents set everyone=p_on where id=p_id;
  if targets is not null then
    insert into public.chronicle_notifications(
      chronicle_id, type, title, body, icon, metadata, actor_player_id, visibility, target_player_ids
    ) values (
      d.chronicle_id, 'revelation', left(d.title, 200),
      case when d.kind = 'knowledge' then 'Nuevo conocimiento disponible'
        else 'Te compartieron una ficha de Mundo' end,
      case d.kind when 'npc' then 'user' when 'place' then 'map-pin' when 'object' then 'package'
        when 'group' then 'users' else 'scroll' end,
      jsonb_build_object('revelationId', d.id, 'kind', d.kind),
      actor, 'targeted', targets
    );
  end if;
end;
$$;

-- Reemplazar las firmas anteriores para que PostgREST resuelva llamadas sin subtipo.
drop function if exists public.world_create(uuid,text,text,text,text[]);
drop function if exists public.world_save(uuid,timestamptz,text,text,text,text[]);
create or replace function public.world_create(p_chronicle_id uuid,p_kind text,p_title text,
  p_body text default '',p_tags text[] default '{}',p_subtype_id text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := public.ent_my_player_id();
  result uuid;
begin
  if actor is null or not public.world_member(p_chronicle_id,actor) then raise exception 'Sin acceso a la crónica'; end if;
  if p_kind='note' then
    insert into public.chronicle_notes(chronicle_id,player_id,title,body_markdown,tags)
      values(p_chronicle_id,actor,btrim(p_title),p_body,p_tags) returning id into result;
    if p_subtype_id is not null then
      update public.world_documents set subtype_id=p_subtype_id where id=result;
    end if;
  else
    if p_kind='knowledge' and not public.is_narrator_or_chronicle_owner(p_chronicle_id) then
      raise exception 'Solo el narrador puede crear Conocimientos';
    end if;
    insert into public.world_documents(chronicle_id,author_id,kind,title,body_markdown,subtype_id)
      values(p_chronicle_id,actor,p_kind,btrim(p_title),p_body,p_subtype_id) returning id into result;
  end if;
  return result;
end;
$$;

-- Omitir el argumento conserva el subtipo para clientes anteriores. NULL explícito lo quita.
create or replace function public.world_save(p_id uuid,p_expected timestamptz,p_title text,
  p_body text,p_image text,p_tags text[] default null,p_subtype_id text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  d public.world_documents;
  prefix text;
begin
  select * into d from public.world_documents where id=p_id for update;
  if coalesce(public.world_access(p_id),'') not in ('author','editor') then
    raise exception 'Ya no tenés permiso de edición';
  end if;
  if d.updated_at is distinct from p_expected then
    raise exception 'Otra persona modificó el documento. Copiá tus cambios y volvé a abrirlo antes de guardar.';
  end if;
  prefix := 'abn-private://world-documents/chronicle/' || d.chronicle_id || '/' || d.id || '/';
  if p_image is not null and p_image is distinct from d.image_url and
    (not starts_with(p_image,prefix) or not exists(select 1 from storage.objects
     where bucket_id='world-documents' and name=substr(p_image,length('abn-private://world-documents/')+1))) then
    raise exception 'La imagen no pertenece a este documento';
  end if;
  if p_subtype_id='' then p_subtype_id:=d.subtype_id; end if;
  if d.note_id is not null then
    update public.chronicle_notes set title=btrim(p_title),body_markdown=p_body,tags=coalesce(p_tags,tags)
      where id=p_id;
    update public.world_documents set image_url=p_image,subtype_id=p_subtype_id where id=p_id;
  elsif d.revelation_id is not null then
    update public.revelations set title=btrim(p_title),body_markdown=p_body,image_url=p_image,tags=coalesce(p_tags,tags)
      where id=p_id;
    update public.world_documents set subtype_id=p_subtype_id where id=p_id;
  else
    update public.world_documents set title=btrim(p_title),body_markdown=p_body,
      image_url=p_image,subtype_id=p_subtype_id,updated_at=clock_timestamp() where id=p_id;
  end if;
end;
$$;

-- Cambiar el tipo de una ficha (por ejemplo, un conocimiento que en realidad es un objeto).
-- Una ficha que vino de una revelación conserva ese origen con cualquier tipo: la regla
-- anterior la obligaba a ser un conocimiento. Ninguna de las dos líneas toca datos.
alter table public.world_documents drop constraint if exists world_documents_check2;
alter table public.world_documents drop constraint if exists world_documents_revelation_check;
alter table public.world_documents add constraint world_documents_revelation_check
  check (revelation_id is null or revelation_id=id);

create or replace function public.world_set_kind(p_id uuid,p_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare d public.world_documents;
begin
  select * into d from public.world_documents where id=p_id for update;
  if d.id is null or d.is_archived or public.world_access(p_id) is distinct from 'author' then
    raise exception 'Solo el autor puede cambiar el tipo';
  end if;
  -- Las notas son privadas y viven en otra tabla: no entran ni salen por acá.
  if d.kind='note' or p_kind is null or p_kind not in ('npc','place','object','group','knowledge') then
    raise exception 'Ese cambio de tipo no está disponible';
  end if;
  if d.kind=p_kind then return; end if;
  if p_kind='knowledge' and not public.is_narrator_or_chronicle_owner(d.chronicle_id) then
    raise exception 'Solo el narrador puede crear Conocimientos';
  end if;
  -- Solo personajes, lugares y objetos pueden estar dentro de algo o contener algo.
  if p_kind not in ('npc','place','object') and exists(
    select 1 from public.world_locations where document_id=p_id or container_id=p_id) then
    raise exception 'Primero sacá la ficha de donde está y vaciá lo que contiene';
  end if;
  -- El subtipo depende del tipo: el anterior deja de valer.
  update public.world_documents set kind=p_kind,subtype_id=null,updated_at=clock_timestamp() where id=p_id;
end;
$$;

create or replace function public.world_manage(p_id uuid,p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare d public.world_documents;
begin
  select * into d from public.world_documents where id=p_id for update;
  if public.world_access(p_id) is distinct from 'author' then raise exception 'Solo el autor puede hacerlo'; end if;
  if p_action='delete' then
    if d.note_id is not null then delete from public.chronicle_notes where id=p_id;
    elsif d.revelation_id is not null then delete from public.revelations where id=p_id;
    else delete from public.world_documents where id=p_id;
    end if;
  elsif p_action in ('archive','restore') then
    if d.note_id is not null then
      update public.chronicle_notes set is_archived=(p_action='archive') where id=p_id;
    else
      update public.world_documents set is_archived=(p_action='archive'),updated_at=clock_timestamp() where id=p_id;
    end if;
  else raise exception 'Acción no válida';
  end if;
end;
$$;

drop function if exists public.world_comment(uuid,text,uuid);
create or replace function public.world_comment(p_id uuid,p_body text,p_comment_id uuid default null,
  p_character_id uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := public.ent_my_player_id();
  cr uuid;
  sheet uuid;
  signature text;
begin
  select chronicle_id into cr from public.world_documents where id=p_id for share;
  if public.world_access(p_id) is null then raise exception 'Documento no disponible'; end if;
  if p_comment_id is null then
    select s.id,coalesce(nullif(s.name,''),'Personaje') into sheet,signature
      from public.chronicle_characters cc join public.character_sheets s on s.id=cc.character_sheet_id
      where cc.chronicle_id=cr and s.user_id=auth.uid()
        and (p_character_id is null or s.id=p_character_id)
      order by cc.added_at,s.id limit 1 for share of cc,s;
    if sheet is null and p_character_id is not null then
      raise exception 'Ese personaje no está disponible para comentar en esta crónica';
    end if;
    if sheet is null then select name into signature from public.players where id=actor; end if;
    insert into public.world_comments(document_id,player_id,body,character_sheet_id,signature_name)
      values(p_id,actor,btrim(p_body),sheet,signature);
  elsif p_body is null then
    delete from public.world_comments where id=p_comment_id and player_id=actor and document_id=p_id;
  else
    update public.world_comments set body=btrim(p_body),edited_at=clock_timestamp()
      where id=p_comment_id and player_id=actor and document_id=p_id;
  end if;
  if not found then raise exception 'Solo podés modificar tus comentarios'; end if;
end;
$$;

-- Imágenes nuevas: bucket privado, rutas por documento y lectura con enlaces firmados.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('world-documents','world-documents',false,10485760,
  array['image/png','image/jpeg','image/webp','image/gif','image/avif']) on conflict do nothing;
create or replace function public.world_image_access(p_path text)
returns text language sql stable security definer set search_path = '' as $$
  select public.world_access(d.id) from public.world_documents d
  where d.id::text=split_part(p_path,'/',3) and d.chronicle_id::text=split_part(p_path,'/',2)
    and split_part(p_path,'/',1)='chronicle';
$$;
drop policy if exists world_images_read on storage.objects;
create policy world_images_read on storage.objects for select to authenticated
  using (bucket_id='world-documents' and public.world_image_access(name) is not null);
drop policy if exists world_images_write on storage.objects;
create policy world_images_write on storage.objects for insert to authenticated
  with check (bucket_id='world-documents' and public.world_image_access(name) in ('editor','author'));
drop policy if exists world_images_delete on storage.objects;
create policy world_images_delete on storage.objects for delete to authenticated
  using (bucket_id='world-documents' and public.world_image_access(name) in ('editor','author'));

-- Chinchetas del mapa: `[[Título]]` en la nota abre una ficha de Mundo, no solo una
-- revelación anterior. Reemplaza la función de map_pins_open_link.sql (no volver a
-- aplicar ese archivo después de este). Las notas del Diario quedan fuera.
-- El narrador abre la ficha con ese título que ya puede leer. A un jugador, abrirla
-- desde una chincheta revelada cuya nota la nombra lo suma como lector; solo vale
-- para fichas de un narrador o del creador de la crónica, para que un título repetido
-- no entregue la ficha privada de otro jugador.
create or replace function public.open_map_pin_link(p_pin_id uuid, p_title text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := public.ent_my_player_id();
  v_title text := lower(btrim(coalesce(p_title, '')));
  v_scene uuid; v_chronicle uuid; v_shown boolean; v_body text; v_role text;
  d public.world_documents;
begin
  if actor is null or v_title = '' then return null; end if;
  select p.scene_id, p.shown_to_players, lower(p.body), s.chronicle_id
    into v_scene, v_shown, v_body, v_chronicle
    from public.map_pins p join public.map_scenes s on s.id = p.scene_id
    where p.id = p_pin_id;
  if v_scene is null then return null; end if;
  v_role := public.map_scene_role(v_scene);
  if v_role is null then return null; end if;

  if v_role = 'narrator' then
    select w.* into d from public.world_documents w
      where w.chronicle_id = v_chronicle and w.kind <> 'note'
        and lower(btrim(w.title)) = v_title and public.world_access(w.id) is not null
      order by w.created_at limit 1;
    return d.id;
  end if;

  if not coalesce(v_shown, false)
    or (strpos(v_body, '[[' || v_title || ']]') = 0 and strpos(v_body, '[[' || v_title || '|') = 0) then
    return null;
  end if;
  select w.* into d from public.world_documents w
    where w.chronicle_id = v_chronicle and w.kind <> 'note' and not w.is_archived
      and lower(btrim(w.title)) = v_title
      and (exists(select 1 from public.chronicle_participants cp
            where cp.chronicle_id = v_chronicle and cp.player_id = w.author_id and cp.role = 'narrator')
        or exists(select 1 from public.chronicles c where c.id = v_chronicle and c.creator_id = w.author_id))
    order by w.created_at limit 1;
  if d.id is null then return null; end if;
  if d.revelation_id is not null then
    insert into public.revelation_players(revelation_id, player_id) values (d.id, actor)
      on conflict do nothing;
  end if;
  insert into public.world_participants(document_id, player_id, permission)
    values (d.id, actor, 'reader') on conflict (document_id, player_id) do nothing;
  return d.id;
end;
$$;
revoke all on function public.open_map_pin_link(uuid, text) from public, anon;
grant execute on function public.open_map_pin_link(uuid, text) to authenticated;

-- El enlace que se elige de la lista guarda el ID: `[[doc:UUID|Título]]`. Renombrar la
-- ficha no lo rompe y dos fichas con el mismo título no se confunden.
-- El narrador abre lo que ya puede leer. A un jugador, abrirla desde una chincheta
-- revelada cuya nota nombra ese ID lo suma como lector. La ficha tiene que ser de la
-- misma crónica, no ser una nota, y tener a un narrador o al creador de la crónica
-- como autor o participante: es quien pudo elegirla al escribir la nota.
create or replace function public.open_map_pin_doc(p_pin_id uuid, p_doc_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := public.ent_my_player_id();
  v_scene uuid; v_chronicle uuid; v_shown boolean; v_body text; v_role text;
  d public.world_documents;
begin
  if actor is null or p_doc_id is null then return null; end if;
  select p.scene_id, p.shown_to_players, lower(p.body), s.chronicle_id
    into v_scene, v_shown, v_body, v_chronicle
    from public.map_pins p join public.map_scenes s on s.id = p.scene_id
    where p.id = p_pin_id;
  if v_scene is null then return null; end if;
  v_role := public.map_scene_role(v_scene);
  if v_role is null then return null; end if;

  select w.* into d from public.world_documents w
    where w.id = p_doc_id and w.chronicle_id = v_chronicle and w.kind <> 'note';
  if d.id is null then return null; end if;
  if public.world_access(d.id) is not null then return d.id; end if;
  if v_role = 'narrator' or d.is_archived or not coalesce(v_shown, false)
    or strpos(v_body, '[[doc:' || p_doc_id::text || '|') = 0 then
    return null;
  end if;
  if not exists(
    select 1 from (
      select cp.player_id from public.chronicle_participants cp
        where cp.chronicle_id = v_chronicle and cp.role = 'narrator'
      union select c.creator_id from public.chronicles c where c.id = v_chronicle
    ) n where n.player_id = d.author_id
      or exists(select 1 from public.world_participants wp
        where wp.document_id = d.id and wp.player_id = n.player_id)
  ) then return null; end if;
  if d.revelation_id is not null then
    insert into public.revelation_players(revelation_id, player_id) values (d.id, actor)
      on conflict do nothing;
  end if;
  insert into public.world_participants(document_id, player_id, permission)
    values (d.id, actor, 'reader') on conflict (document_id, player_id) do nothing;
  return d.id;
end;
$$;
revoke all on function public.open_map_pin_doc(uuid, uuid) from public, anon;
grant execute on function public.open_map_pin_doc(uuid, uuid) to authenticated;

-- Compartir una ficha avisa igual que entregar una revelación: una notificación dirigida
-- de tipo 'revelation' (chronicle_notifications.sql). La app ya la muestra en la campana,
-- en el cartel flotante y en la tarjeta que abre el documento; `revelationId` es el id de
-- la ficha. Quedan fuera las revelaciones anteriores, que ya avisan desde
-- revelation_players, las notas del Diario y quien se suma a sí mismo (una chincheta).
-- Cambiar el permiso de alguien que ya participa no vuelve a avisar.
create or replace function public.world_notify_shared()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  d public.world_documents;
  actor uuid := public.ent_my_player_id();
begin
  select * into d from public.world_documents where id = new.document_id;
  -- `world.silent` lo enciende el pase de los puntos del Mapa a fichas, más abajo.
  if d.id is null or d.revelation_id is not null or d.kind = 'note'
    or new.player_id is not distinct from actor
    or current_setting('world.silent', true) = 'on' then
    return null;
  end if;
  insert into public.chronicle_notifications(
    chronicle_id, type, title, body, icon, metadata, actor_player_id, visibility, target_player_ids
  ) values (
    d.chronicle_id, 'revelation', left(d.title, 200),
    case when d.kind = 'knowledge' then 'Nuevo conocimiento disponible'
      else 'Te compartieron una ficha de Mundo' end,
    case d.kind when 'npc' then 'user' when 'place' then 'map-pin' when 'object' then 'package'
      when 'group' then 'users' else 'scroll' end,
    jsonb_build_object('revelationId', d.id, 'kind', d.kind),
    coalesce(actor, d.author_id), 'targeted', array[new.player_id]
  );
  return null;
end;
$$;
revoke all on function public.world_notify_shared() from public, anon, authenticated;
create or replace trigger world_participant_notify after insert on public.world_participants
  for each row execute function public.world_notify_shared();

-- Mapa de la crónica: cualquier ficha puede tener coordenadas, y el Mapa dibuja las que
-- quien mira puede leer. Una ficha sin coordenadas que está dentro de otra aparece en el
-- punto de su contenedor. Más adelante esta tabla puede sumar un área (un polígono).
create table if not exists public.world_map_marks (
  document_id uuid primary key references public.world_documents on delete cascade,
  chronicle_id uuid not null references public.chronicles on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  updated_at timestamptz not null default now()
);
create index if not exists world_map_marks_chronicle on public.world_map_marks(chronicle_id);
-- Nombre del lugar donde cae el punto (dirección, barrio, ciudad, país…), tal como lo
-- devolvió el servicio de mapas al marcarlo. Se guarda de más; la ficha elige qué mostrar.
alter table public.world_map_marks add column if not exists place jsonb;
alter table public.world_map_marks enable row level security;
drop policy if exists world_map_marks_read on public.world_map_marks;
create policy world_map_marks_read on public.world_map_marks for select to authenticated
  using (public.world_access(document_id) is not null);
revoke all on public.world_map_marks from public, anon, authenticated;
grant select on public.world_map_marks to authenticated;
do $$ begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime') and not exists(
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'world_map_marks') then
    alter publication supabase_realtime add table public.world_map_marks;
  end if;
end $$;

-- Pone, mueve o quita (lat y lng nulos) el punto de una ficha. Lo hace el autor o un
-- editor. Poner coordenadas propias saca a la ficha de donde estuviera (world_locations).
create or replace function public.world_set_map_mark(p_id uuid, p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = '' as $$
declare
  d public.world_documents;
begin
  select * into d from public.world_documents where id = p_id for update;
  if d.id is null or d.is_archived or coalesce(public.world_access(p_id), '') not in ('author', 'editor') then
    raise exception 'Documento no disponible';
  end if;
  if p_lat is null and p_lng is null then
    delete from public.world_map_marks where document_id = p_id;
    return;
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Coordenadas no válidas';
  end if;
  delete from public.world_locations where document_id = p_id;
  insert into public.world_map_marks(document_id, chronicle_id, lat, lng)
    values (p_id, d.chronicle_id, p_lat, p_lng)
    on conflict (document_id) do update set lat = excluded.lat, lng = excluded.lng, updated_at = now(),
      -- El nombre guardado era el del lugar anterior.
      place = case when public.world_map_marks.lat = excluded.lat and public.world_map_marks.lng = excluded.lng
        then public.world_map_marks.place end;
end;
$$;

-- Guarda el nombre del lugar de un punto. Lleva las coordenadas para las que se averiguó:
-- si el punto ya se movió, no pisa nada.
create or replace function public.world_set_map_place(p_id uuid, p_lat double precision,
  p_lng double precision, p_place jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.world_access(p_id), '') not in ('author', 'editor') then
    raise exception 'Documento no disponible';
  end if;
  if p_place is not null and (jsonb_typeof(p_place) <> 'object' or length(p_place::text) > 8000) then
    raise exception 'Lugar no válido';
  end if;
  update public.world_map_marks set place = p_place
    where document_id = p_id and lat = p_lat and lng = p_lng;
end;
$$;

-- La Zona del Mapa de la crónica que contiene un punto, entre las que quien mira puede ver
-- (las públicas, o todas si narra). Si hay una dentro de otra, gana la de adentro.
create or replace function public.world_map_zone(p_chronicle_id uuid, p_lat double precision, p_lng double precision)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  found text;
begin
  if p_lat is null or p_lng is null or to_regclass('public.chronicle_territory_zones') is null then
    return null;
  end if;
  select z.nombre into found
  from public.chronicle_territory_zones z
  where z.chronicle_id = p_chronicle_id
    and jsonb_typeof(z.polygon) = 'array' and jsonb_array_length(z.polygon) >= 3
    and (z.visibility = 'public' or exists(
      select 1 from public.chronicle_participants cp join public.players pl on pl.id = cp.player_id
      where cp.chronicle_id = z.chronicle_id and cp.role = 'narrator' and pl.user_id = (select auth.uid())))
    -- Un punto está adentro si una semirrecta desde él cruza el borde una cantidad impar de veces.
    and (
      select count(*) filter (where (a.lat > p_lat) <> (b.lat > p_lat)
        and p_lng < (b.lng - a.lng) * (p_lat - a.lat) / (b.lat - a.lat) + a.lng) % 2 = 1
      from (select (pt->>'lat')::double precision as lat, (pt->>'lng')::double precision as lng, i
        from jsonb_array_elements(z.polygon) with ordinality as t(pt, i)) a
      join (select (pt->>'lat')::double precision as lat, (pt->>'lng')::double precision as lng, i
        from jsonb_array_elements(z.polygon) with ordinality as t(pt, i)) b
        on b.i = a.i % jsonb_array_length(z.polygon) + 1
    )
  order by (z.parent_id is not null) desc, z.updated_at desc
  limit 1;
  return found;
end;
$$;

-- Dónde está cada ficha visible: su punto propio o, subiendo por los contenedores que
-- quien mira también puede leer, el del primero que tenga uno (`inside`).
create or replace function public.world_map_rows(p_chronicle_id uuid, p_id uuid default null)
returns table(id uuid, kind text, subtype_id text, title text, lat double precision,
  lng double precision, inside uuid, can_place boolean)
language sql stable security definer set search_path = '' as $$
  with recursive visible as materialized (
    select d.id, d.kind, d.subtype_id, d.title, public.world_access(d.id) as access
    from public.world_documents d
    where d.chronicle_id = p_chronicle_id and not d.is_archived and public.world_access(d.id) is not null
  ), chain(id, at, depth) as (
    select v.id, v.id, 0 from visible v where p_id is null or v.id = p_id
    union all
    select c.id, l.container_id, c.depth + 1
    from chain c join public.world_locations l on l.document_id = c.at
    join visible up on up.id = l.container_id
    where c.depth < 20 and not exists(select 1 from public.world_map_marks m where m.document_id = c.at)
  ), placed as (
    select distinct on (c.id) c.id, c.at, c.depth, m.lat, m.lng
    from chain c join public.world_map_marks m on m.document_id = c.at
    order by c.id, c.depth
  )
  select v.id, v.kind, v.subtype_id, v.title, p.lat, p.lng,
    case when p.depth > 0 then p.at end, v.access in ('author', 'editor')
  from visible v left join placed p on p.id = v.id
  where (p_id is null and p.id is not null) or v.id = p_id;
$$;

-- El Mapa de la crónica: todas las fichas visibles que tienen dónde dibujarse.
create or replace function public.world_map(p_chronicle_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(r) order by lower(r.title), r.id), '[]'::jsonb)
  from public.world_map_rows(p_chronicle_id) r;
$$;

-- El punto de una ficha para su bloque «Ubicación». `inside_title` nombra el contenedor que
-- presta el punto; `place` es el nombre guardado de ese lugar y `zone`, la Zona donde cae.
create or replace function public.world_map_mark(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(r) || jsonb_build_object(
    'inside_title', (select c.title from public.world_documents c where c.id = r.inside),
    'place', (select m.place from public.world_map_marks m where m.document_id = coalesce(r.inside, r.id)),
    'zone', public.world_map_zone(d.chronicle_id, r.lat, r.lng))
  from public.world_documents d, public.world_map_rows(d.chronicle_id, d.id) r
  where d.id = p_id;
$$;
revoke all on function public.world_set_map_mark(uuid, double precision, double precision),
  public.world_set_map_place(uuid, double precision, double precision, jsonb),
  public.world_map_zone(uuid, double precision, double precision),
  public.world_map_rows(uuid, uuid), public.world_map(uuid), public.world_map_mark(uuid)
  from public, anon, authenticated;
grant execute on function public.world_set_map_mark(uuid, double precision, double precision),
  public.world_set_map_place(uuid, double precision, double precision, jsonb),
  public.world_map(uuid), public.world_map_mark(uuid) to authenticated;

-- Los puntos que ya había en el Mapa (chronicle_territory_pois) pasan a ser Lugares con
-- sus coordenadas. No se borra nada: cada punto queda enlazado a su ficha por
-- linked_document_id, y por eso esto corre una sola vez por punto.
-- Refugio, Sede e Interés pasan como subtipo. Amenaza y Aliado quedan anotados al final
-- del texto. Un punto público queda abierto a toda la crónica (también para quien entre
-- después); uno privado se comparte con los narradores, que ya lo veían. El pase no manda avisos.
do $$
declare
  p record;
  doc uuid;
begin
  if to_regclass('public.chronicle_territory_pois') is null then return; end if;
  perform set_config('world.silent', 'on', true);
  for p in select * from public.chronicle_territory_pois where linked_document_id is null order by created_at loop
    insert into public.world_documents(chronicle_id, author_id, kind, title, body_markdown, subtype_id, created_at, updated_at, everyone)
    values (p.chronicle_id, p.created_by_player_id, 'place', left(btrim(p.title), 160),
      btrim(p.description || case p.kind
        when 'threat' then E'\n\n_Tipo anterior en el mapa: Amenaza._'
        when 'ally' then E'\n\n_Tipo anterior en el mapa: Aliado._' else '' end),
      case when p.kind in ('haven', 'hq', 'interest') then p.kind end, p.created_at, p.updated_at,
      p.visibility = 'public')
    returning id into doc;
    if p.lat is not null and p.lng is not null then
      insert into public.world_map_marks(document_id, chronicle_id, lat, lng)
        values (doc, p.chronicle_id, p.lat, p.lng);
    end if;
    insert into public.world_participants(document_id, player_id, permission)
      select doc, m.player_id, 'reader' from (
        select cp.player_id, cp.role from public.chronicle_participants cp where cp.chronicle_id = p.chronicle_id
        union select c.creator_id, 'narrator' from public.chronicles c where c.id = p.chronicle_id
      ) m
      where m.player_id is distinct from p.created_by_player_id
        and p.visibility is distinct from 'public' and m.role = 'narrator'
      on conflict do nothing;
    update public.chronicle_territory_pois
      set linked_document_type = 'world', linked_document_id = doc where id = p.id;
  end loop;
  perform set_config('world.silent', 'off', true);
end $$;

revoke all on function public.world_member(uuid,uuid), public.world_source_changed() from public,anon,authenticated;
do $$
declare f regprocedure;
begin
  foreach f in array array[
    'public.world_access(uuid)'::regprocedure,'public.world_image_access(text)'::regprocedure,
    'public.world_catalog(uuid)'::regprocedure,'public.world_get(uuid)'::regprocedure,
    'public.world_create(uuid,text,text,text,text[],text)'::regprocedure,
    'public.world_save(uuid,timestamptz,text,text,text,text[],text)'::regprocedure,
    'public.world_manage(uuid,text)'::regprocedure,'public.world_set_participant(uuid,uuid,text)'::regprocedure,
    'public.world_set_everyone(uuid,boolean)'::regprocedure,
    'public.world_set_kind(uuid,text)'::regprocedure,
    'public.world_set_link(uuid,uuid,boolean)'::regprocedure,
    'public.world_set_favorite(uuid,uuid,text,boolean)'::regprocedure,
    'public.world_move(uuid,uuid,uuid,uuid,text)'::regprocedure,'public.world_sheet(uuid)'::regprocedure,
    'public.world_comment(uuid,text,uuid,uuid)'::regprocedure,'public.check_revelation_access(uuid)'::regprocedure,
    'public.list_chronicle_notes_archive(uuid)'::regprocedure,'public.check_note_access(uuid)'::regprocedure
  ] loop
    execute format('revoke all on function %s from public,anon',f);
    execute format('grant execute on function %s to authenticated',f);
  end loop;
end;
$$;
notify pgrst,'reload schema';
commit;
