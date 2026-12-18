import { Vector2 } from '../../map-engine/node_modules/three/build/three.webgpu.js';
import assert from 'node:assert/strict';
import { feather, visibility } from '../../map-engine/src/volume/visibility.js';
import { viewMask } from '../../map-engine/src/volume/cutaway.js';
import { pick } from '../../map-engine/src/volume/controls.js';
import { cameraPath } from '../../map-engine/src/volume/camera.js';

// El margen del marco y la penumbra del suelo son independientes. El filtro
// no expande el recorte que decide qué fragmentos pasan al render.
for (const [w,h] of [[1,1],[31,13],[13,31]]) {
  const pixels=new Uint8Array(w*h*4);
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const k=4*(j*w+i);
    pixels[k]=i+j>=w/2 ? 255 : 0;
    pixels[k+1]=255;
  }
  const initial=pixels.slice();
  feather(pixels,new Uint16Array(pixels.length),w,h);
  for (let k=0;k<pixels.length;k+=4) {
    assert.equal(pixels[k],initial[k]);
    assert.equal(pixels[k+1],255);
    assert.equal(pixels[k+3],255);
  }
  if (w>1) {
    const row=Array.from({length:w},(_,i)=>pixels[i*4+2]);
    assert.deepEqual(row,[...row].sort((a,b)=>a-b));
    assert(row.filter(n=>n>128 && n<255).length>=2);
  }
}

const entries=['wall','floor','rug'].map(kind=>({
  d:{kind},meshes:[{material:{customProgramCacheKey:()=>'standard'}}],
}));
const bounds={isEmpty:()=>false,min:{x:-8,z:-6},max:{x:8,z:2}};
const sight=visibility(entries,bounds,[1500,1000],100);
const [wall,ground,rug]=entries.map(e=>e.meshes[0].material.customProgramCacheKey());
assert.notEqual(wall,ground);
assert.equal(ground,rug);
sight.dispose();

// Recorrer la transición completa. Cerca de la planta el piso y una
// incrustación un milímetro más arriba deben ocupar distintas profundidades.
globalThis.matchMedia=()=>({matches:true});
const camera=cameraPath({},[1500,1000],100,{highest:4},.028);
const frame={width:1324,height:780,center:{x:1500,y:850},zoom:.744,player:true,state:{tokens:{}}};
const eye={id:'pj',x:1450,y:1125};
assert(camera.update(frame,eye,1,1/60).isOrthographicCamera);
for (let step=1;step<=1051;step++) {
  camera.zoom(-1);
  const c=camera.update(frame,eye,1,1/60);
  assert(camera.exterior>=0 && camera.exterior<=1);
  if(step<360) assert.equal(camera.exterior,0);
  if(step>700) assert.equal(camera.exterior,1);
  const {near,far}=c;
  assert(near>0 && far>near);
  if (c.position.y>10) {
    const down=Math.sin(-c.rotation.x);
    const depth=y=>(c.position.y-y)/down;
    assert(near<depth(7) && far>depth(0));
    const normalized=d=>far/(far-near)*(1-near/d);
    const steps=(normalized(depth(0))-normalized(depth(.001)))*2**24;
    assert(steps>=1,'Profundidad insuficiente al acercarse en el paso '+step);
  }
}
assert(camera.first);
assert.equal(camera.exterior,1);
assert.equal(camera.update(frame,eye,1,1/60).near,.025);
console.log('OK máscara, materiales y precisión de profundidad en el zoom');

