import { MathUtils, Vector4 } from 'three/webgpu';
import { abs, clamp, dot, length, max, min, output, positionWorld, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';

// El ancho se mide en el mundo, independiente del encuadre.
export function viewMask(entries,floor) {
  // axis = foco XZ y dirección horizontal hacia la cámara.
  // tube = avance, desnivel, altura del foco y radio del recorte.
  const axis=uniform(new Vector4(0,0,0,1));
  const tube=uniform(new Vector4(1,0,0,0));
  const relative=positionWorld.xz.sub(axis.xy);
  const front=dot(relative,axis.zw);
  const lateral=abs(dot(relative,vec2(axis.w,axis.z.negate())));
  // Cilindro desde el foco hasta la cámara.
  // En la sección vertical, tube.xy es el segmento (avance, desnivel).
  // Prolongar el corte hacia arriba evita dejar estantes suspendidos.
  const along=clamp(front.div(tube.x),0,1);
  const y=min(positionWorld.y.sub(tube.z),along.mul(tube.y));
  const point=vec2(front,y);
  const t=clamp(dot(point,tube.xy).div(dot(tube.xy,tube.xy)),0,1);
  const distance=length(vec3(point.sub(tube.xy.mul(t)),lateral));
  // La tapa vertical pasa por delante del foco, incluso al inclinar la
  // cámara. La franja oscura termina en el foco y nunca alcanza el fondo.
  const cap=.03, fadeWidth=.12;
  const stop=front.mul(fadeWidth/cap).negate().add(fadeWidth);
  const section=max(stop,distance.sub(tube.w));
  const cuts=new WeakMap(), configured=new Map(), variants=new Map();
  for (const entry of entries) {
    const {d,meshes}=entry;
    const furniture=d.kind==='decor';
    if (!furniture && !d.composite && !['wall','window','door'].includes(d.kind)) continue;
    const lowFurniture=furniture && !floor.tallDecor?.has(entry);
    const low=floor.level+(lowFurniture ? 1 : .10);
    for (const mesh of meshes) {
      cuts.set(mesh,low);
      // Separar variantes antes de aplicar la máscara. clone() también
      // copiaría el corte de la primera instancia si ya estuviera aplicado.
      const mat=mesh.material;
      if (configured.has(mat) && configured.get(mat)!==low) {
        if (!variants.has(mat)) variants.set(mat,mat.clone());
        mesh.material=variants.get(mat);
      }
      configured.set(mesh.material,low);
    }
  }
  for (const [mat,low] of configured) {
    const lowFurniture=low===floor.level+1;
    const remaining=max(section,positionWorld.y.negate().add(low));
    const test=remaining.greaterThanEqual(0).or(tube.w.equal(0));
    // La máscara de visión de Atlas conserva la última palabra para el jugador.
    mat.maskNode=mat.maskNode ? mat.maskNode.and(test) : test;
    // Oscurecer los últimos centímetros del corte sin cambiar el alfa del
    // material ni la máscara de niebla. La pasada de sombras usa la malla entera.
    const base=mat.outputNode ?? output;
    const fade=tube.w.equal(0).select(1,smoothstep(0,fadeWidth,remaining).mul(.84).add(.16));
    mat.outputNode=vec4(base.rgb.mul(fade),base.a);
    const key=mat.customProgramCacheKey()+(lowFurniture ? ':low-cut' : ':wall-cut');
    mat.customProgramCacheKey=()=>key;
  }
  const a=axis.value, c=tube.value;
  const priorA=a.clone(),priorC=c.clone();
  let revision=0;
  function update(camera,path,scale=1) {
    const {start,end}=path.sight;
    const dx=start.x-end.x,dz=start.z-end.z,length=Math.hypot(dx,dz);
    const tilt=length/Math.max(.01,start.y-floor.level);
    const open=path.first || camera.isOrthographicCamera ? 0 :
      MathUtils.smoothstep(tilt,.06,.57)*MathUtils.smoothstep(length,.06,.65);
    if (open>0) {
      a.set(end.x,end.z,dx/length,dz/length);
      // Apuntar cerca del pedestal. El recorte ya se extiende hacia arriba.
      const focusY=Math.min(end.y,floor.level+.50*scale);
      const radius=MathUtils.clamp(.95*scale,.65,1.65);
      c.set(length,start.y-focusY,focusY,radius*MathUtils.smoothstep(open,0,.8));
    } else c.w=0;
    if (!priorA.equals(a) || !priorC.equals(c)) {
      priorA.copy(a); priorC.copy(c);
      revision++;
    }
  }
  // El hit test y las etiquetas usan el mismo límite que los fragmentos.
  function clipped({object,point}) {
    const low=cuts.get(object);
    if (low===undefined || point.y<=low || !c.w) return false;
    const x=point.x-a.x,z=point.z-a.y;
    const front=x*a.z+z*a.w,lateral=Math.abs(x*a.w-z*a.z);
    if (front<=cap) return false;
    const y=Math.min(point.y-c.z,MathUtils.clamp(front/c.x,0,1)*c.y);
    const t=MathUtils.clamp((front*c.x+y*c.y)/(c.x*c.x+c.y*c.y),0,1);
    return (front-t*c.x)**2+(y-t*c.y)**2+lateral*lateral<c.w*c.w;
  }
  return {update,clipped,get revision(){return revision;}};
}
