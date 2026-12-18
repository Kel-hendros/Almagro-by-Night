import assert from 'node:assert/strict';
import * as T from '../../map-engine/node_modules/three/build/three.webgpu.js';
import {aperture,atmosphere,beamMatrix} from '../../map-engine/src/volume/atmosphere.js';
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
air.update(0,camera,p=>p.x<3);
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
