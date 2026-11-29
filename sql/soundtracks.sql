-- Banda de sonido en vivo (Strudel)
-- Tablas: chronicle_scores (repositorio de partituras, solo narradores),
--         chronicle_soundtracks (la banda de cada crónica),
--         chronicle_soundtrack_layers (lo que está sonando).
-- RPCs: soundtrack_launch, soundtrack_end, soundtrack_play.
-- Idempotente: se puede volver a correr. Aplicar a mano en el SQL Editor de
-- Supabase, DESPUÉS de sql/soundtrack_notifications.sql.
-- Depende de helpers existentes: is_narrator_or_chronicle_owner
-- (sql/revelations_private_storage.sql) e is_chronicle_participant
-- (sql/chronicle_storage_quota.sql).

-- ============================================================
-- 1. Helpers
-- ============================================================

-- Player id del usuario autenticado (players.user_id = auth.uid()).
create or replace function public.soundtrack_my_player_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select p.id
  from public.players p
  where p.user_id = auth.uid()
  limit 1;
$$;

revoke all on function public.soundtrack_my_player_id() from public, anon;
grant execute on function public.soundtrack_my_player_id() to authenticated;

-- Mantiene updated_at al día en cada UPDATE.
create or replace function public.soundtrack_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================
-- 2. chronicle_scores — repositorio de partituras (solo narradores)
-- ============================================================

