-- =============================================================================
-- Entidades de la crónica (ABN-38), v2
-- Solo agrega: tablas, funciones, políticas y triggers nuevos.
-- ent_open_pin_link (entrega 8) necesita además sql/map_pins_view_distance.sql (ABN-29);
-- el resto se aplica solo.
-- Reglas: (1) ninguna política consulta su propia tabla: usa sus columnas y
-- helpers SECURITY DEFINER; (2) ningún trigger rechaza ni deshace un cambio a
-- NULL de una FK "on delete set null"; (3) nada del narrador va en una fila que
-- ven los jugadores.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Utilidades
-- -----------------------------------------------------------------------------

-- Minúsculas y sin acentos (no hay unaccent instalada). Inmutable: sirve para
-- columnas generadas e índices.
create or replace function public.ent_fold(p text)
returns text language sql immutable parallel safe set search_path = public as $$
  select translate(lower(coalesce(p, '')),
                   'áàâäãéèêëíìîïóòôöõúùûüñç',
                   'aaaaaeeeeiiiiooooouuuunc');
$$;

-- -----------------------------------------------------------------------------
-- 1. Catálogos
-- -----------------------------------------------------------------------------

create table if not exists public.entity_kinds (
  key text primary key,
  realm text not null check (realm in ('world', 'meta')),
  label text not null,
  label_plural text not null,
  players_can_create boolean not null default true,
  allows_location boolean not null default false,
  auto_location boolean not null default false,
  sort smallint not null default 0,
  constraint entity_kinds_auto_location check (not auto_location or allows_location)
);

insert into public.entity_kinds
  (key, realm, label, label_plural, players_can_create, allows_location, auto_location, sort) values
  ('pc',           'world', 'Personaje',      'Personajes',      false, false, false, 5),
  ('npc',          'world', 'PNJ',            'PNJs',            true,  false, false, 10),
  ('place',        'world', 'Lugar',          'Lugares',         true,  true,  true,  20),
  ('object',       'world', 'Objeto',         'Objetos',         true,  false, false, 30),
  ('group',        'world', 'Grupo',          'Grupos',          true,  true,  false, 35),
  ('knowledge',    'world', 'Conocimiento',   'Conocimientos',   true,  false, false, 40),
  ('recap',        'meta',  'Recuento',       'Recuentos',       false, false, false, 60),
  ('session_note', 'meta',  'Nota de sesión', 'Notas de sesión', false, false, false, 70),
  ('note',         'meta',  'Nota',           'Notas',           true,  false, false, 80)
on conflict (key) do nothing;

create table if not exists public.entity_relation_types (
  key text primary key,
  label text not null,
  inverse_label text not null,
  source_kinds text[] not null,
  target_kinds text[] not null,
  is_hierarchy boolean not null default false,     -- sin ciclos
  single_per_source boolean not null default false,
  is_symmetric boolean not null default false,
  players_can_create boolean not null default true,
  sort smallint not null default 0
);

insert into public.entity_relation_types
  (key, label, inverse_label, source_kinds, target_kinds, is_hierarchy, single_per_source, is_symmetric, players_can_create, sort) values
  ('inside',     'dentro de',         'contiene',          '{place,object}',           '{place,object,pc,npc}', true,  true,  false, false, 10),
  ('owns',       'dueño de',          'pertenece a',       '{pc,npc,group}',           '{object,place}',        false, false, false, true,  20),
  ('childe_of',  'chiquillo de',      'sire de',           '{npc,pc}',                 '{npc,pc}',              false, true,  false, false, 30),
  ('ghoul_of',   'ghoul de',          'domitor de',        '{npc,pc}',                 '{npc,pc}',              false, false, false, true,  40),
  ('blood_bond', 'tiene Vínculo con', 'tiene vinculado a', '{npc,pc}',                 '{npc,pc}',              false, false, false, true,  45),
  ('rules',      'regente de',        'dominio de',        '{npc,pc,group}',           '{place,group}',         false, false, false, false, 50),
  ('frequents',  'frecuenta',         'frecuentado por',   '{npc,pc}',                 '{place}',               false, false, false, true,  60),
  ('member_of',  'miembro de',        'miembros',          '{npc,pc,group,place}',     '{group}',               true,  false, false, true,  70),
  ('contact_of', 'contacto de',       'contactos',         '{npc}',                    '{pc}',                  false, false, false, true,  80),
  ('ally_of',    'aliado de',         'aliado de',         '{npc,pc,group}',           '{npc,pc,group}',        false, false, true,  true,  90),
  ('enemy_of',   'enemigo de',        'enemigo de',        '{npc,pc,group}',           '{npc,pc,group}',        false, false, true,  true,  95)
on conflict (key) do nothing;

-- -----------------------------------------------------------------------------
-- 2. Entidades
-- -----------------------------------------------------------------------------

