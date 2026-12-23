import * as T from 'three/webgpu';
import { windVector } from '../atlas/pixi/weather/weatherMotion.ts';
import { openGround, outdoorRain } from './rain.js';

// La cara exterior apunta a -Z en el marco local de cada abertura.
// Obtener el hueco antes de aplicar la escala y rotación de la instancia.
export function aperture(entry) {
  const inverse=entry.root.matrixWorld.clone().invert(), box=new T.Box3();
  const panes=entry.meshes.filter(m=>m.userData.role==='glazing');
  for (const mesh of panes.length ? panes : entry.meshes) {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    box.union(mesh.geometry.boundingBox.clone().applyMatrix4(
      new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)));
  }
  const size=box.getSize(new T.Vector3());
  if (!(size.x>0 && size.y>0)) return null;
  return {root:entry.root,center:box.getCenter(new T.Vector3()),size,inverse};
}

// Coordenadas normalizadas del rayo en el plano de la ventana. Una luna
// común al mapa sólo proyecta haces por las fachadas que miran hacia ella.
export function beamMatrix({center,size,inverse},axis) {
  const d=axis.clone().transformDirection(inverse);
  if (d.z>=-.01) return null;
  const w=2/size.x,h=2/size.y;
  return new T.Matrix4().set(
    w,0,-w*d.x/d.z,0, 0,h,-h*d.y/d.z,0,
    0,0,1/Math.hypot(...[2,6,10].map(i=>inverse.elements[i])),0, 0,0,0,1
  ).multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z)).multiply(inverse);
}

function directional(scene,floor,axis,settings) {
  const source=new T.DirectionalLight(settings.moonColor,settings.moonPower);
  const bounds=floor.bounds.clone();
  bounds.max.y=Math.max(bounds.max.y,floor.highest);
  const radius=bounds.getBoundingSphere(new T.Sphere()).radius+.5;
  bounds.getCenter(source.target.position);
  source.position.copy(source.target.position).addScaledVector(axis,2*radius);
  source.castShadow=true;
  source.shadow.mapSize.set(1024,1024);
  Object.assign(source.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:3*radius});
  source.shadow.camera.updateProjectionMatrix();
  source.shadow.camera.layers.enableAll();
  source.shadow.normalBias=.012;
  source.shadow.bias=-.0002;
  scene.add(source,source.target);
  return source;
}

function rainfall(pane,layer,random) {
  const {center,size,root}=pane;
  const n=T.MathUtils.clamp(Math.round(size.x*size.y*40),1,384);
  const drops=new T.BufferAttribute(new Float32Array(n*6),3);
  const rain=new T.LineSegments(new T.BufferGeometry().setAttribute('position',drops),
    new T.LineBasicMaterial({color:0xa0c3dd,transparent:true,opacity:.24,depthWrite:false}));
  rain.frustumCulled=false;
  rain.layers.set(layer);
  root.add(rain);
  const seeds=Array.from({length:n},()=>[random(),random(),random()]);
  const local=new T.Vector3();
  const right=new T.Vector3(1,0,0).transformDirection(root.matrixWorld);
  let drift=0,previous=0;
  return (t,camera,weight,density,x,z)=>{
    const speed=(right.x*x+right.z*z)/size.x;
    drift=(drift+speed*Math.min(.1,Math.max(0,t-previous))+1)%1;
    previous=t;
    rain.material.opacity=.24*weight;
    rain.visible=density>0 && weight>0 && pane.visible && local.copy(camera.position).applyMatrix4(pane.inverse).z>center.z;
    if (!rain.visible || !camera.layers.isEnabled(layer)) return;
    const count=Math.round(n*density);
    rain.geometry.setDrawRange(0,2*count);
    for (let i=0;i<count;i++) {
      const [u,y,s]=seeds[i];
      const k=(y+t*(1.7+s))%1;
      const dx=center.x+((u+drift)%1-.5)*size.x*.94, dy=center.y+(.5-k)*size.y*.94;
      const z=center.z-size.z/2-.07;
      drops.setXYZ(2*i,dx,dy,z);
      drops.setXYZ(2*i+1,dx-speed*size.x*.009,dy+Math.min(size.y*.03,.025+s*.044),z);
    }
    drops.needsUpdate=true;
  };
}

