import * as T from 'three/webgpu';
import { positionWorld, texture, vec2 } from 'three/tsl';

// Muestrear la misma función de Atlas que decide la visión de las fichas.
// El canal verde conserva el espesor de los marcos sobre el límite de visión.
// Las sombras se siguen calculando con la arquitectura completa.
export function visibility(entries,bounds,[ox,oy],unit) {
  if (bounds.isEmpty()) return {update(){},dispose(){}};
  const {min,max}=bounds;
  const dx=max.x-min.x, dz=max.z-min.z;
  if (!dx || !dz) return {update(){},dispose(){}};
  const density=Math.min(16,Math.sqrt(65536/(dx*dz)));
  const w=Math.min(2048,Math.ceil(dx*density)),h=Math.min(2048,Math.ceil(dz*density));
  const pixels=new Uint8Array(w*h*4);
  const map=new T.DataTexture(pixels,w,h);
  map.minFilter=map.magFilter=T.LinearFilter;
  const uv=positionWorld.xz.sub(vec2(min.x,min.z)).div(vec2(dx,dz));
  const mask=texture(map,uv), ground=mask.r.greaterThan(.5),edge=mask.g.greaterThan(.5);
  for (const {d,meshes} of entries) {
    const solid=['wall','door','window'].includes(d.kind) || d.composite;
    if (!solid && !['floor','rug'].includes(d.kind)) continue;
    for (const mesh of meshes) mesh.material.maskNode=solid ? edge : ground;
  }
  let unrestricted;
  return {
    ink:mask.r,
    update(frame) {
      if (!frame.player && unrestricted) return;
      unrestricted=!frame.player;
      pixels.fill(unrestricted ? 255 : 0);
      if (!unrestricted) {
        const margin=Math.max(1,Math.ceil(.15*density));
        for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
          if (!frame.visible(ox+unit*(min.x+dx*(i+.5)/w),oy+unit*(min.z+dz*(j+.5)/h))) continue;
          const k=(j*w+i)*4;
          pixels[k]=pixels[k+1]=255;
          for (let r=1;r<=margin;r++) {
            if (i>=r) pixels[k-4*r+1]=255;
            if (i+r<w) pixels[k+4*r+1]=255;
            if (j>=r) pixels[k-4*r*w+1]=255;
            if (j+r<h) pixels[k+4*r*w+1]=255;
          }
        }
      }
      map.needsUpdate=true;
    },
    dispose:()=>map.dispose(),
  };
}
