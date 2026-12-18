import assert from 'node:assert/strict';
import * as T from '../../map-engine/node_modules/three/build/three.webgpu.js';
import {aperture,atmosphere,beamMatrix} from '../../map-engine/src/volume/atmosphere.js';
import {openGround} from '../../map-engine/src/volume/rain.js';
import {layout,validatePackage} from '../../map-engine/src/volume/layout.js';

globalThis.matchMedia=()=>({matches:false});
function entry(kind,x,z,yaw=0) {
  const root=new T.Group();
  const mesh=new T.Mesh(new T.BoxGeometry(2,2,.1));
  mesh.position.y=1.5;
  mesh.userData.role='glazing';
  root.add(mesh);
  root.position.set(x,0,z);
  root.rotation.y=yaw;
  root.updateMatrixWorld();
  return {d:{kind},root,meshes:[mesh]};
}
const a=entry('window',2,-4), b=entry('window',4,0,-Math.PI/2);
const back=entry('window',2,4,Math.PI), inner=entry('window',0,0);
inner.d.indoor=true;
b.root.scale.set(1.4,.7,1);
b.root.updateMatrixWorld();
const settings={moonPower:3,moonDirection:[1,1,-1],moonColor:'#6699ff',skyColor:'#ffffff',
  groundColor:'#dddddd',haze:1,beamDepth:6,rain:1,dust:0};
const axis=new T.Vector3(...settings.moonDirection).normalize();
for (const w of [a,b]) {
  const pane=aperture(w), matrix=beamMatrix(pane,axis);
  const p=w.root.localToWorld(pane.center.clone()).addScaledVector(axis,-2).applyMatrix4(matrix);
  assert(Math.hypot(p.x,p.y)<1e-6 && p.z>0);
}
assert.equal(beamMatrix(aperture(back),axis),null);
const scene=new T.Scene(), floor=layout([entry('floor',0,0)]);
const air=atmosphere(scene,[a,b,back,inner],2,floor,settings);
assert.equal(air.beams.length,2);
assert.equal(scene.children.filter(o=>o.isDirectionalLight).length,1);
const camera=new T.PerspectiveCamera();
camera.layers.enable(2);
const rain={kind:'rain',density:.4,direction:90,speed:.5};
air.update(0,camera,p=>p.x<3,1,rain);
assert(a.root.children[1].visible && !b.root.children[1].visible);
assert(back.root.children[1].visible);
assert.equal(inner.root.children.length,1);
assert(!a.meshes[0].castShadow);
const dark=new T.Scene(),dry=entry('window',1,1);
assert.equal(atmosphere(dark,[dry],2,floor,{...settings,rain:0,moonPower:0}).beams.length,0);
assert.equal(dry.root.children.length,1);
assert.equal(dark.children.length,0);
const data={room:{format:'babn.room/1',ambient:1,instances:[{id:'1',asset:'x',matrix:new T.Matrix4().toArray()}]},
  models:{x:'a'.repeat(64)+'.glb'},catalog:{x:{kind:'window'}}};
validatePackage(data,[0,0]);
data.room.atmosphere=settings;
validatePackage(data,[0,0]);
data.room.atmosphere={...settings,moonDirection:[0,0,0]};
assert.throws(()=>validatePackage(data,[0,0]),/Ambientación/);
console.log('OK ventanas opuestas, escala, lluvia, luz compartida, interior, clima seco y validación');

// Atlas manda incluso si el manifiesto indicaba lluvia.
air.update(100,camera,()=>true,1,null);
assert(!a.root.children[1].visible);
const ground=entry('floor',0,0);
ground.meshes[0].geometry=new T.BoxGeometry(10,.1,10);
ground.meshes[0].position.y=-.05;
const roof=entry('ceiling',0,0);
roof.meshes[0].geometry=new T.BoxGeometry(6,.2,6);
roof.meshes[0].position.y=3;
const glass=entry('window',0,-3);
const outsideFloor=layout([ground,roof]);
const areas=openGround([roof],outsideFloor);
assert.equal(areas.reduce((n,a)=>n+(a.right-a.x)*(a.bottom-a.z),0),64);
assert(areas.every(a=>a.right<=-3 || a.x>=3 || a.bottom<=-3 || a.z>=3));
const yard=new T.Scene();
const climate=atmosphere(yard,[ground,roof,glass],2,outsideFloor,{...settings,moonPower:0,rain:0});
climate.update(0,camera,()=>true,1,null);
assert.equal(yard.children.length,0);
climate.update(10,camera,()=>true,1,rain);
assert.equal(glass.root.children.length,1,'sin doble cortina sobre la ventana');
assert.equal(yard.children.length,1);
const drops=yard.children[0];
assert(drops.isLineSegments && drops.visible && drops.layers.isEnabled(2));
const n=drops.geometry.drawRange.count;
assert(n>0 && n%2===0);
climate.update(30,camera,()=>true,1,{...rain,density:1,direction:270});
assert(drops.geometry.drawRange.count>n);
assert.equal(yard.children.length,1);
for (const weather of [null,{...rain,kind:'snow'},{...rain,density:0}]) {
  climate.update(50,camera,()=>true,1,weather);
  assert(!drops.visible);
}
climate.update(80,camera,()=>true,0,rain);
assert(!drops.visible);
ground.d.indoor=true;
assert.deepEqual(openGround([ground],outsideFloor),[]);
console.log('OK lluvia de Atlas, patio con techo parcial, ventana sin duplicar, densidad y despejado');
