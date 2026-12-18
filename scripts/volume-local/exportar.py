"""Blender -b mapa.blend -P exportar.py. Colecciones instanciadas y reglas explícitas."""
from pathlib import Path
from mathutils import Matrix
import bpy,hashlib,json,math,re,tempfile,zipfile
root=Path(bpy.data.filepath).parent
lib=root/'biblioteca'
base=json.loads((lib/'base.json').read_text()) if (lib/'base.json').exists() else {}
scene=bpy.context.scene
if not re.fullmatch(r'[\w-]+',scene['roomId']):raise ValueError('roomId inválido')
basis=Matrix.Rotation(-math.pi/2,4,'X')
catalog={};models={};assets={};keys={};instances=[];walls=[];lights=[]
def publish(c):
 key=c['assetId']
 if key in keys:
  if keys[key]!=c:raise ValueError('Clave de biblioteca duplicada '+key)
  return key
 keys[key]=c
 if 'libraryFile' in c:
  file=c['libraryFile']
  if not re.fullmatch(r'[a-f0-9]{64}\.glb',file) or base['models'][key]!=file:raise ValueError('Referencia obsoleta '+key)
  blob=(lib/file).read_bytes()
  info=base['catalog'][key]
  if hashlib.sha256(blob).hexdigest()+'.glb'!=file:raise ValueError('Contenido modificado '+key)
 else:
  tmp=bpy.data.scenes.new('GLB');tmp.collection.children.link(c)
  try:
   bpy.context.window.scene=tmp
   with tempfile.TemporaryDirectory() as work:
    out=Path(work)/'modelo.glb'
    bpy.ops.export_scene.gltf(filepath=str(out),use_active_scene=True,export_format='GLB',export_lights=False,
      export_extras=True,export_apply=True,export_animations=False,export_yup=True)
    blob=out.read_bytes()
  finally:
   bpy.context.window.scene=scene
   bpy.data.scenes.remove(tmp)
  file=hashlib.sha256(blob).hexdigest()+'.glb'
  info={'name':c.name,'kind':c['kind'],'light':c['kind'] not in ('floor','exterior')}
  if 'angle' in c:info['angle']=c['angle']
  if c.get('indoor'):info['indoor']=True
 assets[file]=blob;models[key]=file;catalog[key]=info
 return key
for o in sorted(scene.objects,key=lambda x:x.name):
 if o.type=='CAMERA':continue
 kind=o.get('rule')
 # Las colecciones ocultas no participan en el grafo evaluado.
 if o.parent or o.constraints:raise ValueError('Usá una instancia independiente: '+o.name)
 x,y,z=[round(a,4) for a in o.matrix_basis.translation]
 if kind=='light':
  lights.append(dict(x=x,z=-y,elevation=z,color=o['color'],dim=o['dim'],power=o['power']))
 elif kind in ('door','solid','window'):
  X,Y=o['end']
  walls.append(dict(type='solid' if kind=='window' else kind,blocks='movement' if kind=='window' else None,start=[x,-y],end=[X,-Y],elevation=z,height=o['height'],bind=o.get('bind'),open=bool(o.get('open'))))
  if kind=='door' and o.get('locked'):walls[-1]['locked']=True
 elif o.instance_collection:
  key=publish(o.instance_collection)
  matrix=basis@o.matrix_basis@basis.inverted()
  instances.append(dict(id=o['babn_id'],asset=key,matrix=[round(n,6) for row in matrix for n in row]))
 else:raise ValueError('Objeto sin función: '+o.name)
room=dict(format='babn.room/1',id=scene['roomId'],name=scene.name,ambient=scene['ambient'],instances=instances)
# El vector apunta hacia el astro en coordenadas de Blender.
if any(k in scene for k in ('moonDirection','moonPower','moonColor','skyColor','groundColor','dust','rain','haze','beamDepth')):
 x,y,z=scene.get('moonDirection',(0,1,1))
 room['atmosphere']=dict(moonDirection=[x,z,-y],moonPower=scene.get('moonPower',0),
   moonColor=scene.get('moonColor','#80baff'),skyColor=scene.get('skyColor','#c6e6ff'),
   groundColor=scene.get('groundColor','#c19783'),rain=scene.get('rain',0),
   dust=scene.get('dust',0),haze=scene.get('haze',0),beamDepth=scene.get('beamDepth',6))
def encode(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
manifest=encode(dict(room=room,catalog=catalog,models=models))
name=hashlib.sha256(manifest).hexdigest()+'.json'
assets[name]=manifest
assets['atlas.json']=encode(dict(manifest=name,origin=list(scene['origin']),ambient=scene['atlasAmbient'],walls=walls,lights=lights))
with zipfile.ZipFile(root/(scene['roomId']+'.babn3d'),'w') as archive:
 for f,blob in sorted(assets.items()):archive.writestr(zipfile.ZipInfo(f),blob,compress_type=zipfile.ZIP_DEFLATED)
print(name,len(instances),'instancias',len(models),'modelos',len(walls),'tramos',len(lights),'luces')
