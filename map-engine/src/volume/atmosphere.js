import * as T from 'three/webgpu';

// Dirección del disco pintado en el panorama de Balvanera, en el marco local del ventanal.
export function atmosphere(scene,entries,exterior) {
  const opening = entries.find(e=>e.d.kind==='window');
  const moon = entries.find(e=>e.d.kind==='ambient')?.root.getObjectByProperty('isPointLight',true);
  if (!moon || !opening) return ()=>{};
  moon.removeFromParent();
  const axis = new T.Vector3((1192-1280)/264,(685-527)/264,-1).applyQuaternion(opening.root.quaternion);
  const source = new T.DirectionalLight(0x80baff,5.3);
  source.target.position.copy(opening.root.localToWorld(new T.Vector3(0,2.225,0)));
  source.position.copy(source.target.position).addScaledVector(axis,10);
  source.castShadow=true;
  source.shadow.mapSize.set(1024,1024);
  Object.assign(source.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:9.6,far:21});
  source.shadow.camera.updateProjectionMatrix();
  source.shadow.camera.layers.enableAll();
  source.shadow.normalBias=.012;
  source.shadow.bias=-.0002;
  scene.add(source,source.target);
  for (const mesh of opening.meshes) mesh.castShadow=mesh.userData.role!=='glazing';
  const bounce=entries.find(e=>e.d.kind==='fill')?.root.getObjectByProperty('isPointLight',true);
  if (bounce) {
    bounce.intensity*=.83;
    bounce.color.copy(source.color);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Partículas en el espacio del gabinete. Cada una deriva desde una posición estable.
  const motes=new T.InstancedMesh(new T.PlaneGeometry(.008,.008),
    new T.MeshBasicMaterial({color:0xffedcf,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending}),192);
  motes.frustumCulled=false;
  const transform=new T.Object3D();
  // 192 matrices caben en el bloque de 16 KiB del backend WebGL 2.
  let seed=5091;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const points=Array.from({length:motes.count},()=>new T.Vector3((random()-.5)*6,random()*3.25,random()*5.8-2.9));
  scene.add(motes);
  // Lluvia a pocos centímetros del lado exterior. Solo la ve la cámara que
  // muestra el exterior y el marco la recorta con la profundidad del escenario.
  const drops=new T.BufferAttribute(new Float32Array(94*6),3);
  const rain=new T.LineSegments(new T.BufferGeometry().setAttribute('position',drops),
    new T.LineBasicMaterial({color:0xa0c3dd,transparent:true,opacity:.24,depthWrite:false}));
  rain.frustumCulled=false;
  rain.layers.set(exterior);
  const seeds=Array.from({length:drops.count/2},()=>[random(),random(),random()]);
  opening.root.add(rain);
  const pane=new T.Matrix4().copy(opening.root.matrixWorld).invert();
  const update=(time,camera)=>{
    const t=reduced.matches?0:time*.00025;
    seeds.forEach(([x,y,s],i)=>{
      const k=(y+t*(2+s))%1;
      const dx=(x-.5)*2.43+k*.065, dy=3.45-2.4*k;
      drops.setXYZ(2*i,dx,dy,-.12);
      drops.setXYZ(2*i+1,dx-.002,dy+.025+s*.044,-.12);
    });
    drops.needsUpdate=true;
    transform.quaternion.copy(camera.quaternion);
    points.forEach(({x,y,z},i)=>{
      transform.position.set(x+.067*Math.cos(t+i),y+.1*Math.sin(t*.7+5*i),z+.08*Math.sin(t+i));
      const depth=z+3.1;
      const inBeam=Math.abs(x-.35+depth*axis.x)<1.26 && Math.abs(y-2.225+depth*axis.y)<1.2;
      transform.scale.setScalar((inBeam?1.3:.55)*(.7+.3*Math.sin(i*.57+t)));
      transform.updateMatrix();
      motes.setMatrixAt(i,transform.matrix);
    });
    motes.instanceMatrix.needsUpdate=true;
  };
  update.beam=new T.Matrix4().set(
    1,0,-88/264,0, 0,1,158/264,-2.225, 0,0,1,0, 0,0,0,1
  ).multiply(pane);
  return update;
}
