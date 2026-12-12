-- Mapa de encuentros nuevo (map-engine): lo que faltaba guardar de un muro y de una luz.
--
-- Solo agrega columnas a map_walls y map_lights. No toca ni borra datos: las filas que ya están
-- quedan como eran (sin sentido, sin trabar, prendidas). Requiere map_walls_lights.sql.

alter table public.map_walls
  -- Solo puertas: el narrador la trabó.
  add column if not exists locked boolean not null default false,
  -- Solo puertas: es secreta; los jugadores la ven como un muro.
  add column if not exists secret boolean not null default false,
  -- De qué lado deja pasar la luz, mirando del primer extremo al segundo. Sin dato, frena de los dos.
  add column if not exists direction text check (direction in ('left', 'right')),
  -- Las paredes previas siguen frenando el paso. En una puerta manda is_open.
  add column if not exists passable boolean not null default false,
  -- Sin dato frena vista y luz. 'movement' permite ambas. El paso se controla aparte.
  add column if not exists blocks text check (blocks in ('sight', 'light', 'movement')),
  -- Un muro bajo: la vista y la luz pasan el primero y se frenan en el segundo.
  add column if not exists limited boolean not null default false,
  -- Con qué otros muros se dibujó de un tirón.
  add column if not exists chain_id text,
  -- En un muro del modo salas: de qué lado queda el piso de la sala.
  add column if not exists floor text check (floor in ('left', 'right'));

alter table public.map_lights
  -- El narrador la apagó.
  add column if not exists hidden boolean not null default false,
  -- Hacia dónde apunta una luz con haz, en grados: 0 es arriba, 90 a la derecha.
  add column if not exists rotation double precision,
  -- Ancho del haz, en grados. Sin dato, alumbra para todos lados.
  add column if not exists angle double precision check (angle > 0 and angle <= 360),
  -- Ancho, en grados, de la parte del haz que alumbra del todo.
  add column if not exists inner_angle double precision check (inner_angle >= 0 and inner_angle <= 360),
  -- Qué es la luz para el narrador: elige su marca en el mapa.
  add column if not exists kind text check (kind in ('candle', 'torch', 'lantern', 'magical', 'darkness', 'custom')),
  -- De qué luz predefinida se hizo.
  add column if not exists preset text,
  -- Tamaño de la llama, en celdas.
  add column if not exists source_radius double precision check (source_radius >= 0),
  -- Es una fuente de oscuridad mágica.
  add column if not exists darkness boolean not null default false,
  -- Quién gana donde se cruzan una luz y una oscuridad.
  add column if not exists priority double precision,
  -- Alumbra solo mientras la luz ambiente de la escena no pase de este nivel (0 a 1).
  add column if not exists active_below_ambient double precision
    check (active_below_ambient >= 0 and active_below_ambient <= 1);
