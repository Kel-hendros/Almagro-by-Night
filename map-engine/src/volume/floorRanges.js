import * as T from 'three/webgpu';
import { abs, fwidth, length, max, mix, positionWorld, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

// Un solo dibujo por alcance sobre las piezas de piso, recortado por la
// misma máscara de visión que la grilla. Los radios vienen en metros de juego.
export function floorRanges(scene,sections,level,[ox,oy],unit,ink) {
  const pool=[];
  let geometry;
  function create() {
    if (!geometry) {
      const points=[];
      for (const {min:a,max:b} of sections) {
        points.push(a.x,level,a.z, a.x,level,b.z, b.x,level,b.z,
                    a.x,level,a.z, b.x,level,b.z, b.x,level,a.z);
      }
      geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    }
    const center=uniform(new T.Vector2()), outer=uniform(1), free=uniform(0), silence=uniform(0);
    const distance=length(positionWorld.xz.sub(center));
    const pixel=max(fwidth(distance),.0001);
    const edge=r=>smoothstep(.45,1.75,abs(distance.sub(r)).div(pixel)).oneMinus();
    const inside=r=>smoothstep(0,1,distance.sub(r).div(pixel)).oneMinus();
    const green=vec3(.14,.86,.44), orange=vec3(.94,.39,.08), blue=vec3(.3,.68,1);
    const split=inside(free);
    const tint=mix(mix(orange,green,split),blue,silence);
    const border=max(edge(outer),edge(free).mul(free.greaterThan(0).select(1,0)));
    const opacity=border.mul(.76).add(inside(outer).mul(mix(.12,.055,silence)));
    const material=new T.NodeMaterial();
    material.transparent=true;
    material.depthWrite=false;
    material.fragmentNode=vec4(tint,opacity.mul(ink ?? 1));
    const mesh=new T.Mesh(geometry,material);
    mesh.renderOrder=2;
    scene.add(mesh);
    return {mesh,center,outer,free,silence};
  }
  return (frame,people,scale)=>{
    let count=0;
    if (frame && sections.length) for (const read of frame.ranges) {
      const area=read();
      if (!area || !(area.radius>0)) continue;
      const root=people.get(area.tokenId);
      if (!root?.visible || (frame.player && frame.state.tokens[area.tokenId]?.hidden)) continue;
      const ring=pool[count] ??= create();
      count++;
      const silent=area.kind==='silence';
      ring.mesh.visible=true;
      ring.silence.value=silent ? 1 : 0;
      ring.outer.value=area.radius*scale;
      ring.free.value=silent ? 0 : Math.min(area.free,area.radius)*scale;
      if (silent) ring.center.value.set(root.position.x,root.position.z);
      else ring.center.value.set((area.x-ox)/unit,(area.y-oy)/unit);
    }
    for (let i=count;i<pool.length;i++) pool[i].mesh.visible=false;
  };
}
