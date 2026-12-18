import * as T from 'three/webgpu';
import {abs, dot, float, fract, fwidth, max, min, positionWorld, smoothstep, uniform, vec2, vec4} from 'three/tsl';

// Una superficie para toda la grilla. La derivada mantiene finas las líneas en perspectiva.
function gridInk(type,uv) {
  const line = distance => {
    const width = max(fwidth(distance),.00001);
    return smoothstep(0,1.15,abs(distance).div(width)).oneMinus()
      .mul(smoothstep(.18,.55,width).oneMinus());
  };
  if (type==='square') {
    const delta = fract(uv.add(.5)).sub(.5);
    return max(line(delta.x),line(delta.y));
  }
  // Dos hileras alternadas. La unidad de Atlas es la distancia entre caras paralelas.
  const step = vec2(1,Math.sqrt(3));
  const p = (type==='hex-horizontal' ? uv.yx : uv).sub(vec2(.5,1/Math.sqrt(3)));
  const a = fract(p.div(step).add(.5)).sub(.5).mul(step);
  const b = fract(p.div(step)).sub(.5).mul(step);
  const q = abs(dot(a,a).lessThan(dot(b,b)).select(a,b));
  const border = max(q.x,dot(q,vec2(.5,Math.sqrt(3)/2)));
  return line(float(.5).sub(border));
}

export function floorGrid(scene,bounds,level,origin,unit,visibility) {
  if (bounds.isEmpty()) return ()=>{};
  const size = bounds.getSize(new T.Vector3());
  const alpha = uniform(0), cell = uniform(1), offset = uniform(new T.Vector2());
  const plane = new T.Mesh(new T.PlaneGeometry(size.x,size.z),new T.NodeMaterial());
  bounds.getCenter(plane.position);
  plane.position.y = level;
  plane.rotation.x = -Math.PI/2;
  plane.material.transparent = true;
  plane.material.depthWrite = false;
  plane.renderOrder = 1;
  scene.add(plane);
  let previous;
  return (grid,opacity)=>{
    plane.visible = opacity>0;
    if (!plane.visible) return;
    alpha.value = opacity;
    cell.value = grid.size/unit;
    offset.value.set((origin[0]-grid.offsetX)/grid.size,(origin[1]-grid.offsetY)/grid.size);
    if (previous===grid.type) return;
    previous = grid.type;
    const uv = positionWorld.xz.div(cell).add(offset);
    const ink = gridInk(grid.type,uv);
    plane.material.fragmentNode = vec4(.67,.62,.46,ink.mul(alpha).mul(.78).mul(visibility ?? 1));
    plane.material.needsUpdate = true;
  };
}