function dust(scene,floor,amount,random) {
  const areas=floor.sections.map(b=>(b.max.x-b.min.x)*(b.max.z-b.min.z));
  const total=areas.reduce((a,b)=>a+b,0);
  if (!total || !amount) return ()=>{};
  const count=Math.min(192,Math.ceil(total*5*amount));
  const motes=new T.InstancedMesh(new T.PlaneGeometry(.008,.008),
    new T.MeshBasicMaterial({color:0xffedcf,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending}),count);
  motes.frustumCulled=false;
  scene.add(motes);
  const transform=new T.Object3D();
  const points=Array.from({length:count},()=>{
    let pick=random()*total;
    const box=floor.sections[areas.findIndex(a=>(pick-=a)<0)];
    return new T.Vector3(T.MathUtils.lerp(box.min.x,box.max.x,random()),
      floor.level+random()*Math.min(3.5,Math.max(1,floor.highest-floor.level)),
      T.MathUtils.lerp(box.min.z,box.max.z,random()));
  });
  return (t,camera,visible)=>{
    transform.quaternion.copy(camera.quaternion);
    let index=0;
    points.forEach(({x,y,z},i)=>{
      const p=transform.position.set(x+.067*Math.cos(t+i),y+.1*Math.sin(t*.7+5*i),z+.08*Math.sin(t+i));
      if (!visible(p)) return;
      transform.scale.setScalar(.7+.3*Math.sin(i*.57+t));
      transform.updateMatrix();
      motes.setMatrixAt(index++,transform.matrix);
    });
    motes.count=index;
    motes.instanceMatrix.needsUpdate=true;
  };
}

export function atmosphere(scene,entries,layer,floor,options,ink) {
  const panes=[];
  for (const entry of entries) {
    if (entry.d.kind!=='window') continue;
    for (const mesh of entry.meshes) mesh.castShadow=mesh.userData.role!=='glazing';
    if (entry.d.indoor) continue;
    const pane=aperture(entry);
    if (pane) panes.push(pane);
  }
  // Compatibilidad con paquetes anteriores que señalaban la luna con un foco.
  const legacy=options==null && panes.length && entries.some(e=>e.d.kind==='ambient' && e.root.getObjectByProperty('isPointLight',true));
  const settings=options ?? (legacy ?
    {moonDirection:[-1/3,.5985,-1],moonPower:5.3,moonColor:'#80baff',rain:1,dust:1,haze:1,beamDepth:6.2} :
    {moonPower:0,rain:0,dust:0,haze:0});
  const beams=[],windows=[];
  let seed=5091;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const axis=new T.Vector3(0,.6,-1).normalize();
  const areas=legacy ? [] : openGround(entries,floor);
  let source;
  if ((settings.moonPower>0 || panes.length || areas.length) && !floor.bounds.isEmpty()) {
    if (settings.moonDirection) axis.fromArray(settings.moonDirection).normalize();
    else if (panes.length) axis.transformDirection(panes[0].root.matrixWorld);
    for (const e of entries) {
      if (settings.moonPower>0 && e.d.kind==='ambient') for (const light of e.root.getObjectsByProperty('isPointLight',true)) light.removeFromParent();
      if (legacy && e.d.kind==='fill') for (const light of e.root.getObjectsByProperty('isPointLight',true)) {
        light.intensity*=.83;
        light.color.set(settings.moonColor);
      }
    }
    source=directional(scene,floor,axis,settings);
  }
  let outside,showers;
  for (const pane of panes) {
    pane.world=pane.root.localToWorld(pane.center.clone());
    pane.visible=true;
    // Si hay calle detrás del vidrio se ven las mismas gotas desde ambos lados.
    const p=pane.root.localToWorld(pane.center.clone().setZ(pane.center.z-pane.size.z/2-.25));
    if (!areas.some(a=>p.x>=a.x && p.x<=a.right && p.z>=a.z && p.z<=a.bottom))
      windows.push(pane);
    const matrix=settings.haze && axis.lengthSq() ? beamMatrix(pane,axis) : null;
    if (matrix) beams.push({matrix,pane});
  }
  const drift=dust(scene,floor,settings.dust,random);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function redirect(direction) {
    for (const beam of beams) beam.matrix=beamMatrix(beam.pane,direction);
  }
  return {beams,settings,source,axis,redirect,update(time,camera,visible,weight=1,weather) {
    const t=reduced.matches?0:time*.00025;
    for (const pane of panes) pane.visible=visible(pane.world);
    const density=weather?.kind==='rain' ? weather.density : 0;
    if (density && !showers) {
      showers=windows.map(pane=>rainfall(pane,layer,random));
      outside=outdoorRain(scene,areas,floor.level,layer,random,ink);
    }
    if (showers) {
      const wind=density ? windVector(weather.direction) : {x:0,y:0};
      const speed=density ? weather.speed*3.6 : 0;
      outside?.(t*4,weight,density,wind.x*speed,wind.y*speed);
      for (const shower of showers) shower(t*4,camera,weight,density,wind.x*speed,wind.y*speed);
    }
    drift(t,camera,visible);
  }};
}
