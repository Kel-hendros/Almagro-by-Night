-- Mapa de encuentros nuevo (map-engine): cuánto se mueve un token por turno.
--
-- Solo agrega: tres columnas nuevas en map_tokens (vacías para los tokens que ya existen, que
-- quedan como están), dos funciones con sus triggers y una función de lectura. No toca ni borra
-- datos de las fichas ni de los mapas, ni cambia permisos. Requiere map_scenes.sql (map_tokens).
--
-- La regla (V20: Destreza y daño) vive en la ficha, que guarda sus velocidades en
-- `character_sheets.data -> 'movement' -> 'speeds'` ([{ "name": "Caminar", "speed": 7 }, …], en
-- metros por turno). Acá esas velocidades se copian al token de la ficha, como ya se hace con su
-- foto (map_tokens_follow_avatar.sql): quien mira el mapa las recibe con el token, en vivo, sin
-- tener que poder leer la ficha de otro. Corren con los permisos del dueño de la función: quien
-- guarda su ficha no puede editar los tokens él mismo.

alter table public.map_tokens
  -- Las velocidades que calculó su ficha. Sin dato: un token sin ficha, o una ficha que todavía no las guardó.
  add column if not exists speeds jsonb check (speeds is null or jsonb_typeof(speeds) = 'array'),
  -- Velocidad escrita a mano por el narrador, en metros (`speed` de Atlas): pasa por encima de la de la ficha.
  add column if not exists speed real check (speed is null or speed > 0),
  -- Con cuál de las velocidades de su ficha se mueve, por su nombre (`speedKind` de Atlas). Sin dato, con la primera.
  add column if not exists speed_kind text;

-- Las velocidades que dice una ficha; null si no dice ninguna o no es una lista (así nunca rompe el guardado de la ficha).
create or replace function public.map_sheet_speeds(sheet_data jsonb)
returns jsonb
language sql
immutable
as $$
  select case when jsonb_typeof(sheet_data -> 'movement' -> 'speeds') = 'array' then sheet_data -> 'movement' -> 'speeds' end;
$$;

-- Cuando cambian las velocidades de una ficha (se lastimó, subió su Destreza), sus tokens las toman.
create or replace function public.map_tokens_follow_sheet_speeds()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.map_tokens
    set speeds = public.map_sheet_speeds(new.data)
    where character_sheet_id = new.id
      and speeds is distinct from public.map_sheet_speeds(new.data);
  return new;
end;
$$;

drop trigger if exists map_tokens_follow_sheet_speeds on public.character_sheets;
create trigger map_tokens_follow_sheet_speeds
  after update of data on public.character_sheets
  for each row
  when ((old.data -> 'movement') is distinct from (new.data -> 'movement'))
  execute function public.map_tokens_follow_sheet_speeds();

-- Un token que se suma al mapa (o que pasa a ser de otra ficha) arranca con las velocidades de su ficha.
create or replace function public.map_tokens_take_sheet_speeds()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.speeds := (select public.map_sheet_speeds(data) from public.character_sheets where id = new.character_sheet_id);
  return new;
end;
$$;

drop trigger if exists map_tokens_take_sheet_speeds on public.map_tokens;
create trigger map_tokens_take_sheet_speeds
  before insert or update of character_sheet_id on public.map_tokens
  for each row
  execute function public.map_tokens_take_sheet_speeds();

-- Los tokens que ya están en un mapa toman las velocidades de las fichas que ya las guardaron.
update public.map_tokens token
  set speeds = public.map_sheet_speeds(sheet.data)
  from public.character_sheets sheet
  where sheet.id = token.character_sheet_id
    and public.map_sheet_speeds(sheet.data) is not null
    and token.speeds is distinct from public.map_sheet_speeds(sheet.data);
