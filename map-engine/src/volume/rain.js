import * as T from 'three/webgpu';
import { attribute, cameraPosition, color, float, fract, hash, length, positionGeometry, positionWorld, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';

// Los techos y pisos son tramos rectangulares del mismo nivel. Partirlos una
// vez al cargar conserva patios y aleros sin consultar colisiones de Atlas.
function subtract(area,roof) {
  const {x,z,right,bottom}=area;
  const l=Math.max(x,roof.min.x),r=Math.min(right,roof.max.x);
  const t=Math.max(z,roof.min.z),b=Math.min(bottom,roof.max.z);
  if (l>=r || t>=b) return [area];
  const rest=[];
  if (x<l) rest.push({x,z,right:l,bottom});
  if (r<right) rest.push({x:r,z,right,bottom});
  if (z<t) rest.push({x:l,z,right:r,bottom:t});
  if (b<bottom) rest.push({x:l,z:b,right:r,bottom});
  return rest;
}

export function openGround(entries,floor) {
  let areas=floor.sections.map(({min,max})=>({x:min.x,z:min.z,right:max.x,bottom:max.z}));
  for (const {d,meshes,root} of entries) {
    if (d.kind==='ceiling') {
      for (const mesh of meshes) {
        const roof=new T.Box3().setFromObject(mesh);
        if (roof.max.y>floor.level) areas=areas.flatMap(a=>subtract(a,roof));
      }
    } else if (d.kind==='floor' && (d.indoor || d.composite)) {
      const box=new T.Box3().setFromObject(root);
      areas=areas.flatMap(a=>subtract(a,box));
    }
  }
  return areas.filter(a=>a.right-a.x>.01 && a.bottom-a.z>.01);
}

// Una línea por gota. Las dos puntas comparten fase y semilla. La GPU
// renueva su origen al completar cada caída, sin reinstanciar la geometría.
export function outdoorRain(scene,areas,level,layer,random,ink) {
  const sizes=areas.map(a=>(a.right-a.x)*(a.bottom-a.z));
  const total=sizes.reduce((a,b)=>a+b,0);
  if (!total) return null;
  const count=Math.min(6144,Math.ceil(12*total));
  const pos=[],params=[],regions=[];
  for (let i=0;i<count;i++) {
    let choice=random()*total;
    const a=areas[sizes.findIndex(s=>(choice-=s)<=0)];
    const phase=random(),rate=.78+.45*random(),streak=.08+.105*random();
    for (const tail of [0,streak]) {
      pos.push(a.x,level,a.z);
      regions.push(a.right-a.x,a.bottom-a.z);
      params.push(phase,rate,tail,i*997);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('region',new T.Float32BufferAttribute(regions,2));
  geometry.setAttribute('rainDrop',new T.Float32BufferAttribute(params,4));
  const clock=uniform(0),alpha=uniform(0),wind=uniform(new T.Vector2()),drift=uniform(new T.Vector2());
  const drop=attribute('rainDrop','vec4'),span=attribute('region','vec2');
  const cycle=clock.mul(drop.y).add(drop.x);
  const seed=cycle.floor().add(drop.w);
  const origin=vec2(hash(seed),hash(seed.add(45671)));
  // Envolver el centro en su propio tramo. Recortar la cola en vez de unir
  // extremos opuestos de la cuadra cuando sopla el viento.
  const head=fract(origin.add(drift.div(span))).mul(span);
  const offset=head.sub(wind.mul(drop.z).div(drop.y.mul(8))).clamp(vec2(0),span);
  const y=float(1).sub(fract(cycle)).mul(8).add(drop.z);
  const material=new T.NodeMaterial();
  material.transparent=true;
  material.depthWrite=false;
  material.positionNode=positionGeometry.add(vec3(offset.x,y,offset.y));
  const distance=length(positionWorld.sub(cameraPosition));
  const fade=smoothstep(.35,1.5,distance).mul(smoothstep(10,24,distance).oneMinus());
  material.fragmentNode=vec4(color(0xadcde8),fade.mul(alpha).mul(ink ?? 1));
  const lines=new T.LineSegments(geometry,material);
  lines.frustumCulled=false;
  lines.layers.set(layer);
  lines.visible=false;
  scene.add(lines);
  return (t,weight,density,x,z)=>{
    drift.value.addScaledVector(wind.value,Math.min(.1,Math.max(0,t-clock.value)));
    clock.value=t;
    wind.value.set(x,z);
    alpha.value=.27*weight;
    lines.visible=weight>0 && density>0;
    geometry.setDrawRange(0,2*Math.round(count*density));
  };
}
