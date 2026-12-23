-- Después de map_grid_scale.sql. Solo los escenarios con paquete de Blender tienen cámara 3D.
alter table public.map_scenes add column if not exists volume jsonb;

-- Las posiciones del paquete se guardan a 100 unidades de Atlas por metro de Blender.
-- Inicializar una sola vez al vincular el escenario. Una actualización del manifiesto
-- o un cambio de cámara no debe restablecer el ajuste que guardó el narrador.
create or replace function public.init_map_volume_grid()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.volume->>'format' = 'babn.room/1' and
     (tg_op = 'INSERT' or old.volume->>'format' is distinct from 'babn.room/1') then
    new.grid_size := 100;
    new.grid_meters_per_cell := 1;
  end if;
  return new;
end;
$$;
revoke all on function public.init_map_volume_grid() from public, anon, authenticated;
drop trigger if exists init_map_volume_grid on public.map_scenes;
create trigger init_map_volume_grid before insert or update of volume
  on public.map_scenes for each row execute function public.init_map_volume_grid();

-- La primera prueba de Blender usaba 50 unidades por medio metro.
update public.map_scenes set grid_size=100, grid_meters_per_cell=1
where volume->>'format' = 'babn.room/1' and grid_size=50 and grid_meters_per_cell=0.5;

notify pgrst, 'reload schema';
