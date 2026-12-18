-- Solo las escenas con un paquete de Blender tienen cámara 3D.
alter table public.map_scenes add column if not exists volume jsonb;
notify pgrst, 'reload schema';
