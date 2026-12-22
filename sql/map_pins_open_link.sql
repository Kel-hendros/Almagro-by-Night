-- Mapa de encuentros nuevo (map-engine): abrir el enlace de la nota de una chincheta.
--
-- Solo agrega: una función nueva. No toca ni borra datos, ni cambia nada de lo que ya existe.
-- Requiere map_pins.sql y las revelaciones (revelations, revelation_players).
--
-- Con Mundo instalado, sql/world_documents.sql reemplaza esta función por una que busca fichas
-- de Mundo. No volver a aplicar este archivo después de aquel.
--
-- La nota de una chincheta puede nombrar una revelación entre corchetes dobles
-- (`[[Carta de Zarlanga]]`). Esta función busca la revelación con ese título en la crónica de la
-- escena y devuelve su id, o null si no hay ninguna o quien pregunta no puede abrirla.
--
-- Decisión de Gabriel (2026-12-08): a un jugador, abrir el enlace desde una chincheta que el
-- narrador le reveló le entrega esa revelación (una fila en revelation_players, la misma que crea
-- el narrador al entregarla a mano). Solo si la chincheta está revelada y su nota nombra de verdad
-- ese título: un jugador no puede pedir cualquier revelación por su nombre.

create or replace function public.open_map_pin_link(p_pin_id uuid, p_title text)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_player_id uuid;
  v_scene_id uuid;
  v_chronicle_id uuid;
  v_shown boolean;
  v_body text;
  v_role text;
  v_title text := lower(btrim(coalesce(p_title, '')));
  v_revelation_id uuid;
begin
  if auth.uid() is null or v_title = '' then
    return null;
  end if;

  select p.scene_id, p.shown_to_players, lower(p.body), s.chronicle_id
    into v_scene_id, v_shown, v_body, v_chronicle_id
    from public.map_pins p
    join public.map_scenes s on s.id = p.scene_id
   where p.id = p_pin_id;
  if v_scene_id is null then
    return null;
  end if;

  v_role := public.map_scene_role(v_scene_id);
  if v_role is null then
    return null;
  end if;

  select r.id into v_revelation_id
    from public.revelations r
   where r.chronicle_id = v_chronicle_id
     and lower(btrim(r.title)) = v_title
   order by r.created_at
   limit 1;
  if v_revelation_id is null or v_role = 'narrator' then
    return v_revelation_id;
  end if;

  -- Un jugador: la chincheta tiene que estar revelada y su nota nombrar ese título.
  if not v_shown
     or (strpos(v_body, '[[' || v_title || ']]') = 0 and strpos(v_body, '[[' || v_title || '|') = 0) then
    return null;
  end if;

  select id into v_player_id from public.players where user_id = auth.uid() limit 1;
  if v_player_id is null then
    return null;
  end if;

  insert into public.revelation_players (revelation_id, player_id)
  values (v_revelation_id, v_player_id)
  on conflict (revelation_id, player_id) do nothing;

  return v_revelation_id;
end;
$$;

revoke all on function public.open_map_pin_link(uuid, text) from public, anon;
grant execute on function public.open_map_pin_link(uuid, text) to authenticated;