create table if not exists public.chronicle_entities (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,
  kind text not null references public.entity_kinds(key),
  -- Cómo la conoce quien sabe que existe. El nombre verdadero va en un bloque 'name'.
  name text not null check (char_length(btrim(name)) between 1 and 160),
  -- summary, image_url, tags y props los ve todo el que conoce la entidad: nada secreto acá.
  summary text not null default '' check (char_length(summary) <= 280),
  image_url text,
  tags text[] not null default '{}',
  props jsonb not null default '{}'::jsonb check (jsonb_typeof(props) = 'object'),
  is_public boolean not null default false,
  -- false = "no se puede pasar": solo el narrador la revela. Lo cambia solo el narrador.
  transferable boolean not null default true,
  -- Solo 'pc': la ficha que espeja.
  character_sheet_id uuid references public.character_sheets(id) on delete set null,
  -- Quién la tecleó (registro; no da permisos).
  created_by_player_id uuid references public.players(id) on delete set null,
  -- La firma: el personaje dueño. Obligatoria si la crea un jugador (la pone el trigger).
  author_character_id uuid references public.character_sheets(id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chronicle_entities_sheet_pc check (character_sheet_id is null or kind = 'pc'),
  constraint chronicle_entities_pc_unique unique (chronicle_id, character_sheet_id)
);

create index if not exists chronicle_entities_chronicle_kind_idx
  on public.chronicle_entities (chronicle_id, kind, public.ent_fold(name));
create index if not exists chronicle_entities_creator_idx on public.chronicle_entities (created_by_player_id);
create index if not exists chronicle_entities_author_idx
  on public.chronicle_entities (author_character_id) where author_character_id is not null;
create index if not exists chronicle_entities_sheet_idx
  on public.chronicle_entities (character_sheet_id) where character_sheet_id is not null;
create index if not exists chronicle_entities_tags_idx on public.chronicle_entities using gin (tags);

-- -----------------------------------------------------------------------------
-- 3. Bloques
-- -----------------------------------------------------------------------------

create table if not exists public.entity_blocks (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.chronicle_entities(id) on delete cascade,
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,  -- lo pone el trigger
  sort_key double precision not null default 0,
  kind text not null default 'markdown'
    check (kind in ('markdown', 'name', 'location', 'stats', 'score')),
  title text check (title is null or char_length(title) <= 160),
  body_md text not null default '' check (char_length(body_md) <= 200000),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  -- Solo 'location': GeoJSON en lng/lat del mapa de la ciudad.
  geo jsonb check (geo is null or (kind = 'location' and geo->>'type' in ('Point', 'Polygon', 'MultiPolygon'))),
  -- Sin check "score exige score_id": la FK es set null y el check rompería el borrado de una partitura.
  score_id uuid references public.chronicle_scores(id) on delete set null,
  template_id uuid references public.templates(id) on delete set null,
  visibility text not null default 'restricted' check (visibility in ('inherit', 'restricted')),
  transferable boolean not null default true,
  author_player_id uuid references public.players(id) on delete set null,
  author_character_id uuid references public.character_sheets(id) on delete set null,
  search_tsv tsvector generated always as (
    to_tsvector('spanish'::regconfig, public.ent_fold(coalesce(title, '') || ' ' || body_md))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists entity_blocks_entity_sort_idx on public.entity_blocks (entity_id, sort_key);
create index if not exists entity_blocks_chronicle_idx on public.entity_blocks (chronicle_id);
create index if not exists entity_blocks_search_idx on public.entity_blocks using gin (search_tsv);
create index if not exists entity_blocks_score_idx on public.entity_blocks (score_id) where score_id is not null;
create index if not exists entity_blocks_template_idx on public.entity_blocks (template_id) where template_id is not null;
create index if not exists entity_blocks_author_char_idx
  on public.entity_blocks (author_character_id) where author_character_id is not null;
create index if not exists entity_blocks_author_player_idx on public.entity_blocks (author_player_id);
create index if not exists entity_blocks_location_idx
  on public.entity_blocks (chronicle_id) where kind = 'location';
-- Una sola ubicación por entidad.
create unique index if not exists entity_blocks_one_location_idx
  on public.entity_blocks (entity_id) where kind = 'location';

-- -----------------------------------------------------------------------------
-- 4. Relaciones
-- -----------------------------------------------------------------------------

create table if not exists public.entity_relations (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,  -- lo pone el trigger
  source_id uuid not null references public.chronicle_entities(id) on delete cascade,
  target_id uuid not null references public.chronicle_entities(id) on delete cascade,
  type text not null references public.entity_relation_types(key),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  note text not null default '' check (char_length(note) <= 500),
  visibility text not null default 'restricted' check (visibility in ('inherit', 'restricted')),
  transferable boolean not null default true,
  created_by_player_id uuid references public.players(id) on delete set null,
  author_character_id uuid references public.character_sheets(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entity_relations_not_self check (source_id <> target_id),
  constraint entity_relations_unique unique (source_id, target_id, type)
);

create index if not exists entity_relations_source_idx on public.entity_relations (source_id, type);
create index if not exists entity_relations_target_idx on public.entity_relations (target_id, type);
create index if not exists entity_relations_author_idx
  on public.entity_relations (author_character_id) where author_character_id is not null;
-- Respaldo de "una por origen" ante inserts simultáneos (M9).
create unique index if not exists entity_relations_single_idx
  on public.entity_relations (source_id, type) where type in ('inside', 'childe_of');

-- -----------------------------------------------------------------------------
-- 5. Revelados (por personaje). Se escriben y borran solo por RPC.
-- -----------------------------------------------------------------------------

create table if not exists public.entity_reveals (
  entity_id uuid not null references public.chronicle_entities(id) on delete cascade,
  character_id uuid not null references public.character_sheets(id) on delete cascade,
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,
  via text not null check (via in ('narrator', 'share', 'pin', 'knowledge', 'mention', 'visibility', 'take')),
  via_ref uuid,
  revealed_by_player_id uuid references public.players(id) on delete set null,
  revealed_by_character_id uuid references public.character_sheets(id) on delete set null,
  revealed_at timestamptz not null default now(),
  primary key (entity_id, character_id)
);
create index if not exists entity_reveals_character_idx on public.entity_reveals (character_id, revealed_at desc);
create index if not exists entity_reveals_chronicle_idx on public.entity_reveals (chronicle_id);
create index if not exists entity_reveals_by_char_idx
  on public.entity_reveals (revealed_by_character_id) where revealed_by_character_id is not null;

create table if not exists public.block_reveals (
  block_id uuid not null references public.entity_blocks(id) on delete cascade,
  character_id uuid not null references public.character_sheets(id) on delete cascade,
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,
  via text not null check (via in ('narrator', 'share', 'pin', 'knowledge', 'mention', 'visibility', 'take')),
  via_ref uuid,
  revealed_by_player_id uuid references public.players(id) on delete set null,
  revealed_by_character_id uuid references public.character_sheets(id) on delete set null,
  revealed_at timestamptz not null default now(),
  primary key (block_id, character_id)
);
create index if not exists block_reveals_character_idx on public.block_reveals (character_id, revealed_at desc);
create index if not exists block_reveals_chronicle_idx on public.block_reveals (chronicle_id);
create index if not exists block_reveals_by_char_idx
  on public.block_reveals (revealed_by_character_id) where revealed_by_character_id is not null;

create table if not exists public.relation_reveals (
  relation_id uuid not null references public.entity_relations(id) on delete cascade,
  character_id uuid not null references public.character_sheets(id) on delete cascade,
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,
  via text not null check (via in ('narrator', 'share', 'pin', 'knowledge', 'mention', 'visibility', 'take')),
  via_ref uuid,
  revealed_by_player_id uuid references public.players(id) on delete set null,
  revealed_by_character_id uuid references public.character_sheets(id) on delete set null,
  revealed_at timestamptz not null default now(),
  primary key (relation_id, character_id)
);
create index if not exists relation_reveals_character_idx on public.relation_reveals (character_id);
create index if not exists relation_reveals_chronicle_idx on public.relation_reveals (chronicle_id);
create index if not exists relation_reveals_by_char_idx
  on public.relation_reveals (revealed_by_character_id) where revealed_by_character_id is not null;

-- -----------------------------------------------------------------------------
-- 6. Enlaces (los escribe solo la base)
-- -----------------------------------------------------------------------------

create table if not exists public.entity_links (
  id bigint generated always as identity primary key,
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,
  source_block_id uuid not null references public.entity_blocks(id) on delete cascade,
  source_entity_id uuid not null references public.chronicle_entities(id) on delete cascade,
  target_entity_id uuid not null references public.chronicle_entities(id) on delete cascade,
  target_block_id uuid references public.entity_blocks(id) on delete set null,
  link_kind text not null check (link_kind in ('mention', 'about')),
  origin text not null default 'text' check (origin in ('text', 'manual')),
  label text,
  snippet text not null default '',
  created_at timestamptz not null default now(),
  constraint entity_links_not_self check (source_entity_id <> target_entity_id)
);

create unique index if not exists entity_links_unique_idx on public.entity_links
  (source_block_id, target_entity_id, coalesce(target_block_id, '00000000-0000-0000-0000-000000000000'::uuid), link_kind);
create index if not exists entity_links_target_idx on public.entity_links (target_entity_id, link_kind);
create index if not exists entity_links_target_block_idx on public.entity_links (target_block_id) where target_block_id is not null;
create index if not exists entity_links_source_entity_idx on public.entity_links (source_entity_id);

-- -----------------------------------------------------------------------------
-- 7. Escenas de un lugar
-- -----------------------------------------------------------------------------

create table if not exists public.entity_scenes (
  entity_id uuid not null references public.chronicle_entities(id) on delete cascade,
  scene_id uuid not null references public.map_scenes(id) on delete cascade,
  primary key (entity_id, scene_id)
);
create index if not exists entity_scenes_scene_idx on public.entity_scenes (scene_id);

-- -----------------------------------------------------------------------------
-- 8. Lo que es solo del narrador (B4)
-- -----------------------------------------------------------------------------

create table if not exists public.entity_narrator_meta (
  entity_id uuid primary key references public.chronicle_entities(id) on delete cascade,
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,  -- lo pone el trigger
  truth text check (truth is null or truth in ('rumor', 'secret', 'fact')),
  private_tags text[] not null default '{}',
  notes_md text not null default '' check (char_length(notes_md) <= 50000),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 9. Helpers (SECURITY DEFINER, search_path fijo)
-- -----------------------------------------------------------------------------

create or replace function public.ent_my_player_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.players where user_id = auth.uid() limit 1;
$$;

create or replace function public.ent_my_narrated_chronicle_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select cp.chronicle_id
    from public.chronicle_participants cp
    join public.players p on p.id = cp.player_id
   where p.user_id = auth.uid() and cp.role = 'narrator'
  union
  select c.id
    from public.chronicles c
    join public.players p on p.id = c.creator_id
   where p.user_id = auth.uid();
$$;

-- Lo revelado a mis personajes (para las políticas: viven en otras tablas).
create or replace function public.ent_my_revealed_entity_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select r.entity_id from public.entity_reveals r
   where r.character_id in (select public.get_my_character_sheet_ids());
$$;
create or replace function public.ent_my_revealed_block_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select r.block_id from public.block_reveals r
   where r.character_id in (select public.get_my_character_sheet_ids());
$$;
create or replace function public.ent_my_revealed_relation_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select r.relation_id from public.relation_reveals r
   where r.character_id in (select public.get_my_character_sheet_ids());
$$;

-- Conjuntos visibles, para RPC y para entity_links / entity_scenes.
-- MANTENER IGUALES a las políticas *_select del punto 11.
create or replace function public.ent_visible_entity_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select e.id from public.chronicle_entities e
   where e.chronicle_id in (select public.ent_my_narrated_chronicle_ids())
  union
  select e.id from public.chronicle_entities e
   where e.chronicle_id in (select public.get_my_chronicle_ids())
     and e.archived_at is null
     and (e.is_public
          or e.author_character_id in (select public.get_my_character_sheet_ids())
          or e.character_sheet_id in (select public.get_my_character_sheet_ids())
          or e.id in (select public.ent_my_revealed_entity_ids()));
$$;

create or replace function public.ent_visible_block_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select b.id from public.entity_blocks b
   where b.entity_id in (select public.ent_visible_entity_ids())
     and (b.visibility = 'inherit'
          or b.chronicle_id in (select public.ent_my_narrated_chronicle_ids())
          or b.author_character_id in (select public.get_my_character_sheet_ids())
          or b.id in (select public.ent_my_revealed_block_ids()));
$$;

create or replace function public.ent_visible_relation_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select r.id from public.entity_relations r
   where r.source_id in (select public.ent_visible_entity_ids())
     and r.target_id in (select public.ent_visible_entity_ids())
     and (r.visibility = 'inherit'
          or r.chronicle_id in (select public.ent_my_narrated_chronicle_ids())
          or r.author_character_id in (select public.get_my_character_sheet_ids())
          or r.id in (select public.ent_my_revealed_relation_ids()));
$$;

-- ¿Un personaje concreto sabe esto? Internos (C1): solo los usan RPC y triggers.
create or replace function public.ent_character_knows_entity(p_character_id uuid, p_entity_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chronicle_entities e
     where e.id = p_entity_id
       and e.archived_at is null
       and (e.is_public
            or e.character_sheet_id = p_character_id
            or e.author_character_id = p_character_id
            or exists (select 1 from public.entity_reveals r
                        where r.entity_id = e.id and r.character_id = p_character_id)));
$$;

create or replace function public.ent_character_knows_block(p_character_id uuid, p_block_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.entity_blocks b
     where b.id = p_block_id
       and public.ent_character_knows_entity(p_character_id, b.entity_id)
       and (b.visibility = 'inherit'
            or b.author_character_id = p_character_id
            or exists (select 1 from public.block_reveals r
                        where r.block_id = b.id and r.character_id = p_character_id)));
$$;

create or replace function public.ent_character_knows_relation(p_character_id uuid, p_relation_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.entity_relations rel
     where rel.id = p_relation_id
       and public.ent_character_knows_entity(p_character_id, rel.source_id)
       and public.ent_character_knows_entity(p_character_id, rel.target_id)
       and (rel.visibility = 'inherit'
            or rel.author_character_id = p_character_id
            or exists (select 1 from public.relation_reveals r
                        where r.relation_id = rel.id and r.character_id = p_character_id)));
$$;

-- ¿Algún personaje de otro usuario la conoce? Interna, sin guarda.
create or replace function public.ent_entity_known_by_other_users(p_entity_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chronicle_entities e
     where e.id = p_entity_id
       and (e.is_public
            or exists (select 1 from public.entity_reveals r
                         join public.character_sheets cs on cs.id = r.character_id
                        where r.entity_id = e.id and cs.user_id <> auth.uid())));
$$;

-- Versiones para las políticas de DELETE del jugador. Solo responden al autor (M12):
-- a cualquier otro le devuelven false, que no le sirve de nada porque la política
-- además exige que sea el autor.
create or replace function public.ent_entity_known_by_others(p_entity_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chronicle_entities e
     where e.id = p_entity_id
       and e.author_character_id in (select public.get_my_character_sheet_ids())
       and public.ent_entity_known_by_other_users(e.id));
$$;

create or replace function public.ent_block_known_by_others(p_block_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.entity_blocks b
     where b.id = p_block_id
       and b.author_character_id in (select public.get_my_character_sheet_ids())
       and ((b.visibility = 'inherit' and public.ent_entity_known_by_other_users(b.entity_id))
            or exists (select 1 from public.block_reveals r
                         join public.character_sheets cs on cs.id = r.character_id
                        where r.block_id = b.id and cs.user_id <> auth.uid())));
$$;

create or replace function public.ent_relation_known_by_others(p_relation_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.entity_relations rel
     where rel.id = p_relation_id
       and rel.author_character_id in (select public.get_my_character_sheet_ids())
       and ((rel.visibility = 'inherit'
             and public.ent_entity_known_by_other_users(rel.source_id)
             and public.ent_entity_known_by_other_users(rel.target_id))
            or exists (select 1 from public.relation_reveals r
                         join public.character_sheets cs on cs.id = r.character_id
                        where r.relation_id = rel.id and cs.user_id <> auth.uid())));
$$;

-- ¿Puedo editar la entidad y agregarle bloques? Narrador, o su personaje autor.
create or replace function public.ent_can_edit_entity(p_entity_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chronicle_entities e
     where e.id = p_entity_id
       and (e.chronicle_id in (select public.ent_my_narrated_chronicle_ids())
            or (e.archived_at is null
                and e.chronicle_id in (select public.get_my_chronicle_ids())
                and e.author_character_id in (select public.get_my_character_sheet_ids()))));
$$;

-- La firma de lo que se escribe (C7). Interna: la usan los triggers.
-- Jugador: un personaje suyo de esta crónica; si no la da y tiene uno solo, ese.
-- Narrador: puede firmar a nombre de un personaje que es o fue de esta crónica (o no firmar).
create or replace function public.ent_resolve_author_character(p_chronicle_id uuid, p_given uuid, p_narrator boolean)
returns uuid language plpgsql stable security definer set search_path = public as $$
declare
  v_ids uuid[];
begin
  if p_given is not null then
    if p_narrator then
      if not exists (select 1 from public.chronicle_characters cc
                      where cc.chronicle_id = p_chronicle_id and cc.character_sheet_id = p_given)
         and not exists (select 1 from public.chronicle_entities e
                          where e.chronicle_id = p_chronicle_id and e.character_sheet_id = p_given) then
        raise exception 'Ese personaje no es de esta crónica';
      end if;
    else
      if not exists (select 1 from public.chronicle_characters cc
                      where cc.chronicle_id = p_chronicle_id and cc.character_sheet_id = p_given)
         or p_given not in (select public.get_my_character_sheet_ids()) then
        raise exception 'Solo podés firmar con un personaje tuyo de esta crónica';
      end if;
    end if;
    return p_given;
  end if;
  if p_narrator then
    return null;
  end if;
  select array_agg(cc.character_sheet_id) into v_ids
    from public.chronicle_characters cc
   where cc.chronicle_id = p_chronicle_id
     and cc.character_sheet_id in (select public.get_my_character_sheet_ids());
  if v_ids is null then
    raise exception 'Necesitás un personaje en esta crónica para escribir acá';
  end if;
  if cardinality(v_ids) > 1 then
    raise exception 'Elegí con qué personaje escribís';
  end if;
  return v_ids[1];
end;
$$;

-- -----------------------------------------------------------------------------
-- 10. Triggers
-- -----------------------------------------------------------------------------

-- 10.1 Entidad
create or replace function public.ent_entities_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_narr boolean := public.is_narrator_or_chronicle_owner(new.chronicle_id);
  v_user boolean := auth.uid() is not null;
begin
  if tg_op = 'INSERT' then
    if new.kind = 'pc' then
      -- C2: la entidad de un personaje es de su dueño y firma con la propia ficha.
      if new.character_sheet_id is null then
        raise exception 'Un personaje necesita su ficha';
      end if;
      select p.id into new.created_by_player_id
        from public.character_sheets cs join public.players p on p.user_id = cs.user_id
       where cs.id = new.character_sheet_id limit 1;
      new.author_character_id := new.character_sheet_id;
      new.is_public := true;
    elsif v_user then
      new.created_by_player_id := public.ent_my_player_id();
      new.author_character_id := public.ent_resolve_author_character(new.chronicle_id, new.author_character_id, v_narr);
      if not v_narr then
        new.archived_at := null;
        new.transferable := true;
      end if;
    end if;
  else
    if new.chronicle_id <> old.chronicle_id or new.kind <> old.kind then
      raise exception 'No se puede cambiar la crónica ni el tipo de una entidad';
    end if;
    -- B2: el paso a NULL (lo hace la FK al borrar ficha o jugador) siempre se permite.
    if new.created_by_player_id is not null and new.created_by_player_id is distinct from old.created_by_player_id then
      raise exception 'No se puede cambiar quién creó una entidad';
    end if;
    if new.character_sheet_id is not null and new.character_sheet_id is distinct from old.character_sheet_id then
      raise exception 'No se puede cambiar la ficha de un personaje';
    end if;
    -- C3
    if v_user and not v_narr then
      if new.archived_at is distinct from old.archived_at then
        raise exception 'Archivar es del narrador';
      end if;
      if new.transferable is distinct from old.transferable then
        raise exception 'Solo el narrador marca "no se puede pasar"';
      end if;
    end if;
    if new.author_character_id is not null and new.author_character_id is distinct from old.author_character_id then
      if v_user and not v_narr then
        raise exception 'No se puede cambiar la firma';
      end if;
      perform public.ent_resolve_author_character(new.chronicle_id, new.author_character_id, true);
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.ent_entities_after_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    -- Decisión 9: el lugar nace con su ubicación, oculta.
    if exists (select 1 from public.entity_kinds k where k.key = new.kind and k.auto_location) then
      insert into public.entity_blocks
        (entity_id, chronicle_id, sort_key, kind, title, visibility, author_player_id, author_character_id)
      values (new.id, new.chronicle_id, -1000, 'location', 'Ubicación', 'restricted',
              new.created_by_player_id, new.author_character_id);
    end if;
  elsif old.is_public and not new.is_public then
    -- Deja de ser pública: quienes la conocían la siguen conociendo.
    insert into public.entity_reveals (entity_id, character_id, chronicle_id, via, revealed_by_player_id)
    select new.id, cc.character_sheet_id, new.chronicle_id, 'visibility', public.ent_my_player_id()
      from public.chronicle_characters cc
     where cc.chronicle_id = new.chronicle_id
    on conflict do nothing;
  end if;
  return null;
end;
$$;

drop trigger if exists ent_entities_before_write on public.chronicle_entities;
create trigger ent_entities_before_write before insert or update on public.chronicle_entities
  for each row execute function public.ent_entities_before_write();
drop trigger if exists ent_entities_after_write on public.chronicle_entities;
create trigger ent_entities_after_write after insert or update on public.chronicle_entities
  for each row execute function public.ent_entities_after_write();

-- 10.2 Bloque
create or replace function public.ent_blocks_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_entity_kind text;
  v_narr boolean;
  v_user boolean := auth.uid() is not null;
begin
  if tg_op = 'UPDATE' then
    if new.entity_id <> old.entity_id then raise exception 'Un bloque no cambia de entidad'; end if;
    if new.kind <> old.kind then raise exception 'Un bloque no cambia de tipo'; end if;
  end if;

  select e.chronicle_id, e.kind into new.chronicle_id, v_entity_kind
    from public.chronicle_entities e where e.id = new.entity_id;
  v_narr := public.is_narrator_or_chronicle_owner(new.chronicle_id);

  if tg_op = 'INSERT' then
    if new.kind = 'location'
       and not exists (select 1 from public.entity_kinds k where k.key = v_entity_kind and k.allows_location) then
      raise exception 'Este tipo de entidad no tiene ubicación';
    end if;
    if new.kind = 'score' and new.score_id is null then
      raise exception 'Falta la partitura';
    end if;
    if v_user then
      if v_narr then
        -- El narrador puede atribuir (dividir el bloque de un jugador, cargar algo a su nombre).
        new.author_player_id := coalesce(new.author_player_id, public.ent_my_player_id());
        if new.author_character_id is not null then
          perform public.ent_resolve_author_character(new.chronicle_id, new.author_character_id, true);
        end if;
      else
        new.author_player_id := public.ent_my_player_id();
        new.author_character_id := public.ent_resolve_author_character(new.chronicle_id, new.author_character_id, false);
        new.transferable := true;
      end if;
    end if;
  else
    if new.author_player_id is not null and new.author_player_id is distinct from old.author_player_id
       and v_user and not v_narr then
      raise exception 'No se puede cambiar el autor';
    end if;
    if v_user and not v_narr and new.transferable is distinct from old.transferable then
      raise exception 'Solo el narrador marca "no se puede pasar"';
    end if;
    if new.author_character_id is not null and new.author_character_id is distinct from old.author_character_id then
      if v_user and not v_narr then raise exception 'No se puede cambiar la firma'; end if;
      perform public.ent_resolve_author_character(new.chronicle_id, new.author_character_id, true);
    end if;
  end if;

  -- C4: partituras y plantillas las enlaza el narrador, y solo de esta crónica.
  if new.score_id is not null and (tg_op = 'INSERT' or new.score_id is distinct from old.score_id) then
    if v_user and not v_narr then raise exception 'Solo el narrador enlaza partituras'; end if;
    if not exists (select 1 from public.chronicle_scores s
                    where s.id = new.score_id and s.chronicle_id = new.chronicle_id) then
      raise exception 'Esa partitura no es de esta crónica';
    end if;
  end if;
  if new.template_id is not null and (tg_op = 'INSERT' or new.template_id is distinct from old.template_id) then
    if v_user and not v_narr then raise exception 'Solo el narrador enlaza plantillas'; end if;
    if v_user and not exists (select 1 from public.templates t
                               where t.id = new.template_id and (t.is_system or t.user_id = auth.uid())) then
      raise exception 'Esa plantilla no está a tu alcance';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

-- De 'inherit' a 'restricted': los que conocían la entidad conservan el bloque.
create or replace function public.ent_blocks_after_visibility()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.block_reveals (block_id, character_id, chronicle_id, via, revealed_by_player_id)
  select new.id, cc.character_sheet_id, new.chronicle_id, 'visibility', public.ent_my_player_id()
    from public.chronicle_characters cc
   where cc.chronicle_id = new.chronicle_id
     and public.ent_character_knows_entity(cc.character_sheet_id, new.entity_id)
  on conflict do nothing;
  return null;
end;
$$;

drop trigger if exists ent_blocks_before_write on public.entity_blocks;
create trigger ent_blocks_before_write before insert or update on public.entity_blocks
  for each row execute function public.ent_blocks_before_write();
drop trigger if exists ent_blocks_after_visibility on public.entity_blocks;
create trigger ent_blocks_after_visibility after update of visibility on public.entity_blocks
  for each row when (old.visibility = 'inherit' and new.visibility = 'restricted')
  execute function public.ent_blocks_after_visibility();

-- 10.3 Extraer menciones (M6: sin enlaces partidos en el fragmento).
create or replace function public.ent_extract_links()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.entity_links where source_block_id = new.id and origin = 'text';
  if new.kind <> 'markdown' or position('[[e:' in new.body_md) = 0 then
    return null;
  end if;

  insert into public.entity_links
    (chronicle_id, source_block_id, source_entity_id, target_entity_id, target_block_id, link_kind, origin, label, snippet)
  select distinct on (m.target_entity_id, m.target_block_id)
         new.chronicle_id, new.id, new.entity_id, m.target_entity_id, tb.id, 'mention', 'text', m.label,
         -- Corta a 280 y saca un "[[…" que haya quedado sin cerrar al final.
         regexp_replace(left(btrim(m.paragraph), 280), '\[\[([^\]]|\](?!\]))*$', '')
    from (
      select p.paragraph, p.ord,
             (r.m)[1]::uuid as target_entity_id,
             nullif((r.m)[2], '')::uuid as target_block_id,
             (r.m)[3] as label
        from regexp_split_to_table(new.body_md, E'\\n\\s*\\n') with ordinality as p(paragraph, ord)
        cross join lateral regexp_matches(
          p.paragraph,
          '\[\[e:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:#b:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}))?(?:\|([^\]]*))?\]\]',
          'g') as r(m)
    ) m
    join public.chronicle_entities te
      on te.id = m.target_entity_id and te.chronicle_id = new.chronicle_id and te.id <> new.entity_id
    left join public.entity_blocks tb
      on tb.id = m.target_block_id and tb.entity_id = m.target_entity_id
   order by m.target_entity_id, m.target_block_id, m.ord
  on conflict do nothing;
  return null;
end;
$$;

drop trigger if exists ent_blocks_extract_links on public.entity_blocks;
create trigger ent_blocks_extract_links after insert or update of body_md on public.entity_blocks
  for each row execute function public.ent_extract_links();

-- 10.4 Relación
create or replace function public.ent_relations_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_src public.chronicle_entities%rowtype;
  v_tgt public.chronicle_entities%rowtype;
  v_type public.entity_relation_types%rowtype;
  v_swap uuid;
  v_cycle boolean;
  v_narr boolean;
  v_user boolean := auth.uid() is not null;
begin
  if tg_op = 'UPDATE' then
    -- C3: puntas y tipo no cambian. Nada de lo demás mira visibilidad (B2).
    if new.source_id <> old.source_id or new.target_id <> old.target_id or new.type <> old.type then
      raise exception 'Una relación no cambia de puntas ni de tipo: borrala y creá otra';
    end if;
    new.chronicle_id := old.chronicle_id;
    v_narr := public.is_narrator_or_chronicle_owner(old.chronicle_id);
    if v_user and not v_narr and new.transferable is distinct from old.transferable then
      raise exception 'Solo el narrador marca "no se puede pasar"';
    end if;
    if new.created_by_player_id is not null and new.created_by_player_id is distinct from old.created_by_player_id then
      raise exception 'No se puede cambiar quién creó una relación';
    end if;
    if new.author_character_id is not null and new.author_character_id is distinct from old.author_character_id then
      if v_user and not v_narr then raise exception 'No se puede cambiar la firma'; end if;
      perform public.ent_resolve_author_character(new.chronicle_id, new.author_character_id, true);
    end if;
    new.updated_at := now();
    return new;
  end if;

  -- INSERT. C5: antes que nada, que quien escribe vea las dos puntas. Mensajes sin nombres.
  if v_user and not (new.source_id in (select public.ent_visible_entity_ids())
                     and new.target_id in (select public.ent_visible_entity_ids())) then
    raise exception 'No existe alguna de las dos puntas';
  end if;

  select * into v_type from public.entity_relation_types where key = new.type;
  if v_type.key is null then raise exception 'Tipo de relación desconocido'; end if;
  if v_type.is_symmetric and new.source_id > new.target_id then
    v_swap := new.source_id; new.source_id := new.target_id; new.target_id := v_swap;
  end if;

  select * into v_src from public.chronicle_entities where id = new.source_id;
  select * into v_tgt from public.chronicle_entities where id = new.target_id;
  if v_src.chronicle_id is distinct from v_tgt.chronicle_id then
    raise exception 'Las dos puntas tienen que ser de la misma crónica';
  end if;
  new.chronicle_id := v_src.chronicle_id;
  v_narr := public.is_narrator_or_chronicle_owner(new.chronicle_id);

  if not (v_src.kind = any (v_type.source_kinds) and v_tgt.kind = any (v_type.target_kinds))
     and not (v_type.is_symmetric and v_tgt.kind = any (v_type.source_kinds) and v_src.kind = any (v_type.target_kinds)) then
    raise exception 'Esa relación no se usa entre esos tipos';
  end if;

  if v_user then
    new.created_by_player_id := public.ent_my_player_id();
    if v_narr then
      if new.author_character_id is not null then
        perform public.ent_resolve_author_character(new.chronicle_id, new.author_character_id, true);
      end if;
    else
      -- ent_set_container (y más adelante "llevarse") marcan la transacción para crear 'inside'.
      if not v_type.players_can_create
         and coalesce(current_setting('abn.ent_rpc', true), '') <> '1' then
        raise exception 'Esa relación la crea el narrador';
      end if;
      new.author_character_id := public.ent_resolve_author_character(new.chronicle_id, new.author_character_id, false);
      new.transferable := true;
    end if;
  end if;

  if v_type.single_per_source and exists (
    select 1 from public.entity_relations r
     where r.source_id = new.source_id and r.type = new.type) then
    raise exception 'Ya hay una relación de ese tipo';
  end if;

  if v_type.is_hierarchy then
    perform pg_advisory_xact_lock(hashtextextended('ent_hierarchy:' || new.chronicle_id::text, 0));
    with recursive up(id, depth) as (
      select new.target_id, 0
      union all
      select r.target_id, up.depth + 1
        from public.entity_relations r
        join up on r.source_id = up.id
       where r.type = new.type and up.depth < 64
    )
    select exists (select 1 from up where up.id = new.source_id) into v_cycle;
    if v_cycle then
      raise exception 'Eso armaría un ciclo';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

-- C10: de 'inherit' a 'restricted', los que conocían las dos puntas la conservan.
create or replace function public.ent_relations_after_visibility()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.relation_reveals (relation_id, character_id, chronicle_id, via, revealed_by_player_id)
  select new.id, cc.character_sheet_id, new.chronicle_id, 'visibility', public.ent_my_player_id()
    from public.chronicle_characters cc
   where cc.chronicle_id = new.chronicle_id
     and public.ent_character_knows_entity(cc.character_sheet_id, new.source_id)
     and public.ent_character_knows_entity(cc.character_sheet_id, new.target_id)
  on conflict do nothing;
  return null;
end;
$$;

drop trigger if exists ent_relations_before_write on public.entity_relations;
create trigger ent_relations_before_write before insert or update on public.entity_relations
  for each row execute function public.ent_relations_before_write();
drop trigger if exists ent_relations_after_visibility on public.entity_relations;
create trigger ent_relations_after_visibility after update of visibility on public.entity_relations
  for each row when (old.visibility = 'inherit' and new.visibility = 'restricted')
  execute function public.ent_relations_after_visibility();

-- 10.5 Datos del narrador: la crónica sale de la entidad.
create or replace function public.ent_narrator_meta_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select e.chronicle_id into new.chronicle_id from public.chronicle_entities e where e.id = new.entity_id;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists ent_narrator_meta_before_write on public.entity_narrator_meta;
create trigger ent_narrator_meta_before_write before insert or update on public.entity_narrator_meta
  for each row execute function public.ent_narrator_meta_before_write();

-- -----------------------------------------------------------------------------
-- 11. Políticas RLS. B3: cada política mira las columnas de su fila; los helpers
--     solo responden por lo que vive en otras tablas.
-- -----------------------------------------------------------------------------

alter table public.entity_kinds enable row level security;
alter table public.entity_relation_types enable row level security;
alter table public.chronicle_entities enable row level security;
alter table public.entity_blocks enable row level security;
alter table public.entity_relations enable row level security;
alter table public.entity_reveals enable row level security;
alter table public.block_reveals enable row level security;
alter table public.relation_reveals enable row level security;
alter table public.entity_links enable row level security;
alter table public.entity_scenes enable row level security;
alter table public.entity_narrator_meta enable row level security;

drop policy if exists entity_kinds_select on public.entity_kinds;
create policy entity_kinds_select on public.entity_kinds for select to authenticated using (true);
drop policy if exists entity_relation_types_select on public.entity_relation_types;
create policy entity_relation_types_select on public.entity_relation_types for select to authenticated using (true);

-- Entidades ---------------------------------------------------------------
drop policy if exists chronicle_entities_select on public.chronicle_entities;
create policy chronicle_entities_select on public.chronicle_entities for select to authenticated
  using (
    chronicle_id in (select public.ent_my_narrated_chronicle_ids())
    or (chronicle_id in (select public.get_my_chronicle_ids())
        and archived_at is null
        and (is_public
             or author_character_id in (select public.get_my_character_sheet_ids())
             or character_sheet_id in (select public.get_my_character_sheet_ids())
             or id in (select public.ent_my_revealed_entity_ids())))
  );

drop policy if exists chronicle_entities_insert on public.chronicle_entities;
create policy chronicle_entities_insert on public.chronicle_entities for insert to authenticated
  with check (
    kind <> 'pc'   -- los personajes, solo por ent_ensure_character_entity
    and (
      chronicle_id in (select public.ent_my_narrated_chronicle_ids())
      or (chronicle_id in (select public.get_my_chronicle_ids())
          and author_character_id in (select public.get_my_character_sheet_ids())   -- la puso el trigger
          and exists (select 1 from public.entity_kinds k
                       where k.key = chronicle_entities.kind and k.players_can_create))
    )
  );

drop policy if exists chronicle_entities_update on public.chronicle_entities;
create policy chronicle_entities_update on public.chronicle_entities for update to authenticated
  using (
    chronicle_id in (select public.ent_my_narrated_chronicle_ids())
    or (chronicle_id in (select public.get_my_chronicle_ids())
        and archived_at is null
        and author_character_id in (select public.get_my_character_sheet_ids()))
  )
  with check (
    chronicle_id in (select public.ent_my_narrated_chronicle_ids())
    or (chronicle_id in (select public.get_my_chronicle_ids())
        and author_character_id in (select public.get_my_character_sheet_ids()))
  );

drop policy if exists chronicle_entities_delete on public.chronicle_entities;
create policy chronicle_entities_delete on public.chronicle_entities for delete to authenticated
  using (
    kind <> 'pc'
    and (chronicle_id in (select public.ent_my_narrated_chronicle_ids())
         or (author_character_id in (select public.get_my_character_sheet_ids())
             and not public.ent_entity_known_by_others(id)))
  );

-- Bloques -----------------------------------------------------------------
drop policy if exists entity_blocks_select on public.entity_blocks;
create policy entity_blocks_select on public.entity_blocks for select to authenticated
  using (
    entity_id in (select public.ent_visible_entity_ids())   -- la entidad ya existía: está en la foto
    and (visibility = 'inherit'
         or chronicle_id in (select public.ent_my_narrated_chronicle_ids())
         or author_character_id in (select public.get_my_character_sheet_ids())
         or id in (select public.ent_my_revealed_block_ids()))
  );

drop policy if exists entity_blocks_insert on public.entity_blocks;
create policy entity_blocks_insert on public.entity_blocks for insert to authenticated
  with check (
    chronicle_id in (select public.ent_my_narrated_chronicle_ids())
    or (author_character_id in (select public.get_my_character_sheet_ids())
        and public.ent_can_edit_entity(entity_id))
  );

drop policy if exists entity_blocks_update on public.entity_blocks;
create policy entity_blocks_update on public.entity_blocks for update to authenticated
  using (chronicle_id in (select public.ent_my_narrated_chronicle_ids())
         or author_character_id in (select public.get_my_character_sheet_ids()))
  with check (chronicle_id in (select public.ent_my_narrated_chronicle_ids())
              or author_character_id in (select public.get_my_character_sheet_ids()));

drop policy if exists entity_blocks_delete on public.entity_blocks;
create policy entity_blocks_delete on public.entity_blocks for delete to authenticated
  using (
    kind <> 'location'   -- la ubicación se va solo con su entidad (las cascadas no pasan por RLS)
    and (chronicle_id in (select public.ent_my_narrated_chronicle_ids())
         or (author_character_id in (select public.get_my_character_sheet_ids())
             and not public.ent_block_known_by_others(id)))
  );

-- Relaciones --------------------------------------------------------------
drop policy if exists entity_relations_select on public.entity_relations;
create policy entity_relations_select on public.entity_relations for select to authenticated
  using (
    source_id in (select public.ent_visible_entity_ids())
    and target_id in (select public.ent_visible_entity_ids())
    and (visibility = 'inherit'
         or chronicle_id in (select public.ent_my_narrated_chronicle_ids())
         or author_character_id in (select public.get_my_character_sheet_ids())
         or id in (select public.ent_my_revealed_relation_ids()))
  );

-- Un jugador: relaciones que tocan su personaje o algo que firmó (decisión 13).
drop policy if exists entity_relations_insert on public.entity_relations;
create policy entity_relations_insert on public.entity_relations for insert to authenticated
  with check (
    chronicle_id in (select public.ent_my_narrated_chronicle_ids())
    or (chronicle_id in (select public.get_my_chronicle_ids())
        and author_character_id in (select public.get_my_character_sheet_ids())
        and (public.ent_can_edit_entity(source_id) or public.ent_can_edit_entity(target_id)))
  );

drop policy if exists entity_relations_update on public.entity_relations;
create policy entity_relations_update on public.entity_relations for update to authenticated
  using (chronicle_id in (select public.ent_my_narrated_chronicle_ids())
         or author_character_id in (select public.get_my_character_sheet_ids()))
  with check (chronicle_id in (select public.ent_my_narrated_chronicle_ids())
              or author_character_id in (select public.get_my_character_sheet_ids()));

drop policy if exists entity_relations_delete on public.entity_relations;
create policy entity_relations_delete on public.entity_relations for delete to authenticated
  using (chronicle_id in (select public.ent_my_narrated_chronicle_ids())
         or (author_character_id in (select public.get_my_character_sheet_ids())
             and not public.ent_relation_known_by_others(id)));

-- Revelados: se leen. Se escriben y borran solo por RPC (sin políticas de escritura).
drop policy if exists entity_reveals_select on public.entity_reveals;
create policy entity_reveals_select on public.entity_reveals for select to authenticated
  using (character_id in (select public.get_my_character_sheet_ids())
         or chronicle_id in (select public.ent_my_narrated_chronicle_ids()));
drop policy if exists block_reveals_select on public.block_reveals;
create policy block_reveals_select on public.block_reveals for select to authenticated
  using (character_id in (select public.get_my_character_sheet_ids())
         or chronicle_id in (select public.ent_my_narrated_chronicle_ids()));
drop policy if exists relation_reveals_select on public.relation_reveals;
create policy relation_reveals_select on public.relation_reveals for select to authenticated
  using (character_id in (select public.get_my_character_sheet_ids())
         or chronicle_id in (select public.ent_my_narrated_chronicle_ids()));

-- Enlaces: se ven si se ve el bloque de origen. Los escribe la base.
drop policy if exists entity_links_select on public.entity_links;
create policy entity_links_select on public.entity_links for select to authenticated
  using (source_block_id in (select public.ent_visible_block_ids()));

-- Escenas de un lugar
drop policy if exists entity_scenes_select on public.entity_scenes;
create policy entity_scenes_select on public.entity_scenes for select to authenticated
  using (entity_id in (select public.ent_visible_entity_ids()) and public.map_scene_role(scene_id) is not null);
drop policy if exists entity_scenes_write on public.entity_scenes;
create policy entity_scenes_write on public.entity_scenes for all to authenticated
  using (public.map_scene_role(scene_id) = 'narrator')
  with check (public.map_scene_role(scene_id) = 'narrator' and public.ent_can_edit_entity(entity_id));

-- Lo del narrador
drop policy if exists entity_narrator_meta_all on public.entity_narrator_meta;
create policy entity_narrator_meta_all on public.entity_narrator_meta for all to authenticated
  using (chronicle_id in (select public.ent_my_narrated_chronicle_ids()))
  with check (chronicle_id in (select public.ent_my_narrated_chronicle_ids()));

-- -----------------------------------------------------------------------------
-- 12. RPC
-- -----------------------------------------------------------------------------

-- 12.1 Revelar o contar.
--   Narrador: cualquier cosa de la crónica.
--   Jugador: lo que sabe su personaje p_from_character_id y se puede pasar (C6).
--   Arrastra: la entidad de cada bloque, las puntas de cada relación y, con
--   p_with_mentions, la existencia de lo mencionado (decisión 7).
--   p_include_all_blocks = "Revelar todo" (decisión 9: incluye la ubicación).
create or replace function public.ent_reveal(
  p_chronicle_id uuid,
  p_to_character_ids uuid[],
  p_entity_ids uuid[] default '{}',
  p_block_ids uuid[] default '{}',
  p_relation_ids uuid[] default '{}',
  p_from_character_id uuid default null,
  p_with_mentions boolean default true,
  p_include_all_blocks boolean default false,
  p_via text default null,
  p_via_ref uuid default null,
  p_notify boolean default true
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public.ent_my_player_id();
  v_narrator boolean := public.is_narrator_or_chronicle_owner(p_chronicle_id);
  v_to uuid[] := coalesce(p_to_character_ids, '{}');
  v_req uuid[] := coalesce(p_entity_ids, '{}');
  v_blocks uuid[] := coalesce(p_block_ids, '{}');
  v_relations uuid[] := coalesce(p_relation_ids, '{}');
  v_entities uuid[];
  v_via text;
  v_id uuid;
  v_new_e int := 0;
  v_new_b int := 0;
  v_new_r int := 0;
  v_targets uuid[];
  v_from_name text;
begin
  if v_me is null then raise exception 'Sin sesión'; end if;
  if cardinality(v_to) = 0 then
    return jsonb_build_object('entities', 0, 'blocks', 0, 'relations', 0);
  end if;

  -- Destinatarios: personajes de esta crónica.
  if exists (select 1 from unnest(v_to) t(id)
              where not exists (select 1 from public.chronicle_characters cc
                                 where cc.chronicle_id = p_chronicle_id and cc.character_sheet_id = t.id)) then
    raise exception 'Algún destinatario no es un personaje de esta crónica';
  end if;

  -- Todo lo pedido tiene que existir en esta crónica (M14: relaciones incluidas, también para el narrador).
  if exists (select 1 from unnest(v_req) t(id)
              where not exists (select 1 from public.chronicle_entities e where e.id = t.id and e.chronicle_id = p_chronicle_id))
     or exists (select 1 from unnest(v_blocks) t(id)
              where not exists (select 1 from public.entity_blocks b where b.id = t.id and b.chronicle_id = p_chronicle_id))
     or exists (select 1 from unnest(v_relations) t(id)
              where not exists (select 1 from public.entity_relations r where r.id = t.id and r.chronicle_id = p_chronicle_id)) then
    raise exception 'Hay cosas que no son de esta crónica';
  end if;

  if v_narrator then
    v_via := case when p_via in ('narrator', 'knowledge', 'pin', 'take') then p_via else 'narrator' end;
    if p_include_all_blocks then
      v_blocks := v_blocks || coalesce((select array_agg(b.id) from public.entity_blocks b
                                         where b.entity_id = any (v_req)), '{}');
    end if;
  else
    if p_from_character_id is null
       or p_from_character_id not in (select public.get_my_character_sheet_ids())
       or not exists (select 1 from public.chronicle_characters cc
                       where cc.chronicle_id = p_chronicle_id and cc.character_sheet_id = p_from_character_id) then
      raise exception 'Hay que elegir con qué personaje lo contás';
    end if;
    v_via := 'share';
    foreach v_id in array v_req loop
      if not public.ent_character_knows_entity(p_from_character_id, v_id)
         or not coalesce((select e.transferable from public.chronicle_entities e where e.id = v_id), false) then
        raise exception 'Hay algo que tu personaje no conoce o que no se puede contar';
      end if;
    end loop;
    foreach v_id in array v_blocks loop
      if not public.ent_character_knows_block(p_from_character_id, v_id)
         or not coalesce((select b.transferable and e.transferable
                            from public.entity_blocks b join public.chronicle_entities e on e.id = b.entity_id
                           where b.id = v_id), false) then
        raise exception 'Hay algo que tu personaje no conoce o que no se puede contar';
      end if;
    end loop;
    foreach v_id in array v_relations loop
      if not public.ent_character_knows_relation(p_from_character_id, v_id)
         or not coalesce((select r.transferable and s.transferable and t.transferable
                            from public.entity_relations r
                            join public.chronicle_entities s on s.id = r.source_id
                            join public.chronicle_entities t on t.id = r.target_id
                           where r.id = v_id), false) then
        raise exception 'Hay algo que tu personaje no conoce o que no se puede contar';
      end if;
    end loop;
    if p_include_all_blocks then
      -- Lo que su personaje conoce y se puede pasar; lo demás se saltea en silencio.
      v_blocks := v_blocks || coalesce((select array_agg(b.id) from public.entity_blocks b
                                         where b.entity_id = any (v_req) and b.transferable
                                           and public.ent_character_knows_block(p_from_character_id, b.id)), '{}');
    end if;
  end if;

  -- Lo que arrastra.
  v_entities := v_req
    || coalesce((select array_agg(distinct b.entity_id) from public.entity_blocks b where b.id = any (v_blocks)), '{}')
    || coalesce((select array_agg(x) from public.entity_relations r
                   cross join lateral unnest(array[r.source_id, r.target_id]) x
                  where r.id = any (v_relations)), '{}');

  if p_with_mentions then
    v_entities := v_entities || coalesce((
      select array_agg(distinct l.target_entity_id)
        from public.entity_links l
        join public.entity_blocks b on b.id = l.source_block_id
        join public.chronicle_entities t on t.id = l.target_entity_id
       where (b.id = any (v_blocks) or (b.entity_id = any (v_req) and b.visibility = 'inherit'))
         and t.archived_at is null
         and (v_narrator
              or (t.transferable and public.ent_character_knows_entity(p_from_character_id, t.id)))
    ), '{}');
  end if;

  with ins as (
    insert into public.entity_reveals
      (entity_id, character_id, chronicle_id, via, via_ref, revealed_by_player_id, revealed_by_character_id)
    select distinct e, c, p_chronicle_id, v_via, p_via_ref, v_me, p_from_character_id
      from unnest(v_entities) e, unnest(v_to) c
    on conflict do nothing
    returning 1
  ) select count(*) into v_new_e from ins;

  with ins as (
    insert into public.block_reveals
      (block_id, character_id, chronicle_id, via, via_ref, revealed_by_player_id, revealed_by_character_id)
    select distinct b, c, p_chronicle_id, v_via, p_via_ref, v_me, p_from_character_id
      from unnest(v_blocks) b, unnest(v_to) c
    on conflict do nothing
    returning 1
  ) select count(*) into v_new_b from ins;

  with ins as (
    insert into public.relation_reveals
      (relation_id, character_id, chronicle_id, via, via_ref, revealed_by_player_id, revealed_by_character_id)
    select distinct r, c, p_chronicle_id, v_via, p_via_ref, v_me, p_from_character_id
      from unnest(v_relations) r, unnest(v_to) c
    on conflict do nothing
    returning 1
  ) select count(*) into v_new_r from ins;

  if v_new_e + v_new_b + v_new_r > 0 then
    -- C11: sin destinatarios no hay notificación (y no falla), y nadie se notifica a sí mismo.
    if p_notify then
      select coalesce(array_agg(distinct p.id), '{}') into v_targets
        from public.character_sheets cs
        join public.players p on p.user_id = cs.user_id
       where cs.id = any (v_to) and p.id <> v_me;
      if cardinality(v_targets) > 0 then
        if not v_narrator then
          select e.name into v_from_name from public.chronicle_entities e
           where e.chronicle_id = p_chronicle_id and e.character_sheet_id = p_from_character_id;
        end if;
        insert into public.chronicle_notifications
          (chronicle_id, type, title, body, icon, metadata, actor_player_id, visibility, target_player_ids)
        values (p_chronicle_id, 'revelation',
                coalesce((select e.name from public.chronicle_entities e where e.id = v_entities[1]), 'Algo nuevo'),
                case when v_via = 'share' then coalesce('Te lo contó ' || v_from_name, 'Te contaron algo')
                     else 'Sabés algo nuevo' end,
                'scroll',
                jsonb_build_object('source', 'entities', 'entityIds', to_jsonb(v_entities), 'blockIds', to_jsonb(v_blocks)),
                v_me, 'targeted', v_targets);
      end if;
    end if;

    -- Avisos por Realtime: ids solo al canal propio de cada destinatario.
    begin
      perform realtime.send(
        jsonb_build_object('entityIds', to_jsonb(v_entities), 'blockIds', to_jsonb(v_blocks), 'relationIds', to_jsonb(v_relations)),
        'revealed', 'kb:' || p_chronicle_id::text || ':p:' || d.player_id::text, true)
        from (select distinct p.id as player_id
                from public.character_sheets cs join public.players p on p.user_id = cs.user_id
               where cs.id = any (v_to)) d;
      perform realtime.send(jsonb_build_object('table', 'reveals', 'op', 'INSERT'),
                            'changed', 'kb:' || p_chronicle_id::text, true);
    exception when others then null;
    end;
  end if;

  return jsonb_build_object('entities', v_new_e, 'blocks', v_new_b, 'relations', v_new_r);
end;
$$;

-- 12.2 Deshacer un revelado (decisión 5): solo el narrador, y el jugador se entera.
create or replace function public.ent_unreveal(
  p_chronicle_id uuid,
  p_character_ids uuid[],
  p_entity_ids uuid[] default '{}',
  p_block_ids uuid[] default '{}',
  p_relation_ids uuid[] default '{}'
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public.ent_my_player_id();
  v_e int; v_b int; v_r int;
  v_targets uuid[];
begin
  if not public.is_narrator_or_chronicle_owner(p_chronicle_id) then
    raise exception 'Solo el narrador corrige lo que sabe un personaje';
  end if;
  with d as (delete from public.entity_reveals
              where chronicle_id = p_chronicle_id and character_id = any (p_character_ids)
                and entity_id = any (coalesce(p_entity_ids, '{}')) returning 1)
  select count(*) into v_e from d;
  with d as (delete from public.block_reveals
              where chronicle_id = p_chronicle_id and character_id = any (p_character_ids)
                and block_id = any (coalesce(p_block_ids, '{}')) returning 1)
  select count(*) into v_b from d;
  with d as (delete from public.relation_reveals
              where chronicle_id = p_chronicle_id and character_id = any (p_character_ids)
                and relation_id = any (coalesce(p_relation_ids, '{}')) returning 1)
  select count(*) into v_r from d;

  if v_e + v_b + v_r > 0 then
    select coalesce(array_agg(distinct p.id), '{}') into v_targets
      from public.character_sheets cs join public.players p on p.user_id = cs.user_id
     where cs.id = any (p_character_ids) and p.id <> v_me;
    if cardinality(v_targets) > 0 then
      insert into public.chronicle_notifications
        (chronicle_id, type, title, body, icon, metadata, actor_player_id, visibility, target_player_ids)
      values (p_chronicle_id, 'revelation', 'Corrección del narrador',
              'El narrador corrigió algo que sabía tu personaje', 'scroll',
              jsonb_build_object('source', 'entities', 'action', 'unreveal'),
              v_me, 'targeted', v_targets);
    end if;
    begin
      perform realtime.send(
        jsonb_build_object('entityIds', to_jsonb(coalesce(p_entity_ids, '{}')),
                           'blockIds', to_jsonb(coalesce(p_block_ids, '{}')),
                           'relationIds', to_jsonb(coalesce(p_relation_ids, '{}'))),
        'unrevealed', 'kb:' || p_chronicle_id::text || ':p:' || t.id::text, true)
        from unnest(v_targets) t(id);
    exception when others then null;
    end;
  end if;
  return jsonb_build_object('entities', v_e, 'blocks', v_b, 'relations', v_r);
end;
$$;

-- 12.3 Revelar un conocimiento y, si es verdad, confirmar bloques de otras entidades.
--      Una sola notificación (C11).
create or replace function public.ent_reveal_knowledge(
  p_knowledge_id uuid,
  p_to_character_ids uuid[],
  p_confirm_block_ids uuid[] default '{}'
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_chronicle uuid;
  v_a jsonb;
  v_b jsonb := '{}'::jsonb;
begin
  select chronicle_id into v_chronicle from public.chronicle_entities where id = p_knowledge_id and kind = 'knowledge';
  if v_chronicle is null or not public.is_narrator_or_chronicle_owner(v_chronicle) then
    raise exception 'Solo el narrador revela conocimientos con confirmación';
  end if;
  v_a := public.ent_reveal(v_chronicle, p_to_character_ids, array[p_knowledge_id], '{}', '{}',
                           null, true, false, 'narrator', null, true);
  if coalesce(array_length(p_confirm_block_ids, 1), 0) > 0 then
    v_b := public.ent_reveal(v_chronicle, p_to_character_ids, '{}', p_confirm_block_ids, '{}',
                             null, false, false, 'knowledge', p_knowledge_id, false);
  end if;
  return jsonb_build_object('knowledge', v_a, 'confirmed', v_b);
end;
$$;

-- 12.4 Abrir el enlace de una chincheta (decisión 12b): revela solo al personaje que abre.
--      Requiere map_pins.view_distance_m y map_pin_characters_in_range (§3.2).
create or replace function public.ent_open_pin_link(
  p_pin_id uuid, p_entity_id uuid, p_block_id uuid default null, p_character_id uuid default null
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_pin public.map_pins%rowtype;
  v_chronicle uuid;
  v_role text;
  v_token text;
  v_candidates uuid[];
  v_char uuid;
  v_can_share boolean;
  v_me uuid := public.ent_my_player_id();
begin
  select * into v_pin from public.map_pins where id = p_pin_id;
  if v_pin.id is null then return null; end if;
  select s.chronicle_id into v_chronicle from public.map_scenes s where s.id = v_pin.scene_id;
  v_role := public.map_scene_role(v_pin.scene_id);
  if v_role is null then return null; end if;

  -- M10: entidad viva, de esta crónica; bloque de esa entidad.
  if not exists (select 1 from public.chronicle_entities e
                  where e.id = p_entity_id and e.chronicle_id = v_chronicle and e.archived_at is null)
     or (p_block_id is not null
         and not exists (select 1 from public.entity_blocks b where b.id = p_block_id and b.entity_id = p_entity_id)) then
    return null;
  end if;

  if v_role = 'narrator' then
    return jsonb_build_object('entityId', p_entity_id, 'blockId', p_block_id, 'granted', false, 'narrator', true);
  end if;

  -- Lo que el jugador no ve no existe para él (misma regla que la política de lectura;
  -- cuando ABN-29 sume niebla y oscuridad a map_pin_visible_to_me, vale para los dos).
  if not public.map_pin_visible_to_me(v_pin.id, v_pin.scene_id, v_pin.x, v_pin.y, v_pin.view_distance_m) then
    return null;
  end if;

  -- La chincheta tiene que estar revelada y su nota tener ese enlace exacto.
  v_token := '[[e:' || p_entity_id::text || case when p_block_id is null then '' else '#b:' || p_block_id::text end;
  if not v_pin.shown_to_players or position(v_token in v_pin.body) = 0 then
    return null;
  end if;

  -- Personajes del jugador a distancia (o, sin distancia y sin token, los suyos de la crónica).
  select array_agg(c) into v_candidates
    from public.map_pin_characters_in_range(v_pin.scene_id, v_pin.x, v_pin.y, v_pin.view_distance_m) c
   where c in (select cc.character_sheet_id from public.chronicle_characters cc where cc.chronicle_id = v_chronicle);
  if v_candidates is null and v_pin.view_distance_m is null then
    select array_agg(cc.character_sheet_id) into v_candidates
      from public.chronicle_characters cc
     where cc.chronicle_id = v_chronicle
       and cc.character_sheet_id in (select public.get_my_character_sheet_ids());
  end if;
  if v_candidates is null then
    if v_pin.view_distance_m is not null then return null; end if;
    return jsonb_build_object('granted', false, 'reason', 'no_character');
  end if;

  if p_character_id is not null then
    if not (p_character_id = any (v_candidates)) then
      return null;
    end if;
    v_char := p_character_id;
  elsif cardinality(v_candidates) = 1 then
    v_char := v_candidates[1];
  else
    return jsonb_build_object('granted', false, 'reason', 'choose_character', 'candidates', to_jsonb(v_candidates));
  end if;

  insert into public.entity_reveals (entity_id, character_id, chronicle_id, via, via_ref, revealed_by_player_id)
  values (p_entity_id, v_char, v_chronicle, 'pin', p_pin_id, v_me)
  on conflict do nothing;
  if p_block_id is not null then
    insert into public.block_reveals (block_id, character_id, chronicle_id, via, via_ref, revealed_by_player_id)
    values (p_block_id, v_char, v_chronicle, 'pin', p_pin_id, v_me)
    on conflict do nothing;
  end if;

  select e.transferable and coalesce(b.transferable, true) into v_can_share
    from public.chronicle_entities e
    left join public.entity_blocks b on b.id = p_block_id
   where e.id = p_entity_id;

  begin
    perform realtime.send(
      jsonb_build_object('entityIds', jsonb_build_array(p_entity_id),
                         'blockIds', case when p_block_id is null then '[]'::jsonb else jsonb_build_array(p_block_id) end),
      'revealed', 'kb:' || v_chronicle::text || ':p:' || v_me::text, true);
  exception when others then null;
  end;

  -- Sin notificación: lo está leyendo. Compartir es aparte (ent_reveal desde v_char).
  return jsonb_build_object('entityId', p_entity_id, 'blockId', p_block_id, 'characterId', v_char,
                            'granted', true, 'canShare', coalesce(v_can_share, false));
end;
$$;

-- 12.5 (sin RPC de partituras escuchadas: decisión 6)

-- 12.6 Partitura y stats para quien ve el bloque (C4, M4).
create or replace function public.ent_get_score(p_block_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', s.name, 'type', s.type, 'code', s.code, 'cycles', s.cycles)
    from public.entity_blocks b
    join public.chronicle_scores s on s.id = b.score_id and s.chronicle_id = b.chronicle_id
   where b.id = p_block_id and b.kind = 'score'
     and b.id in (select public.ent_visible_block_ids());
$$;

create or replace function public.ent_get_stats(p_block_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('data', b.data, 'templateName', t.name, 'template', t.data)
    from public.entity_blocks b
    left join public.templates t on t.id = b.template_id
   where b.id = p_block_id and b.kind = 'stats'
     and b.id in (select public.ent_visible_block_ids());
$$;

-- 12.7 "Convertir a bloque": antes / nuevo / después. Conserva el autor del original (C7).
create or replace function public.ent_split_block(
  p_block_id uuid, p_before text, p_selected text, p_after text, p_new_title text default null
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_b public.entity_blocks%rowtype;
  v_next double precision;
  v_selected_id uuid;
  v_after_id uuid;
begin
  select * into v_b from public.entity_blocks where id = p_block_id for update;
  if v_b.id is null or v_b.kind <> 'markdown' then raise exception 'Bloque inexistente o no es de texto'; end if;
  if not (v_b.author_character_id in (select public.get_my_character_sheet_ids())
          or public.is_narrator_or_chronicle_owner(v_b.chronicle_id)) then
    raise exception 'Sin permiso para editar este bloque';
  end if;
  if coalesce(p_before, '') || coalesce(p_selected, '') || coalesce(p_after, '') <> v_b.body_md then
    raise exception 'El bloque cambió mientras lo editabas; volvé a intentar';
  end if;
  if btrim(coalesce(p_selected, '')) = '' then raise exception 'No hay nada seleccionado'; end if;

  select coalesce(min(sort_key), v_b.sort_key + 2) into v_next
    from public.entity_blocks where entity_id = v_b.entity_id and sort_key > v_b.sort_key;

  if btrim(coalesce(p_before, '')) = '' then
    update public.entity_blocks set body_md = p_selected, title = coalesce(p_new_title, title) where id = v_b.id;
    v_selected_id := v_b.id;
  else
    update public.entity_blocks set body_md = rtrim(p_before) where id = v_b.id;
    insert into public.entity_blocks
      (entity_id, sort_key, kind, title, body_md, visibility, transferable, author_player_id, author_character_id)
    values (v_b.entity_id, v_b.sort_key + (v_next - v_b.sort_key) / 3, 'markdown', p_new_title, btrim(p_selected),
            v_b.visibility, v_b.transferable, v_b.author_player_id, v_b.author_character_id)
    returning id into v_selected_id;
  end if;

  if btrim(coalesce(p_after, '')) <> '' then
    insert into public.entity_blocks
      (entity_id, sort_key, kind, title, body_md, visibility, transferable, author_player_id, author_character_id)
    values (v_b.entity_id, v_b.sort_key + 2 * (v_next - v_b.sort_key) / 3, 'markdown', null, ltrim(p_after),
            v_b.visibility, v_b.transferable, v_b.author_player_id, v_b.author_character_id)
    returning id into v_after_id;
  end if;

  insert into public.block_reveals
    (block_id, character_id, chronicle_id, via, via_ref, revealed_by_player_id, revealed_by_character_id, revealed_at)
  select n.id, r.character_id, r.chronicle_id, r.via, r.via_ref, r.revealed_by_player_id, r.revealed_by_character_id, r.revealed_at
    from public.block_reveals r
    cross join (select unnest(array[v_selected_id, v_after_id]) as id) n
   where r.block_id = v_b.id and n.id is not null and n.id <> v_b.id
  on conflict do nothing;

  insert into public.entity_links
    (chronicle_id, source_block_id, source_entity_id, target_entity_id, target_block_id, link_kind, origin, label, snippet)
  select l.chronicle_id, n.id, l.source_entity_id, l.target_entity_id, l.target_block_id, l.link_kind, 'manual', l.label, ''
    from public.entity_links l
    cross join (select unnest(array[v_selected_id, v_after_id]) as id) n
   where l.source_block_id = v_b.id and l.origin = 'manual' and n.id is not null and n.id <> v_b.id
  on conflict do nothing;

  return jsonb_build_object('original', v_b.id, 'selected', v_selected_id, 'after', v_after_id);
end;
$$;
-- Un jugador que divide lo suyo pasa por la rama "jugador" del trigger: la firma que manda
-- es la suya y se valida. El narrador pasa por la rama "narrador", que respeta el autor.

-- 12.8 Marcar un bloque como "sobre" una o varias entidades.
create or replace function public.ent_set_block_about(p_block_id uuid, p_entity_ids uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare
  v_b public.entity_blocks%rowtype;
begin
  select * into v_b from public.entity_blocks where id = p_block_id;
  if v_b.id is null
     or not (v_b.author_character_id in (select public.get_my_character_sheet_ids())
             or public.is_narrator_or_chronicle_owner(v_b.chronicle_id)) then
    raise exception 'Sin permiso';
  end if;
  delete from public.entity_links where source_block_id = p_block_id and link_kind = 'about';
  insert into public.entity_links (chronicle_id, source_block_id, source_entity_id, target_entity_id, link_kind, origin, snippet)
  select v_b.chronicle_id, v_b.id, v_b.entity_id, e.id, 'about', 'manual', ''
    from public.chronicle_entities e
   where e.id = any (p_entity_ids) and e.chronicle_id = v_b.chronicle_id and e.id <> v_b.entity_id
     and e.id in (select public.ent_visible_entity_ids())
  on conflict do nothing;
end;
$$;

-- 12.9 La entidad espejo de una ficha (C2, C9, M8).
create or replace function public.ent_ensure_character_entity(p_character_sheet_id uuid, p_chronicle_id uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_chronicle uuid := p_chronicle_id;
  v_sheet public.character_sheets%rowtype;
  v_name text;
begin
  if v_chronicle is null then
    select cc.chronicle_id into v_chronicle from public.chronicle_characters cc
     where cc.character_sheet_id = p_character_sheet_id limit 1;
  end if;
  if v_chronicle is null or not exists (select 1 from public.chronicle_characters cc
                                         where cc.chronicle_id = v_chronicle
                                           and cc.character_sheet_id = p_character_sheet_id) then
    raise exception 'Ese personaje no está en esa crónica';
  end if;
  if not (p_character_sheet_id in (select public.get_my_character_sheet_ids())
          or public.is_narrator_or_chronicle_owner(v_chronicle)) then
    raise exception 'Ese personaje no es tuyo';
  end if;

  select * into v_sheet from public.character_sheets where id = p_character_sheet_id;
  v_name := left(coalesce(nullif(btrim(v_sheet.name), ''), 'Personaje'), 160);

  select id into v_id from public.chronicle_entities
   where chronicle_id = v_chronicle and character_sheet_id = p_character_sheet_id;
  if v_id is not null then
    update public.chronicle_entities
       set name = v_name, image_url = v_sheet.avatar_url
     where id = v_id and (name is distinct from v_name or image_url is distinct from v_sheet.avatar_url);
    return v_id;
  end if;

  insert into public.chronicle_entities (chronicle_id, kind, name, image_url, is_public, character_sheet_id)
  values (v_chronicle, 'pc', v_name, v_sheet.avatar_url, true, p_character_sheet_id)
  on conflict (chronicle_id, character_sheet_id) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.chronicle_entities
     where chronicle_id = v_chronicle and character_sheet_id = p_character_sheet_id;
  end if;
  return v_id;
end;
$$;

-- 12.10 Mover algo (dentro de). Reemplaza el "dentro de" anterior (C5).
create or replace function public.ent_set_container(
  p_entity_id uuid, p_container_id uuid, p_visibility text default 'restricted'
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_e public.chronicle_entities%rowtype;
  v_id uuid;
begin
  select * into v_e from public.chronicle_entities where id = p_entity_id;
  if v_e.id is null or not public.ent_can_edit_entity(p_entity_id) then
    raise exception 'Sin permiso para mover eso';
  end if;
  if v_e.kind not in ('place', 'object') then
    raise exception 'Solo se mueven lugares y objetos';
  end if;
  if p_container_id is not null and p_container_id not in (select public.ent_visible_entity_ids()) then
    raise exception 'No existe ese destino';
  end if;
  if p_visibility not in ('inherit', 'restricted') then
    raise exception 'Visibilidad inválida';
  end if;

  perform set_config('abn.ent_rpc', '1', true);   -- solo dura esta transacción
  delete from public.entity_relations where source_id = p_entity_id and type = 'inside';
  if p_container_id is not null then
    insert into public.entity_relations (source_id, target_id, type, visibility, author_character_id)
    values (p_entity_id, p_container_id, 'inside', p_visibility, v_e.author_character_id)
    returning id into v_id;
  end if;
  perform set_config('abn.ent_rpc', '', true);
  return v_id;
end;
$$;

-- 12.11 Búsqueda para la paleta. SECURITY INVOKER: la RLS filtra sola (M1, M5).
create or replace function public.ent_search(p_chronicle_id uuid, p_query text, p_limit integer default 20)
returns table (entity_id uuid, block_id uuid, kind text, name text, block_title text, snippet text, score real)
language sql stable security invoker set search_path = public as $$
  with q as (
    select public.ent_fold(btrim(p_query)) as lq,
           (select string_agg(w || ':*', ' & ')
              from regexp_split_to_table(public.ent_fold(p_query), '[^a-z0-9]+') as w
             where w <> '') as tsq_txt
  ),
  qq as (
    select lq,
           replace(replace(replace(lq, '\', '\\'), '%', '\%'), '_', '\_') as lq_like,
           case when tsq_txt is null then null else to_tsquery('spanish', tsq_txt) end as tsq
      from q
  )
  (select e.id, null::uuid, e.kind, e.name, null::text, e.summary,
          (case when public.ent_fold(e.name) like qq.lq_like || '%' then 2 else 1 end)::real
     from public.chronicle_entities e, qq
    where e.chronicle_id = p_chronicle_id and e.archived_at is null and qq.lq <> ''
      and public.ent_fold(e.name) like '%' || qq.lq_like || '%'
    order by 7 desc, e.name
    limit p_limit)
  union all
  (select b.entity_id, b.id, e.kind, e.name, b.title,
          ts_headline('spanish', b.body_md, qq.tsq, 'MaxWords=18, MinWords=6, ShortWord=2'),
          ts_rank(b.search_tsv, qq.tsq)
     from public.entity_blocks b
     join public.chronicle_entities e on e.id = b.entity_id, qq
    where b.chronicle_id = p_chronicle_id and qq.tsq is not null
      and b.search_tsv @@ qq.tsq and e.archived_at is null
    order by 7 desc
    limit p_limit);
$$;

-- -----------------------------------------------------------------------------
-- 13. Realtime: avisos sin contenido por canales privados 'kb:'
-- -----------------------------------------------------------------------------

create or replace function public.ent_topic_chronicle(p_topic text)
returns uuid language sql immutable set search_path = public as $$
  select case when p_topic ~ '^kb:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(:p:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$'
              then substring(p_topic from 4 for 36)::uuid end;
$$;
create or replace function public.ent_topic_player(p_topic text)
returns uuid language sql immutable set search_path = public as $$
  select case when p_topic ~ '^kb:[0-9a-f-]{36}:p:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then substring(p_topic from 43 for 36)::uuid end;
$$;

-- Se suma con OR a map_scene_channel_read: para temas 'map:' esta da false (ent_topic_chronicle
-- es null) y para temas 'kb:' la del mapa da false (map_topic_scene es null).
drop policy if exists kb_channel_read on realtime.messages;
create policy kb_channel_read on realtime.messages for select to authenticated
  using (
    public.ent_topic_chronicle(realtime.topic()) is not null
    and (public.is_chronicle_participant(public.ent_topic_chronicle(realtime.topic()))
         or public.is_narrator_or_chronicle_owner(public.ent_topic_chronicle(realtime.topic())))
    and (public.ent_topic_player(realtime.topic()) is null
         or public.ent_topic_player(realtime.topic()) = public.ent_my_player_id())
  );
-- Sin política de escritura para 'kb:': solo la base publica (realtime.send).

-- B1: una sentencia por operación; solo { table, op } (M2); un fallo de Realtime no tira la escritura.
create or replace function public.ent_broadcast_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_chronicle uuid;
begin
  if tg_op = 'DELETE' then
    v_chronicle := old.chronicle_id;
  else
    v_chronicle := new.chronicle_id;
  end if;
  begin
    perform realtime.send(jsonb_build_object('table', tg_table_name, 'op', tg_op),
                          'changed', 'kb:' || v_chronicle::text, true);
  exception when others then null;
  end;
  return null;
end;
$$;

drop trigger if exists ent_entities_broadcast on public.chronicle_entities;
create trigger ent_entities_broadcast after insert or update or delete on public.chronicle_entities
  for each row execute function public.ent_broadcast_change();
drop trigger if exists ent_blocks_broadcast on public.entity_blocks;
create trigger ent_blocks_broadcast after insert or update or delete on public.entity_blocks
  for each row execute function public.ent_broadcast_change();
drop trigger if exists ent_relations_broadcast on public.entity_relations;
create trigger ent_relations_broadcast after insert or update or delete on public.entity_relations
  for each row execute function public.ent_broadcast_change();
-- Ninguna tabla nueva entra en la publicación supabase_realtime.

-- -----------------------------------------------------------------------------
-- 14. Imágenes de bloques: bucket público, ruta con la crónica (cuenta en la cuota)
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('chronicle-entities', 'chronicle-entities', true)
on conflict (id) do nothing;

drop policy if exists "Chronicle entities upload" on storage.objects;
create policy "Chronicle entities upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'chronicle-entities' and public.can_access_chronicle_scoped_object(name));

-- Sin una política de lectura, nadie ve las filas y DELETE no borra nada (prueba en base local, 2026-12-08).
drop policy if exists "Chronicle entities read" on storage.objects;
create policy "Chronicle entities read" on storage.objects for select to authenticated
  using (bucket_id = 'chronicle-entities' and public.can_access_chronicle_scoped_object(name));

drop policy if exists "Chronicle entities delete" on storage.objects;
create policy "Chronicle entities delete" on storage.objects for delete to authenticated
  using (bucket_id = 'chronicle-entities'
         and (owner = auth.uid()
              or public.is_narrator_or_chronicle_owner(public.chronicle_id_from_storage_object_name(name))));

-- -----------------------------------------------------------------------------
-- 15. Privilegios (C1). En Supabase las funciones nuevas de 'public' quedan
--     ejecutables por anon y authenticated: se revoca todo y se da lo justo.
-- -----------------------------------------------------------------------------

-- Internas: nadie las llama de afuera (las usan triggers y funciones definer).
revoke all on function public.ent_character_knows_entity(uuid, uuid) from public, anon, authenticated;
revoke all on function public.ent_character_knows_block(uuid, uuid) from public, anon, authenticated;
revoke all on function public.ent_character_knows_relation(uuid, uuid) from public, anon, authenticated;
revoke all on function public.ent_entity_known_by_other_users(uuid) from public, anon, authenticated;
revoke all on function public.ent_resolve_author_character(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.ent_entities_before_write() from public, anon, authenticated;
revoke all on function public.ent_entities_after_write() from public, anon, authenticated;
revoke all on function public.ent_blocks_before_write() from public, anon, authenticated;
revoke all on function public.ent_blocks_after_visibility() from public, anon, authenticated;
revoke all on function public.ent_extract_links() from public, anon, authenticated;
revoke all on function public.ent_relations_before_write() from public, anon, authenticated;
revoke all on function public.ent_relations_after_visibility() from public, anon, authenticated;
revoke all on function public.ent_narrator_meta_before_write() from public, anon, authenticated;
revoke all on function public.ent_broadcast_change() from public, anon, authenticated;

-- Las usan políticas (corren como el usuario) o el cliente.
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.ent_fold(text)',
    'public.ent_my_player_id()',
    'public.ent_my_narrated_chronicle_ids()',
    'public.ent_my_revealed_entity_ids()',
    'public.ent_my_revealed_block_ids()',
    'public.ent_my_revealed_relation_ids()',
    'public.ent_visible_entity_ids()',
    'public.ent_visible_block_ids()',
    'public.ent_visible_relation_ids()',
    'public.ent_entity_known_by_others(uuid)',
    'public.ent_block_known_by_others(uuid)',
    'public.ent_relation_known_by_others(uuid)',
    'public.ent_can_edit_entity(uuid)',
    'public.ent_topic_chronicle(text)',
    'public.ent_topic_player(text)',
    'public.ent_reveal(uuid, uuid[], uuid[], uuid[], uuid[], uuid, boolean, boolean, text, uuid, boolean)',
    'public.ent_unreveal(uuid, uuid[], uuid[], uuid[], uuid[])',
    'public.ent_reveal_knowledge(uuid, uuid[], uuid[])',
    'public.ent_open_pin_link(uuid, uuid, uuid, uuid)',
    'public.ent_get_score(uuid)',
    'public.ent_get_stats(uuid)',
    'public.ent_split_block(uuid, text, text, text, text)',
    'public.ent_set_block_about(uuid, uuid[])',
    'public.ent_ensure_character_entity(uuid, uuid)',
    'public.ent_set_container(uuid, uuid, text)',
    'public.ent_search(uuid, text, integer)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
