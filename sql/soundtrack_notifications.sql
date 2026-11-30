-- Banda de sonido en vivo
-- Extiende chronicle_notifications con el tipo 'soundtrack'.
-- Lista de partida: la vigente mas reciente (sql/chronicle_messages.sql,
-- sql/system_notifications.sql): dice_roll, revelation, session_start,
-- session_end, player_joined, system, muestra, sms.
-- Aplicar a mano en el SQL Editor de Supabase.

ALTER TABLE public.chronicle_notifications
  DROP CONSTRAINT IF EXISTS chronicle_notifications_type_check;

ALTER TABLE public.chronicle_notifications
  ADD CONSTRAINT chronicle_notifications_type_check
  CHECK (type IN (
    'dice_roll', 'revelation', 'session_start',
    'session_end', 'player_joined', 'system', 'muestra', 'sms',
    'soundtrack'
  ));
