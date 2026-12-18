import * as T from 'three/webgpu';
import { color, mix, output, positionWorld, smoothstep, texture, uniform, vec2, vec4 } from 'three/tsl';

export const BACKGROUND=0x0b1014;

// Fundir hacia el color de la mesa conserva la profundidad de las
// fachadas opacas y evita ordenar como transparentes los paños del fondo.
export function exteriorFade(entries) {
  const weight=uniform(0), materials=new Set();
  for (const {d,meshes} of entries) {
    if (d.kind!=='exterior') continue;
    for (const {material} of meshes) {
      if (materials.has(material)) continue;
      materials.add(material);
      const base=material.outputNode ?? output;
      material.outputNode=vec4(mix(color(BACKGROUND),base.rgb,weight),base.a);
      const key=material.customProgramCacheKey()+':exterior';
      material.customProgramCacheKey=()=>key;
    }
  }
  return value=>{weight.value=value;};
}

// Filtro separable sobre la máscara, una vez por cambio de visión.
// R y G conservan el recorte original. B y A gradúan sólo el lado visible.
export function feather(pixels,temp,w,h) {
  // Pesos 1, 2, 3, 4, 3, 2, 1 en cada eje. Normalizar por 16² al final.
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const k=4*(j*w+i);
    for (let c=k;c<=k+1;c++) {
      let total=4*pixels[c];
      for (let r=1;r<=3;r++) {
        total+=(4-r)*(pixels[c-4*Math.min(i,r)]+pixels[c+4*Math.min(w-1-i,r)]);
      }
      temp[c]=total;
    }
  }
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const k=4*(j*w+i);
    for (let c=k;c<=k+1;c++) {
      let total=4*temp[c];
      for (let r=1;r<=3;r++) {
        total+=(4-r)*(temp[c-4*w*Math.min(j,r)]+temp[c+4*w*Math.min(h-1-j,r)]);
      }
      pixels[c+2]=(total+128)>>8;
    }
  }
}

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
  const temp=new Uint16Array(pixels.length);
  const map=new T.DataTexture(pixels,w,h);
  map.minFilter=map.magFilter=T.LinearFilter;
  const uv=positionWorld.xz.sub(vec2(min.x,min.z)).div(vec2(dx,dz));
  const mask=texture(map,uv), ground=mask.r.greaterThan(.5),edge=mask.g.greaterThan(.5);
  // Conservar el alfa que usa el bloom, sin mezclar píxeles de la escena.
  const shade=coverage=>smoothstep(.50,.995,coverage).pow(2);
  const fade=weight=>vec4(mix(color(BACKGROUND),output.rgb,weight),output.a);
  const ink=shade(mask.b), floorColor=fade(ink),wallColor=fade(shade(mask.a));
  const configured=new Set();
  for (const {d,meshes} of entries) {
    const solid=['wall','door','window'].includes(d.kind) || d.composite;
    if (!solid && !['floor','rug'].includes(d.kind)) continue;
    for (const {material} of meshes) {
      if (configured.has(material)) continue;
      configured.add(material);
      // Los materiales GLB se convierten a nodos después de buscar el
      // programa. Separar los dos cortes aunque compartan tipo y mapas.
      const key=material.customProgramCacheKey()+(solid ? ':edge' : ':ground');
      material.customProgramCacheKey=()=>key;
      material.maskNode=solid ? edge : ground;
      material.outputNode=solid ? wallColor : floorColor;
    }
  }
  let unrestricted;
  return {
    ink:ground.select(ink,0),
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
        feather(pixels,temp,w,h);
      }
      map.needsUpdate=true;
    },
    dispose:()=>map.dispose(),
  };
}