create table if not exists public.chronicle_scores (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,
  type text not null check (type in ('music', 'effect', 'yeite')),
  name text not null check (char_length(name) between 1 and 120),
  tags text[] not null default '{}',
  code text not null check (char_length(code) <= 100000),
  cycles numeric not null default 1 check (cycles > 0),
  in_session boolean not null default false,
  session_sort integer not null default 0,
  created_by uuid references public.players(id) on delete set null
    default public.soundtrack_my_player_id(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chronicle_scores_chronicle
  on public.chronicle_scores (chronicle_id, type, session_sort);

drop trigger if exists trg_chronicle_scores_updated_at on public.chronicle_scores;
create trigger trg_chronicle_scores_updated_at
before update on public.chronicle_scores
for each row execute function public.soundtrack_touch_updated_at();

alter table public.chronicle_scores enable row level security;

drop policy if exists chronicle_scores_narrators_all on public.chronicle_scores;
create policy chronicle_scores_narrators_all
on public.chronicle_scores
for all
to authenticated
using (public.is_narrator_or_chronicle_owner(chronicle_id))
with check (public.is_narrator_or_chronicle_owner(chronicle_id));

-- ============================================================
-- 3. chronicle_soundtracks — la banda de cada crónica
-- ============================================================

create table if not exists public.chronicle_soundtracks (
  chronicle_id uuid primary key references public.chronicles(id) on delete cascade,
  live boolean not null default false,
  playing boolean not null default true,
  started_by uuid references public.players(id) on delete set null,
  updated_by uuid references public.players(id) on delete set null,
  started_at timestamptz,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_chronicle_soundtracks_updated_at on public.chronicle_soundtracks;
create trigger trg_chronicle_soundtracks_updated_at
before update on public.chronicle_soundtracks
for each row execute function public.soundtrack_touch_updated_at();

alter table public.chronicle_soundtracks enable row level security;

drop policy if exists chronicle_soundtracks_select on public.chronicle_soundtracks;
create policy chronicle_soundtracks_select
on public.chronicle_soundtracks
for select
to authenticated
using (
  public.is_chronicle_participant(chronicle_id)
  or public.is_narrator_or_chronicle_owner(chronicle_id)
);

drop policy if exists chronicle_soundtracks_insert on public.chronicle_soundtracks;
create policy chronicle_soundtracks_insert
on public.chronicle_soundtracks
for insert
to authenticated
with check (public.is_narrator_or_chronicle_owner(chronicle_id));

drop policy if exists chronicle_soundtracks_update on public.chronicle_soundtracks;
create policy chronicle_soundtracks_update
on public.chronicle_soundtracks
for update
to authenticated
using (public.is_narrator_or_chronicle_owner(chronicle_id))
with check (public.is_narrator_or_chronicle_owner(chronicle_id));

-- Sin política DELETE: terminar la banda es live = false.

-- ============================================================
-- 4. chronicle_soundtrack_layers — lo que está sonando
-- ============================================================

create table if not exists public.chronicle_soundtrack_layers (
  id uuid primary key default gen_random_uuid(),
  chronicle_id uuid not null references public.chronicles(id) on delete cascade,
  type text not null check (type in ('music', 'effect', 'yeite')),
  target_player_id uuid references public.players(id) on delete cascade,
  score_id uuid references public.chronicle_scores(id) on delete set null,
  code text not null,
  loop boolean not null default true,
  cycles numeric not null default 1 check (cycles > 0),
  volume numeric not null default 1 check (volume >= 0 and volume <= 1),
  started_at timestamptz not null default now(),
  created_by uuid references public.players(id) on delete set null
);

create index if not exists idx_soundtrack_layers_chronicle
  on public.chronicle_soundtrack_layers (chronicle_id);

-- Una sola música general por crónica y una sola música personal por jugador.
create unique index if not exists uq_soundtrack_layers_music_general
  on public.chronicle_soundtrack_layers (chronicle_id)
  where type = 'music' and target_player_id is null;

create unique index if not exists uq_soundtrack_layers_music_personal
  on public.chronicle_soundtrack_layers (chronicle_id, target_player_id)
  where type = 'music' and target_player_id is not null;

alter table public.chronicle_soundtrack_layers enable row level security;

-- Lo personal es secreto: un jugador solo ve lo que es para todos o para él.
drop policy if exists soundtrack_layers_select on public.chronicle_soundtrack_layers;
create policy soundtrack_layers_select
on public.chronicle_soundtrack_layers
for select
to authenticated
using (
  public.is_narrator_or_chronicle_owner(chronicle_id)
  or (
    public.is_chronicle_participant(chronicle_id)
    and (
      target_player_id is null
      or target_player_id = public.soundtrack_my_player_id()
    )
  )
);

drop policy if exists soundtrack_layers_update on public.chronicle_soundtrack_layers;
create policy soundtrack_layers_update
on public.chronicle_soundtrack_layers
for update
to authenticated
using (public.is_narrator_or_chronicle_owner(chronicle_id))
with check (public.is_narrator_or_chronicle_owner(chronicle_id));

drop policy if exists soundtrack_layers_delete on public.chronicle_soundtrack_layers;
create policy soundtrack_layers_delete
on public.chronicle_soundtrack_layers
for delete
to authenticated
using (public.is_narrator_or_chronicle_owner(chronicle_id));

-- Sin política INSERT: solo vía soundtrack_play().

-- ============================================================
-- 5. RPCs
-- ============================================================

-- Lanzar la banda. Si ya está en vivo y vigente (< 12 h) solo la refresca.
create or replace function public.soundtrack_launch(p_chronicle_id uuid)
returns public.chronicle_soundtracks
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid;
  v_row public.chronicle_soundtracks;
begin
  if auth.uid() is null
     or not public.is_narrator_or_chronicle_owner(p_chronicle_id) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  v_me := public.soundtrack_my_player_id();

  select * into v_row
  from public.chronicle_soundtracks
  where chronicle_id = p_chronicle_id
  for update;

  if found and v_row.live and v_row.updated_at > now() - interval '12 hours' then
    update public.chronicle_soundtracks
      set updated_by = v_me
      where chronicle_id = p_chronicle_id
      returning * into v_row;
    return v_row;
  end if;

  -- Partida limpia: nada de capas de una banda anterior.
  delete from public.chronicle_soundtrack_layers
  where chronicle_id = p_chronicle_id;

  insert into public.chronicle_soundtracks as s
    (chronicle_id, live, playing, started_by, updated_by, started_at, updated_at)
  values
    (p_chronicle_id, true, true, v_me, v_me, now(), now())
  on conflict (chronicle_id) do update
    set live = true,
        playing = true,
        started_by = excluded.started_by,
        updated_by = excluded.updated_by,
        started_at = excluded.started_at,
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.soundtrack_launch(uuid) from public, anon;
grant execute on function public.soundtrack_launch(uuid) to authenticated;

-- Terminar la banda: live = false y se borran todas sus capas.
create or replace function public.soundtrack_end(p_chronicle_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid;
begin
  if auth.uid() is null
     or not public.is_narrator_or_chronicle_owner(p_chronicle_id) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  v_me := public.soundtrack_my_player_id();

  delete from public.chronicle_soundtrack_layers
  where chronicle_id = p_chronicle_id;

  update public.chronicle_soundtracks
    set live = false,
        updated_by = v_me
    where chronicle_id = p_chronicle_id;
end;
$$;

revoke all on function public.soundtrack_end(uuid) from public, anon;
grant execute on function public.soundtrack_end(uuid) to authenticated;

-- Reproducir una partitura (para todos o para un jugador).
create or replace function public.soundtrack_play(
  p_chronicle_id uuid,
  p_score_id uuid,
  p_target_player_id uuid default null,
  p_loop boolean default true
)
returns public.chronicle_soundtrack_layers
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid;
  v_live boolean;
  v_score public.chronicle_scores;
  v_loop boolean;
  v_row public.chronicle_soundtrack_layers;
begin
  if auth.uid() is null
     or not public.is_narrator_or_chronicle_owner(p_chronicle_id) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  v_me := public.soundtrack_my_player_id();

  -- Bloquea la fila de la banda: serializa los cambios de música.
  select s.live into v_live
  from public.chronicle_soundtracks s
  where s.chronicle_id = p_chronicle_id
  for update;

  if not coalesce(v_live, false) then
    raise exception 'soundtrack_not_live';
  end if;

  select * into v_score
  from public.chronicle_scores
  where id = p_score_id
    and chronicle_id = p_chronicle_id;

  if not found then
    raise exception 'score_not_found';
  end if;

  if p_target_player_id is not null and not exists (
    select 1
    from public.chronicle_participants cp
    where cp.chronicle_id = p_chronicle_id
      and cp.player_id = p_target_player_id
  ) then
    raise exception 'target_not_participant';
  end if;

  v_loop := case when v_score.type = 'music' then true
                 else coalesce(p_loop, true) end;

  if v_score.type = 'music' then
    -- La música nueva pisa a la anterior del mismo destino.
    delete from public.chronicle_soundtrack_layers
    where chronicle_id = p_chronicle_id
      and type = 'music'
      and target_player_id is not distinct from p_target_player_id;
  elsif v_loop then
    -- Un mismo loop no se duplica para el mismo destino.
    delete from public.chronicle_soundtrack_layers
    where chronicle_id = p_chronicle_id
      and score_id = v_score.id
      and loop = true
      and target_player_id is not distinct from p_target_player_id;
  end if;

  insert into public.chronicle_soundtrack_layers
    (chronicle_id, type, target_player_id, score_id, code, loop, cycles,
     volume, created_by)
  values
    (p_chronicle_id, v_score.type, p_target_player_id, v_score.id, v_score.code,
     v_loop, v_score.cycles, 1, v_me)
  returning * into v_row;

  -- Limpieza de "una vez" viejos.
  delete from public.chronicle_soundtrack_layers
  where chronicle_id = p_chronicle_id
    and loop = false
    and started_at < now() - interval '2 minutes';

  update public.chronicle_soundtracks
    set updated_by = v_me
    where chronicle_id = p_chronicle_id;

  return v_row;
end;
$$;

revoke all on function public.soundtrack_play(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.soundtrack_play(uuid, uuid, uuid, boolean) to authenticated;

-- ============================================================
-- 6. Realtime publication
-- ============================================================

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'chronicle_soundtracks'
    ) then
      execute 'alter publication supabase_realtime add table public.chronicle_soundtracks';
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'chronicle_soundtrack_layers'
    ) then
      execute 'alter publication supabase_realtime add table public.chronicle_soundtrack_layers';
    end if;
  end if;
end
$$;
