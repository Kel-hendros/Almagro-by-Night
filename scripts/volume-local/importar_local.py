"""Validar un paquete autocontenido. --crear inserta sólo un encuentro nuevo en el Docker local de pruebas."""
import argparse,base64,hashlib,json,math,re,struct,subprocess,urllib.request as http,uuid,zipfile
from pathlib import Path
def check(ok,message):
 if not ok:raise ValueError(message)
def validate(filename):
 with zipfile.ZipFile(filename) as arc:
  check(len(arc.namelist())==len(set(arc.namelist())) and sum(f.file_size for f in arc.infolist())<=150000000,'Paquete duplicado o demasiado grande')
  rules=json.loads(arc.read('atlas.json'))
  def read(name,ext):
   blob=arc.read(name)
   check(hashlib.sha256(blob).hexdigest()+ext==name,'Hash incorrecto '+name)
   return blob
  key=rules['manifest'];files={key:read(key,'.json')}
  data=json.loads(files[key]);room=data['room'];cat=data['catalog']
  check(room['format']=='babn.room/1' and 0<=rules['ambient']<=1 and 0<=room['ambient']<100,'Formato o ambiente')
  check(len(rules['origin'])==2 and all(math.isfinite(x) for x in rules['origin']),'Origen')
  if 'atmosphere' in room:
   a=room['atmosphere']
   for k in ('moonColor','skyColor','groundColor'):check(re.fullmatch('#[a-fA-F0-9]{6}',a[k]),'Color '+k)
   for k in ('rain','dust','haze','moonPower','beamDepth'):
    check(type(a[k]) in (float,int) and 0<=a[k]<=100,'Intensidad '+k)
   d=a['moonDirection']
   check(len(d)==3 and all(type(x) in (float,int) and math.isfinite(x) for x in d) and d[1]>0 and a['beamDepth']>.2,'Dirección o alcance')
  used=set();doors={};floors=0
  for k,file in data['models'].items():
   b=files[file]=read(file,'.glb')
   magic,ver,n,h,chunk=struct.unpack_from('<4sIII4s',b)
   check(magic==b'glTF' and ver==2 and n==len(b) and chunk==b'JSON','GLB inválido '+k)
   gltf=json.loads(b[20:20+h])
   check(not any('uri' in item for group in ('buffers','images') for item in gltf.get(group,[])),'GLB externo')
   if cat[k]['kind']=='door':
    check(sum(o.get('extras',{}).get('role')=='leaf' for o in gltf['nodes'])==1 and math.isfinite(cat[k]['angle']),'Bisagra '+k)
  for i in room['instances']:
   uid=i['id'];m=i['matrix'];k=i['asset']
   check(uid and uid not in used and k in data['models'],'ID repetido o modelo ausente')
   check(len(m)==16 and all(math.isfinite(x) for x in m) and m[12:]==[0,0,0,1],'Matriz '+uid)
   det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8])
   check(abs(det)>1e-9,'Escala nula '+uid)
   used.add(uid)
   if cat[k]['kind']=='door':doors[uid]=(m[3],m[11])
   if cat[k]['kind']=='floor':floors+=1
  check(floors>0,'Falta piso')
  ox,oy=rules['origin']
  def checkPoint(x,z):
   check(0<=ox+x*100<=3000 and 0<=oy+z*100<=2000,'Fuera del lienzo local')
  for wall in rules['walls']:
   check(wall['type'] in ['solid','door'] and wall['height']>0 and wall['start']!=wall['end'],'Tramo inválido')
   check(wall.get('blocks') is None or (wall['type']=='solid' and wall['blocks']=='movement'),'Bloqueo inválido')
   locked=wall.get('locked',False)
   check(isinstance(locked,bool) and (not locked or (wall['type']=='door' and wall['open'] is False)),'Solo las puertas cerradas admiten llave')
   for p in (wall['start'],wall['end']):checkPoint(*p)
   if wall['type']=='door':
    check(wall['bind'] in doors,'Puerta sin instancia o repetida')
    hinge=doors.pop(wall['bind'])
    check(min(math.dist(hinge,wall[p]) for p in ('start','end'))<=.35,'La puerta no coincide con el muro de Atlas')
  check(not doors,'Hay hojas sin vincular')
  for light in rules['lights']:
   checkPoint(light['x'],light['z'])
   check(re.fullmatch('#[a-fA-F0-9]{6}',light['color']) and light['dim']>0 and light['power']>=0,'Luz inválida')
  print(room['name'],len(used),'instancias,',len(files)-1,'GLB,',floors,'pisos. Validación OK')
  return room,rules,files
def local(sql):
 return subprocess.check_output(['docker','exec','-i','supabase_db_localdb','psql','-XqAt','-v','ON_ERROR_STOP=1','-U','postgres','-d','postgres'],input=sql,text=True).strip()
def create(args,room,rules,files):
 cfg=json.loads(subprocess.check_output(['supabase','status','--workdir',args.supabase,'-o','json'],stderr=subprocess.DEVNULL))
 check(cfg['API_URL']=='http://127.0.0.1:54321','Solo Docker local')
 folder=args.biblioteca
 check(re.fullmatch('[a-z0-9_-]+',folder),'Carpeta')
 key=cfg['SERVICE_ROLE_KEY']
 existing=set(local("select name from storage.objects where bucket_id='encounter-assets'").splitlines())
 new=0
 for f,blob in files.items():
  ref=folder+'/'+f
  if ref in existing:continue
  typ='application/json' if f.endswith('.json') else 'model/gltf-binary'
  req=http.Request(cfg['API_URL']+'/storage/v1/object/encounter-assets/'+ref,data=blob,headers={'Authorization':'Bearer '+key,'apikey':key,'Content-Type':typ})
  with http.urlopen(req) as response:check(response.status in [200,201],'Carga fallida')
  new+=1
 print('Archivos nuevos',new,'reutilizados',len(files)-new)
 # La base recibe un único JSON como datos, sin interpolar nombres en SQL.
 # Blender sólo propone la lluvia inicial. Después manda el clima de Atlas.
 rain=room.get('atmosphere',{}).get('rain',0)
 weather=dict(kind='rain',direction=135,speed=.3,density=min(1,rain/2.5)) if rain else None
 payload=base64.b64encode(json.dumps(dict(weather=weather,name=room['name'],cid=str(args.crear),folder=folder,**rules),allow_nan=False).encode()).decode()
 sql=Path(__file__).with_name('importar.sql').read_text().replace('PAYLOAD_BASE64',payload)
 sid=local(sql).splitlines()[-1]
 print('Escena',uuid.UUID(sid),'crónica',args.crear)
if __name__=='__main__':
 p=argparse.ArgumentParser()
 p.add_argument('archivo');p.add_argument('--crear',type=uuid.UUID);p.add_argument('--biblioteca',default='atlas')
 p.add_argument('--supabase',default=str(Path(__file__).parent/'localdb'))
 args=p.parse_args()
 room,rules,files=validate(args.archivo)
 if args.crear:create(args,room,rules,files)
