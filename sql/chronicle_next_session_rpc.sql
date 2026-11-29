-- ============================================================
-- RPC: set_chronicle_next_session
-- Permite a cualquier narrador de la crónica (o a su creador)
-- cambiar la fecha de la próxima partida. La política de UPDATE
-- de chronicles solo deja editar al creador, así que esta función
-- (security definer) hace el cambio de solo ese campo, tras
-- comprobar el permiso. Pasar null borra la fecha.
--
-- Aplicar ANTES de desplegar el cambio del MCP y de la app.
-- No modifica ninguna política.
-- ============================================================

begin;

create or replace function public.set_chronicle_next_session(
  p_chronicle_id uuid,
  p_next_session timestamptz
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid       uuid := auth.uid();
  v_player_id uuid;
  v_allowed   boolean;
  v_result    timestamptz;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión.' using errcode = '42501';
  end if;

  select id into v_player_id from public.players where user_id = v_uid;

  select exists (
    select 1
      from public.chronicle_participants cp
     where cp.chronicle_id = p_chronicle_id
       and cp.player_id = v_player_id
       and cp.role = 'narrator'
  ) or exists (
    select 1
      from public.chronicles c
     where c.id = p_chronicle_id
       and c.creator_id = v_player_id
  ) into v_allowed;

  if not coalesce(v_allowed, false) then
    raise exception 'Solo un narrador de la crónica puede cambiar la próxima partida.'
      using errcode = '42501';
  end if;

  update public.chronicles
     set next_session = p_next_session
   where id = p_chronicle_id
  returning next_session into v_result;

  if not found then
    raise exception 'La crónica no existe.';
  end if;

  return v_result;
end;
$$;

revoke all on function public.set_chronicle_next_session(uuid, timestamptz) from public, anon;
grant execute on function public.set_chronicle_next_session(uuid, timestamptz) to authenticated;

commit;
