-- Mapa de encuentros nuevo (map-engine): el token de un personaje sigue la foto de su ficha.
--
-- Solo agrega: una función y un trigger nuevos. No toca ni borra datos, ni cambia nada de lo
-- que ya existe. Requiere map_scenes.sql (la tabla map_tokens).
--
-- Al sumar un personaje al mapa, su token se queda con la foto que tenía la ficha. Con esto,
-- cuando la foto de la ficha cambia (o se le pone una por primera vez), los tokens de esa ficha
-- en todos los mapas pasan a tener la nueva; como el mapa recibe en vivo los cambios de los
-- tokens, se ve enseguida en todas las pantallas. Corre con los permisos del dueño de la
-- función: quien cambia la foto de su ficha no puede editar los tokens él mismo.

create or replace function public.map_tokens_follow_avatar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.map_tokens
    set image_url = new.avatar_url
    where character_sheet_id = new.id
      and image_url is distinct from new.avatar_url;
  return new;
end;
$$;

drop trigger if exists map_tokens_follow_avatar on public.character_sheets;
create trigger map_tokens_follow_avatar
  after update of avatar_url on public.character_sheets
  for each row
  when (old.avatar_url is distinct from new.avatar_url)
  execute function public.map_tokens_follow_avatar();
