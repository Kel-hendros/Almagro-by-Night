import assert from 'node:assert/strict';
import * as T from '../../map-engine/node_modules/three/build/three.webgpu.js';
import {aperture,atmosphere,beamMatrix} from '../../map-engine/src/volume/atmosphere.js';
import {daylight,daylightAt,isSky} from '../../map-engine/src/volume/daylight.js';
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
const moonless=atmosphere(dark,[dry],2,floor,{...settings,rain:0,moonPower:0});
assert.equal(moonless.source.intensity,0);
assert.equal(dry.root.children.length,1);
// Con luna apagada la misma fuente sigue disponible para el sol.
const morning=daylight([dry],floor,moonless,new T.HemisphereLight());
morning.update({enabled:true,ambient:1},null);
assert(moonless.source.intensity>0);
assert.equal(dark.children.filter(o=>o.isDirectionalLight).length,1);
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
assert(!yard.children.some(o=>o.isLineSegments));
climate.update(10,camera,()=>true,1,rain);
assert.equal(glass.root.children.length,1,'sin doble cortina sobre la ventana');
assert.equal(yard.children.filter(o=>o.isLineSegments).length,1);
const drops=yard.children.find(o=>o.isLineSegments);
assert(drops.isLineSegments && drops.visible && drops.layers.isEnabled(2));
const n=drops.geometry.drawRange.count;
assert(n>0 && n%2===0);
climate.update(30,camera,()=>true,1,{...rain,density:1,direction:270});
assert(drops.geometry.drawRange.count>n);
assert.equal(yard.children.filter(o=>o.isLineSegments).length,1);
for (const weather of [null,{...rain,kind:'snow'},{...rain,density:0}]) {
  climate.update(50,camera,()=>true,1,weather);
  assert(!drops.visible);
}
climate.update(80,camera,()=>true,0,rain);
assert(!drops.visible);
ground.d.indoor=true;
assert.deepEqual(openGround([ground],outsideFloor),[]);
console.log('OK lluvia de Atlas, patio con techo parcial, ventana sin duplicar, densidad y despejado');

const sun=air.source,fill=new T.HemisphereLight(0xaabbcc,0xccbbaa,1.2);
const cycle=daylight([a,b,back,inner],floor,air,fill);
const set=(ambient,ambientColor,weather=null)=>cycle.update({enabled:true,ambient,ambientColor},weather);
assert.equal(daylightAt(0).light,0);
assert.equal(daylightAt(.15).twilight,0);
assert.equal(daylightAt(.5).twilight,1);
assert.equal(daylightAt(.5).day,0);
assert.equal(daylightAt(1).day,1);
assert(daylightAt(.75).day>0 && daylightAt(.75).day<1);
set(.15);
assert.equal(sun.intensity,settings.moonPower);
const night=sun.position.clone(),nightColor=sun.color.clone();
assert(!set(.15));
set(.5);
const sunset=sun.position.clone();
set(1);
assert(sun.intensity>settings.moonPower && !sun.color.equals(nightColor));
assert(sun.position.y>night.y && night.y>sunset.y);
const axisDay=sun.position.clone().sub(sun.target.position).normalize();
for (const {matrix,pane} of air.beams) {
  const p=pane.world.clone().addScaledVector(axisDay,-1.5).applyMatrix4(matrix);
  assert(Math.hypot(p.x,p.y)<1e-6 && p.z>0);
}
const clear=sun.intensity;
set(1,'#ff0000',rain);
assert(sun.intensity<clear && sun.intensity>0);
assert(fill.color.r>0 && fill.color.g===0 && fill.groundColor.b===0);
set(0);
assert.equal(fill.intensity,0);
assert.equal(sun.intensity,0);
set(.15);
assert(sun.position.distanceTo(night)<1e-8 && sun.color.equals(nightColor));
assert.equal(scene.children.filter(o=>o.isDirectionalLight).length,1);
const dome=new T.Mesh(new T.SphereGeometry(20));
assert(isSky(dome,outsideFloor.bounds));
dome.userData.role='rooftops';
assert(!isSky(dome,outsideFloor.bounds));
assert(!isSky(new T.Mesh(new T.BoxGeometry(100,4,100)),outsideFloor.bounds));
assert(isSky(Object.assign(new T.Mesh(),{userData:{role:'sky'}}),outsideFloor.bounds));
console.log('OK cielo, color ambiental, lluvia, trayectoria, sombras y haces de las ventanas');
