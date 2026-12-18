import * as T from 'three/webgpu';
import { Fn, Loop, float, uniformArray, abs, clamp, dot, floor, getViewPosition, length, fract, max, min, mix, screenUV, smoothstep,
  texture, uniform, vec2, vec3, vec4 } from 'three/tsl';

// Acabado del laboratorio después de iluminar. Misma curva y misma exposición en las dos cámaras.
export function film(renderer,{beams,settings,source},natural) {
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
  const inverse=uniform(new T.Matrix4()), active=uniform(0,'int');
  // Una sola pasada para todas las ventanas. Compactar sólo los haces
  // visibles para esta cámara, sin recompilar al abrir una puerta.
  const matrices=Array.from({length:Math.min(128,beams.length)},()=>new T.Matrix4());
  let linear=max(pixel.rgb,vec3(0));
  const shaft=uniform(new T.Color(0));
  if (matrices.length) {
    image.depthTexture=new T.DepthTexture(1,1);
    const depth=texture(image.depthTexture,screenUV).r;
    const transforms=uniformArray(matrices,'mat4');
    const reach=settings.beamDepth;
    const haze=Fn(()=>{
      const origin=getViewPosition(screenUV,0,inverse).toVar();
      const ray=getViewPosition(screenUV,depth,inverse).sub(origin).toVar();
      const amount=float(0).toVar();
      Loop({start:0,end:active,type:'int'},({i})=>{
        const matrix=transforms.element(i);
        const start=matrix.mul(vec4(origin,1)).xyz;
        const span=matrix.mul(vec4(ray,0)).xyz;
        const safe=span.add(vec3(.000001));
        const a=vec3(-1,-1,.04).sub(start).div(safe);
        const b=vec3(1,1,reach).sub(start).div(safe);
        const lo=min(a,b), hi=max(a,b);
        const enter=clamp(max(max(lo.x,lo.y),lo.z),0,1);
        const leave=clamp(min(min(hi.x,hi.y),hi.z),0,1);
        const mid=start.add(span.mul(enter.add(leave).mul(.5)));
        const feather=smoothstep(.75,1,max(abs(mid.x),abs(mid.y))).oneMinus();
        amount.addAssign(max(leave.sub(enter),0).mul(smoothstep(.2,reach,mid.z).oneMinus()).mul(feather));
      });
      // La profundidad de borrado corresponde al vacío fuera del tablero.
      return depth.lessThan(1).select(amount.mul(length(ray)).mul(pixel.a),0);
    })();
    linear=linear.add(shaft.mul(haze));
  }
  const c=linear.div(linear.add(.78)).pow(.47);
  const luma=dot(c,vec3(.299,.587,.114));
  const tint=mix(vec3(luma),c,.75).mul(vec3(.89,1.07,.96)).add(vec3(0,.026,.022));
  const daylight=mix(vec3(luma),c,.94).mul(vec3(1.015,1,.995));
  const grade=clamp(mix(tint,daylight,natural).sub(.26).mul(1.19).add(.26),0,1);
  const glow=texture(blurA.texture,screenUV).rgb.mul(.24*3.5);
  const radius=screenUV.sub(.5);
  const edge=smoothstep(.035,.50,dot(radius,radius)).mul(mix(.50,.28,natural));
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
      if (matrices.length) {
        shaft.value.copy(source.color).multiplyScalar(.012*settings.haze*source.intensity/5.3);
        inverse.value.copy(camera.projectionMatrixInverse);
        active.value=0;
        for (const {matrix,pane} of beams) {
          if (!pane.visible || !matrix || !source.intensity) continue;
          matrices[active.value++].multiplyMatrices(matrix,camera.matrixWorld);
          if (active.value===matrices.length) break;
        }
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
