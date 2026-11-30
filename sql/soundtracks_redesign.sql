-- ============================================================
-- Banda de sonido — rediseño del narrador
-- Requiere: sql/soundtracks.sql ya aplicado.
--
-- Qué cambia:
--   * Cada sonido tiene su propia pausa (columna `paused`).
--   * Un solo sonido por canal (música / efecto / yeite) y por destino
--     (todos, o un jugador): elegir otro pisa al anterior.
--   * Prender o apagar la transmisión NO borra lo elegido: lo deja en pausa.
--   * Se puede dejar elegido con la transmisión apagada (siempre en pausa).
--   * "Una vez / loop" es de la reproducción: ya no se fuerza loop en la música.
--   * La pausa general (`chronicle_soundtracks.playing`) deja de usarse; la
--     columna queda y siempre vale true.
--
-- Se puede correr más de una vez.
-- ============================================================

alter table public.chronicle_soundtrack_layers
  add column if not exists paused boolean not null default false;

-- ------------------------------------------------------------
-- Prender la transmisión. No suena nada solo: todo queda en pausa.
-- ------------------------------------------------------------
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

  -- Ya está prendida y vigente (< 12 h): solo se refresca.
  if found and v_row.live and v_row.updated_at > now() - interval '12 hours' then
    update public.chronicle_soundtracks
      set updated_by = v_me
      where chronicle_id = p_chronicle_id
      returning * into v_row;
    return v_row;
  end if;

  update public.chronicle_soundtrack_layers
    set paused = true
    where chronicle_id = p_chronicle_id
      and paused = false;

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

-- ------------------------------------------------------------
-- Apagar la transmisión. Lo elegido queda elegido, en pausa.
-- ------------------------------------------------------------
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

  update public.chronicle_soundtrack_layers
    set paused = true
    where chronicle_id = p_chronicle_id
      and paused = false;

  update public.chronicle_soundtracks
    set live = false,
        playing = true,
        updated_by = v_me
    where chronicle_id = p_chronicle_id;
end;
$$;

revoke all on function public.soundtrack_end(uuid) from public, anon;
grant execute on function public.soundtrack_end(uuid) to authenticated;

-- ------------------------------------------------------------
-- Elegir una partitura para un canal (para todos o para un jugador).
-- p_paused = true: queda elegida sin sonar (el "+").
-- Con la transmisión apagada siempre queda en pausa.
-- ------------------------------------------------------------
drop function if exists public.soundtrack_play(uuid, uuid, uuid, boolean);

create or replace function public.soundtrack_play(
  p_chronicle_id uuid,
  p_score_id uuid,
  p_target_player_id uuid default null,
  p_loop boolean default true,
  p_paused boolean default false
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
  v_row public.chronicle_soundtrack_layers;
begin
  if auth.uid() is null
     or not public.is_narrator_or_chronicle_owner(p_chronicle_id) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  v_me := public.soundtrack_my_player_id();

  -- La fila de la banda serializa los cambios; se crea apagada si no existe.
  insert into public.chronicle_soundtracks (chronicle_id, live, playing, updated_by)
  values (p_chronicle_id, false, true, v_me)
  on conflict (chronicle_id) do nothing;

  select s.live and s.updated_at > now() - interval '12 hours' into v_live
  from public.chronicle_soundtracks s
  where s.chronicle_id = p_chronicle_id
  for update;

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

  -- Un sonido por canal y destino: el nuevo pisa al anterior.
  delete from public.chronicle_soundtrack_layers
  where chronicle_id = p_chronicle_id
    and type = v_score.type
    and target_player_id is not distinct from p_target_player_id;

  insert into public.chronicle_soundtrack_layers
    (chronicle_id, type, target_player_id, score_id, code, loop, cycles,
     volume, paused, created_by)
  values
    (p_chronicle_id, v_score.type, p_target_player_id, v_score.id, v_score.code,
     coalesce(p_loop, true), v_score.cycles, 1,
     coalesce(p_paused, false) or not coalesce(v_live, false), v_me)
  returning * into v_row;

  -- Mantiene vigente la transmisión mientras se la usa.
  if coalesce(v_live, false) then
    update public.chronicle_soundtracks
      set updated_by = v_me
      where chronicle_id = p_chronicle_id;
  end if;

  return v_row;
end;
$$;

revoke all on function public.soundtrack_play(uuid, uuid, uuid, boolean, boolean) from public, anon;
grant execute on function public.soundtrack_play(uuid, uuid, uuid, boolean, boolean) to authenticated;

-- ------------------------------------------------------------
-- Play / pausa y una vez / loop de un sonido ya elegido.
-- Al darle play (o cambiar el modo mientras suena) arranca desde el principio.
-- ------------------------------------------------------------
create or replace function public.soundtrack_update_layer(
  p_layer_id uuid,
  p_paused boolean default null,
  p_loop boolean default null
)
returns public.chronicle_soundtrack_layers
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid;
  v_live boolean;
  v_chronicle uuid;
  v_old_paused boolean;
  v_old_loop boolean;
  v_row public.chronicle_soundtrack_layers;
  v_paused boolean;
  v_loop boolean;
begin
  -- A variables sueltas: "loop" es palabra clave de PL/pgSQL y no se puede
  -- leer como campo de un registro.
  select l.chronicle_id, l.paused, l."loop"
    into v_chronicle, v_old_paused, v_old_loop
  from public.chronicle_soundtrack_layers l
  where l.id = p_layer_id;

  if not found then
    raise exception 'layer_not_found';
  end if;

  if auth.uid() is null
     or not public.is_narrator_or_chronicle_owner(v_chronicle) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  v_me := public.soundtrack_my_player_id();

  select s.live and s.updated_at > now() - interval '12 hours' into v_live
  from public.chronicle_soundtracks s
  where s.chronicle_id = v_chronicle
  for update;

  v_paused := coalesce(p_paused, v_old_paused);
  v_loop := coalesce(p_loop, v_old_loop);

  if not v_paused and not coalesce(v_live, false) then
    raise exception 'soundtrack_not_live';
  end if;

  update public.chronicle_soundtrack_layers
    set paused = v_paused,
        "loop" = v_loop,
        started_at = case
          -- Darle play (aunque ya figurara sin pausa: un "una vez" que terminó)
          -- o cambiar el modo mientras suena.
          when not v_paused and (p_paused is not null or v_loop is distinct from v_old_loop)
            then now()
          else started_at
        end
    where id = p_layer_id
    returning * into v_row;

  if coalesce(v_live, false) then
    update public.chronicle_soundtracks
      set updated_by = v_me
      where chronicle_id = v_chronicle;
  end if;

  return v_row;
end;
$$;

revoke all on function public.soundtrack_update_layer(uuid, boolean, boolean) from public, anon;
grant execute on function public.soundtrack_update_layer(uuid, boolean, boolean) to authenticated;
