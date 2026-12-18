import assert from 'node:assert/strict';
import { feather, visibility } from '../../map-engine/src/volume/visibility.js';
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
assert.equal(camera.update(frame,eye,1,1/60).near,.025);
console.log('OK máscara, materiales y precisión de profundidad en el zoom');
