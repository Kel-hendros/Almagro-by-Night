-- Mapa de encuentros nuevo (map-engine): cómo ve un token, la luz que lleva, si está oculto y su placa de nombre.
--
-- Solo agrega: cuatro columnas nuevas en map_tokens, cada una con un valor de fábrica que deja a
-- los tokens que ya existen como están hoy. No toca ni borra datos, ni cambia permisos: las filas
-- de map_tokens las sigue editando solo el narrador (un jugador mueve su token con move_map_token,
-- que no toca estas columnas). Requiere map_scenes.sql (la tabla map_tokens).
--
-- Son los campos del token de Atlas (`BaseToken`): `vision`, `light`, `isHidden` y `showNameplate`.

alter table public.map_tokens
  -- Cómo ve (`TokenVision` de Atlas: { enabled, range?, angle?, senses? }, distancias en metros).
  -- Sin dato, ve si representa una ficha, como hasta ahora.
  add column if not exists vision jsonb check (vision is null or jsonb_typeof(vision) = 'object'),
  -- La luz que lleva (`LightEmission` de Atlas, alcances en metros): se mueve con él. Sin dato, no lleva.
  add column if not exists light jsonb check (light is null or jsonb_typeof(light) = 'object'),
  -- El narrador lo ocultó: el mapa no se lo muestra a los jugadores.
  add column if not exists hidden boolean not null default false,
  -- Se muestra su nombre debajo.
  add column if not exists show_nameplate boolean not null default false;
