import * as T from 'three/webgpu';

// Los volúmenes antiguos pueden contener sólo utilería. El importador de mapas
// completos exige pisos, pero el visor admite también esos paquetes parciales.
export function validatePackage(data,origin) {
  const { room, catalog, models } = data ?? {};
  if (room?.format!=='babn.room/1' || !Array.isArray(room.instances) || !room.instances.length)
    throw Error('Sala 3D vacía');
  if (!Array.isArray(origin) || origin.length!==2 || !origin.every(Number.isFinite) ||
      !Number.isFinite(room.ambient) || room.ambient<0) throw Error('Origen o ambiente 3D inválido');
  if (room.atmosphere!==undefined) {
    const a=room.atmosphere;
    if (!a || !['moonColor','skyColor','groundColor'].every(k=>/^#[0-9a-f]{6}$/i.test(a[k])) ||
        !['rain','dust','haze','moonPower','beamDepth'].every(k=>Number.isFinite(a[k]) && a[k]>=0 && a[k]<=100) ||
        a.beamDepth<=.2 || !Array.isArray(a.moonDirection) || a.moonDirection.length!==3 ||
        !a.moonDirection.every(Number.isFinite) || a.moonDirection[1]<=0)
      throw Error('Ambientación 3D inválida');
  }
  const ids=new Set();
  for (const {id,asset,matrix,overrides} of room.instances) {
    if (!id || ids.has(id)) throw Error('Instancia 3D sin ID o repetida: '+id);
    ids.add(id);
    if (!catalog?.[asset]?.kind || !/^[a-f0-9]{64}\.glb$/.test(models?.[asset]))
      throw Error('Falta el modelo 3D de '+asset);
    if (!Array.isArray(matrix) || matrix.length!==16 || !matrix.every(Number.isFinite) ||
        matrix.slice(12).join(',')!=='0,0,0,1' || !new T.Matrix4().set(...matrix).determinant())
      throw Error('Transformación 3D inválida: '+id);
    if ((overrides?.kind ?? catalog[asset].kind)==='door' &&
        !Number.isFinite(overrides?.angle ?? catalog[asset].angle)) throw Error('Puerta sin ángulo: '+id);
  }
}

// Una sección por pieza rectangular del piso. No se deducen reglas de
// movimiento de la geometría. Los huecos no extienden la grilla ni el zoom.
const contains=(b,p)=>p.x>=b.min.x && p.x<=b.max.x && p.z>=b.min.z && p.z<=b.max.z;
export function layout(entries) {
  const bounds=new T.Box3(), sections=[], tallDecor=new Set();
  let top=-Infinity, highest=0;
  for (const entry of entries) {
    const {kind,composite}=entry.d;
    if (kind==='exterior') continue;
    const box=new T.Box3().setFromObject(entry.root);
    if (box.isEmpty()) continue;
    highest=Math.max(highest,box.max.y);
    if (kind==='decor' && box.max.y-box.min.y>1.5) tallDecor.add(entry);
    if (kind!=='floor' && kind!=='rug') continue;
    // Una pieza compuesta puede incluir sus muros hasta el techo.
    top=Math.max(top,composite ? entry.root.position.y : box.max.y);
    if (kind==='floor') {
      sections.push(box);
      bounds.union(box);
    }
  }
  return {
    bounds,sections,tallDecor,highest,level:Number.isFinite(top) ? top+.003 : 0,
    contains:p=>sections.some(b=>contains(b,p)),
    clamp(p) {
      let distance=Infinity,x=p.x,z=p.z;
      for (const box of sections) {
        const a=T.MathUtils.clamp(p.x,box.min.x,box.max.x);
        const b=T.MathUtils.clamp(p.z,box.min.z,box.max.z);
        const d=(p.x-a)**2+(p.z-b)**2;
        if (d<distance) { distance=d;x=a;z=b; }
      }
      p.x=x; p.z=z;
    },
  };
}