// Un único muro largo cruza el encuadre. Con la misma cámara y sin ficha
// seleccionada se conserva el zócalo, el extremo lateral y todo el fondo.
const entry=kind=>{
  const mesh={isMesh:true,material:{customProgramCacheKey:()=>kind}};
  return {d:{kind},meshes:[mesh],root:{traverseVisible:visit=>visit(mesh)}};
};
const wallEntry=entry('wall'), door=entry('door'), shelf=entry('decor'), tile=entry('floor');
const desk=entry('decor');
const twin=entry('decor');
shelf.meshes[0].material.clone=function(){
  assert.equal(this.maskNode,undefined,'La copia heredaría el recorte de otra altura');
  return {...this};
};
desk.meshes[0].material=twin.meshes[0].material=shelf.meshes[0].material;
const mask=viewMask([wallEntry,door,shelf,desk,twin,tile],{level:0,highest:4,tallDecor:new Set([shelf])});
assert.notEqual(desk.meshes[0].material,shelf.meshes[0].material);
assert.equal(desk.meshes[0].material,twin.meshes[0].material);
const path={first:false,sight:camera.sight};
const {start,end}=path.sight;
start.set(0,3,4);
end.set(0,1,0);
const lens={projectionMatrix:{elements:[1]}};
mask.update(lens,path);
const cut=(e,x,y,z)=>mask.clipped({object:e.meshes[0],point:{x,y,z}});
assert(cut(wallEntry,0,2,1));
assert(cut(door,0,2,1));
assert(!cut(wallEntry,0,.08,1));
assert(!cut(wallEntry,5,2,1));
assert(!cut(wallEntry,0,2,-1));
assert(!cut(tile,0,2,1));
// Ni el ancho del encuadre ni la distancia de cámara deben vaciar los
// laterales. El mismo límite se aplica a la pared y a los muebles.
for (const x of [-1,1]) {
  assert(!cut(shelf,x,3,1));
  assert(!cut(wallEntry,x,2,2));
  assert(cut(shelf,x*.9,3,1));
}
start.set(0,9,12);
mask.update({projectionMatrix:{elements:[.45]}},path);
assert(!cut(wallEntry,1,2,2));
assert(!cut(shelf,-1,3,1));
assert(cut(shelf,.9,3,1));
start.set(0,3,4);
mask.update(lens,path);
// El centro permanece despejado hasta la base del retrato.
assert(cut(shelf,.48,.25,.04));
assert(cut(shelf,.48,2.4,.04));
assert(!cut(shelf,.48,.08,.04));
assert(!cut(shelf,1.25,1.6,0));
assert(!cut(desk,.48,.95,.04));
assert(cut(shelf,0,2,1));
assert(!cut(shelf,0,2,-1));
// La tapa protege incluso los estantes altos pegados a la espalda de la
// ficha. Antes el extremo esférico los cortaba hasta casi un metro atrás.
for (const z of [-.8,-.25,-.001,0,.02]) {
  for (const y of [.25,1,2.4,3.5]) {
    assert(!cut(shelf,.15,y,z));
    assert(!cut(wallEntry,0,y,z));
  }
}
assert(cut(shelf,.15,2.4,.08));
const rev=mask.revision;
mask.update(lens,path);
assert.equal(mask.revision,rev);
// El raycast atraviesa solo la parte efectivamente recortada.
const portrait=entry('portrait');
const people=new Map([['pj',portrait.root]]);
const ray={intersectObjects:()=>[
  {object:door.meshes[0],point:{x:0,y:2,z:1}},
  {object:portrait.meshes[0],point:{x:0,y:1,z:0}},
]};
door.doorId='cerrada';
assert.equal(pick(ray,[door],people,mask).target.id,'pj');
start.set(0,3,-4);
mask.update(lens,path);
assert(!cut(shelf,.15,2.4,.08));
assert(cut(shelf,.15,2.4,-.08));
start.set(4,3,0);
mask.update(lens,path);
assert(mask.revision>rev);
assert(!cut(wallEntry,0,2,1));
assert(cut(wallEntry,1,2,0));
assert(!cut(wallEntry,1,2,1));
assert(!cut(shelf,1,3,-1));
assert(!cut(shelf,-.08,2.4,.15));
assert(cut(shelf,.08,2.4,.15));
assert.equal(pick(ray,[door],people,mask).target.door,'cerrada');
path.first=true;
mask.update(lens,path);
assert(!cut(wallEntry,1,2,0));
assert(!cut(shelf,.04,.25,.48));
path.first=false;
mask.update({isOrthographicCamera:true},path);
assert(!cut(wallEntry,1,2,0));
assert(!cut(shelf,.04,.25,.48));
console.log('OK máscara, cilindro de cámara, muebles altos, giro, clics, planta y primera persona');

// El narrador puede llegar fuera de la mesa caminando. Si vuelve al plano,
// la ciudad se atenúa sin dejar el foco en el vacío.
const edgeFloor={highest:4,sections:[{}],contains:p=>p.z>=-2,clamp:p=>{p.z=Math.max(-2,p.z)}};
const free=cameraPath({centerFloor(){}},[1500,1000],100,edgeFloor,0);
const table={...frame,center:{x:1500,y:1000},player:false};
free.update(table,null,1,1/60);
free.zoom(-1050,new Vector2());
free.update(table,null,1,1/60);
free.keys.add('KeyW');
for(let i=0;i<25;i++) free.update(table,null,1,.1);
assert(free.sight.end.z < -5);
assert.equal(free.exterior,1);
free.zoom(90);
free.update(table,null,1,1/60);
assert.equal(free.sight.end.z,-2);
let opacity=free.exterior;
for (let j=0;j<80;j++) {
  free.zoom(10);
  free.update(table,null,1,1/60);
  assert(free.exterior<=opacity && opacity-free.exterior<.1);
  opacity=free.exterior;
}
assert.equal(opacity,0);
console.log('OK transición de la calle a cenital y recuperación del plano desde el exterior');
