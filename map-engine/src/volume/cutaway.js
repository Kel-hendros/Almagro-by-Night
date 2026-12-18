import { MathUtils, Vector4 } from 'three/webgpu';
import { abs, dot, max, output, positionWorld, smoothstep, uniform, vec2, vec4 } from 'three/tsl';

// Corte continuo en coordenadas de la sala. El eje apunta desde el foco hacia
// la cámara. La superficie sube al alejarse del frente y hacia los laterales.
export function viewMask(entries,floor) {
  // axis = centro XZ y dirección horizontal. shape = inversas del largo
  // de la pendiente y el semiancho, altura mínima y desnivel hasta el techo.
  const axis=uniform(new Vector4(0,0,0,1));
  const shape=uniform(new Vector4(0,0,0,0));
  const edge=.60, spread=.42;
  const relative=positionWorld.xz.sub(axis.xy);
  const front=dot(relative,axis.zw);
  const lateral=abs(dot(relative,vec2(axis.w,axis.z.negate())));
  const back=max(0,front.mul(shape.x).oneMinus());
  const side=max(0,lateral.mul(shape.y).sub(edge).div(spread));
  const surface=shape.z.add(shape.w.mul(back.mul(back).add(side.mul(side))));
  const shelfBase=floor.level+1;
  const shelves=max(surface,shelfBase);
  const cuts=new WeakMap(), configured=new Set();
  for (const {d,meshes} of entries) {
    const furniture=d.kind==='decor';
    if (!furniture && !d.composite && !['wall','window','door'].includes(d.kind)) continue;
    for (const mesh of meshes) {
      const mat=mesh.material;
      cuts.set(mesh,furniture ? shelfBase : -Infinity);
      if (configured.has(mat)) continue;
      configured.add(mat);
      const remaining=(furniture ? shelves : surface).sub(positionWorld.y);
      const test=remaining.greaterThanEqual(0).or(shape.w.equal(0));
      // La máscara de visión de Atlas conserva la última palabra para el jugador.
      mat.maskNode=mat.maskNode ? mat.maskNode.and(test) : test;
      // Oscurecer los últimos centímetros del corte sin cambiar el alfa del
      // material ni la máscara de niebla. La pasada de sombras usa la malla entera.
      const base=mat.outputNode ?? output;
      const fade=shape.w.equal(0).select(1,smoothstep(0,.24,remaining).mul(.84).add(.16));
      mat.outputNode=vec4(base.rgb.mul(fade),base.a);
      const key=mat.customProgramCacheKey()+(furniture ? ':shelf-cut' : ':wall-cut');
      mat.customProgramCacheKey=()=>key;
    }
  }
  const height=Math.max(4,floor.highest-floor.level+.25);
  const a=axis.value, s=shape.value;
  const priorA=a.clone(),priorS=s.clone();
  let revision=0;
  function update(camera,path) {
    const {start,end}=path.sight;
    const dx=start.x-end.x,dz=start.z-end.z,length=Math.hypot(dx,dz);
    const tilt=length/Math.max(.01,start.y-floor.level);
    const open=path.first || camera.isOrthographicCamera ? 0 :
      MathUtils.smoothstep(tilt,.06,.57)*MathUtils.smoothstep(length,.06,.65);
    if (open>0) {
      a.set(end.x,end.z,dx/length,dz/length);
      const width=Math.max(1.25,start.distanceTo(end)/camera.projectionMatrix.elements[0]);
      s.set(1/Math.min(.85,length*.65),1/width,floor.level+height*(1-open)+.10*open,height);
    } else s.set(0,0,floor.level+height,0);
    if (!priorA.equals(a) || !priorS.equals(s)) {
      priorA.copy(a); priorS.copy(s);
      revision++;
    }
  }
  // El hit test y las etiquetas usan el mismo límite que los fragmentos.
  function clipped({object,point}) {
    const low=cuts.get(object);
    if (low===undefined || point.y<=low || !s.w) return false;
    const x=point.x-a.x,z=point.z-a.y;
    const back=Math.max(0,1-(x*a.z+z*a.w)*s.x);
    const side=Math.max(0,(Math.abs(x*a.w-z*a.z)*s.y-edge)/spread);
    return point.y>s.z+s.w*(back*back+side*side);
  }
  return {update,clipped,get revision(){return revision;}};
}
