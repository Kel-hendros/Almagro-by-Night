import * as T from 'three/webgpu';
import { abs, clamp, dot, floor, getViewPosition, length, fract, max, min, mix, screenUV, smoothstep,
  texture, uniform, vec2, vec3, vec4 } from 'three/tsl';

// Acabado del laboratorio después de iluminar. Misma curva y misma exposición en las dos cámaras.
export function film(renderer,beam) {
  const image=new T.RenderTarget(1,1,{type:T.HalfFloatType,samples:4});
  const blurA=new T.RenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const blurB=blurA.clone();
  const clock=uniform(0), size=uniform(new T.Vector2());
  const pixel=texture(image.texture,screenUV);
  const screen=(color)=>{
    const m=new T.NodeMaterial();
    m.depthWrite=m.depthTest=false;
    m.fragmentNode=vec4(color,1);
    return new T.QuadMesh(m);
  };
  // El material de llama y el vidrio de lámpara escriben .75 en el canal alfa.
  // Los papeles claros, los reflejos y las caras quedan afuera del halo.
  const extract=screen(min(pixel.rgb,vec3(3)).mul(smoothstep(.01,.04,abs(pixel.a.sub(.75))).oneMinus()));
  function soften(input,axis) {
    let sum=vec3(0);
    for(let i=-7;i<=7;i++) {
      const weight=.119*Math.exp(-i*i/8)+.034*Math.exp(-i*i/48);
      const at=screenUV.add(axis.mul(i*4).div(size));
      sum=sum.add(texture(input.texture,at).rgb.mul(weight));
    }
    return screen(sum);
  }
  const horizontal=soften(blurA,vec2(1,0)), vertical=soften(blurB,vec2(0,1));
  const inverse=uniform(new T.Matrix4()), toBeam=uniform(new T.Matrix4());
  let linear=max(pixel.rgb,vec3(0));
  if (beam) {
    // Integrar el tramo visible del rayo dentro del haz oblicuo del ventanal.
    // Dos profundidades sobre el mismo píxel sirven para ambas proyecciones.
    image.depthTexture=new T.DepthTexture(1,1);
    const depth=texture(image.depthTexture,screenUV).r;
    const point=d=>toBeam.mul(vec4(getViewPosition(screenUV,d,inverse),1)).xyz;
    const start=point(0), span=point(depth).sub(start);
    const safe=span.add(vec3(.000001));
    const a=vec3(-1.26,-1.22,.04).sub(start).div(safe);
    const b=vec3(1.26,1.22,6.2).sub(start).div(safe);
    const lo=min(a,b), hi=max(a,b);
    const enter=clamp(max(max(lo.x,lo.y),lo.z),0,1);
    const leave=clamp(min(min(hi.x,hi.y),hi.z),0,1);
    const mid=start.add(span.mul(enter.add(leave).mul(.5)));
    const feather=smoothstep(.94,1.26,abs(mid.x)).oneMinus()
      .mul(smoothstep(.98,1.22,abs(mid.y)).oneMinus());
    const path=max(leave.sub(enter),0).mul(length(span));
    const haze=path.mul(smoothstep(.2,6.2,mid.z).oneMinus()).mul(feather).mul(pixel.a);
    linear=linear.add(vec3(.0026,.006,.012).mul(haze));
  }
  const c=linear.div(linear.add(.78)).pow(.47);
  const luma=dot(c,vec3(.299,.587,.114));
  const tint=mix(vec3(luma),c,.75).mul(vec3(.89,1.07,.96)).add(vec3(0,.026,.022));
  const grade=clamp(tint.sub(.26).mul(1.19).add(.26),0,1);
  const glow=texture(blurA.texture,screenUV).rgb.mul(.24*3.5);
  const radius=screenUV.sub(.5);
  const edge=smoothstep(.035,.50,dot(radius,radius)).mul(.50);
  const print=grade.add(glow.div(glow.add(1)).mul(grade.oneMinus())).mul(edge.oneMinus());
  const coord=floor(screenUV.mul(size));
  const noise=fract(fract(dot(coord,vec2(.06711056,.00583715)).add(clock.mul(.131))).mul(52.982));
  const gain=smoothstep(0,.20,luma).mul(smoothstep(.58,1,luma).oneMinus());
  const finish=screen(print.add(noise.sub(.5).mul(.26*.24).mul(gain)));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  renderer.outputColorSpace=T.LinearSRGBColorSpace;
  renderer.toneMapping=T.NoToneMapping;
  return {
    render(scene,camera,time) {
      const {x:w,y:h}=renderer.getDrawingBufferSize(size.value);
      image.setSize(w,h);
      blurA.setSize(Math.ceil(w/4),Math.ceil(h/4));
      blurB.setSize(blurA.width,blurA.height);
      clock.value=reduced.matches?0:Math.floor(time*.024);
      renderer.setRenderTarget(image);
      renderer.render(scene,camera);
      if (beam) {
        inverse.value.copy(camera.projectionMatrixInverse);
        toBeam.value.multiplyMatrices(beam,camera.matrixWorld);
      }
      renderer.setRenderTarget(blurA); extract.render(renderer);
      renderer.setRenderTarget(blurB); horizontal.render(renderer);
      renderer.setRenderTarget(blurA); vertical.render(renderer);
      renderer.setRenderTarget(null); finish.render(renderer);
    },
    dispose() {
      for(const target of [image,blurA,blurB]) target.dispose();
      for(const quad of [extract,horizontal,vertical,finish]) quad.material.dispose();
    },
  };
}
