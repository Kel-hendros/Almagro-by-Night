// Adaptación de arch.js del laboratorio. El mismo material TSL funciona en WebGPU y WebGL 2.
import { portraitLayout } from '../engine/portraitFrames.ts';
import * as T from 'three/webgpu';
import { abs, dot, fwidth, length, max, min, mix, normalView, positionViewDirection,
  smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';

function paint(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'));
  return new T.CanvasTexture(c);
}

function panel(art, ornament, u) {
  const { ratio, round, upright, closeup, dim, coverage, gain } = u;
  const half = ratio.mul(.5);
  const p = vec2(uv().x.sub(.5),uv().y.sub(.5).mul(ratio));
  const r = p.y.greaterThan(0).select(.49, mix(.025,.49,round));
  const q = abs(p).sub(vec2(.49,half.sub(.01))).add(r);
  const dist = r.sub(length(max(q,vec2(0)))).sub(min(max(q.x,q.y),0));
  const aa = max(fwidth(dist).mul(.55),.001);

  // Las dos ventanas de la foto interpolan el centro y el tamaño, sin estirar la cara.
  const span = u.arch.z.div(ratio);
  const full = u.arch.xy.add(vec2(p.x,half.sub(p.y)).mul(span));
  const src = mix(full, closeup.xy.add(vec2(p.x,p.y.negate()).mul(closeup.z)), round);
  const pixel = texture(art,vec2(src.x.div(dim.x),src.y.div(dim.y).oneMinus()));
  const fade = mix(.16,.015,smoothstep(.93,1,coverage));
  const mask = src.y.greaterThanEqual(upright.y).select(1,0).mul(smoothstep(fade.oneMinus(),1,src.y.sub(upright.y).div(upright.w)).oneMinus())
    .mul(smoothstep(.445,.5,abs(src.x.sub(upright.x)).div(upright.z)).oneMinus());
  const photo = mix(vec3(.005,.006,.008),pixel.rgb.mul(gain),pixel.a.mul(mask));
  const ink = mix(vec3(.006,.006,.009),photo,smoothstep(0,.15,dist).mul(.41).add(.59));

  const line = smoothstep(.003,aa.add(.004),abs(dist.sub(.009))).oneMinus();
  const inner = smoothstep(.001,aa.add(.002),abs(dist.sub(.032))).oneMinus();
  const end = half.add(p.y);
  const mark = texture(ornament,vec2(p.x.div(.32).add(.5),end.sub(.007).div(.16).oneMinus())).a;
  const gold = max(line.mul(.78),max(inner.mul(.37),mark).mul(round.oneMinus()));
  // La luz nace en el bisel y se extingue hacia adentro. La misma distancia
  // que recorta la foto sigue al arco hasta que se convierte en medallón.
  const inset = smoothstep(0,.105,dist).oneMinus();
  const base = smoothstep(.02,.4,end).oneMinus();
  const sheen = inset.mul(inset).mul(.17).add(base.mul(.055)).add(gold.mul(.62));
  const lit = mix(ink,vec3(.62,.36,.125),gold).add(u.glow.mul(sheen));
  const ruby = vec3(.94,.045,.066).mul(u.turn).mul(base).mul(inset.mul(.25).add(gold.mul(.64)));
  const mat = new T.NodeMaterial();
  mat.transparent = true;
  mat.depthWrite = false;
  // El canal alfa evita que el haz del ventanal se pinte encima del retrato.
  mat.blending=T.CustomBlending;
  mat.blendSrc=T.SrcAlphaFactor; mat.blendDst=T.OneMinusSrcAlphaFactor;
  mat.blendSrcAlpha=T.ZeroFactor; mat.blendDstAlpha=T.OneMinusSrcAlphaFactor;
  mat.fragmentNode = vec4(lit.add(ruby),smoothstep(aa.negate(),aa,dist));
  // También se conservan referencias para liberar las texturas al retirar la ficha.
  mat.map = art;
  mat.ornament = ornament;
  return mat;
}

export function portrait(token, source, previewImage) {
  const root = new T.Group();
  root.userData.image = token.imageUrl;
  let loaded=false,last;
  const art = paint(768,1152,g=>{
    g.scale(3,4.5);
    g.fillStyle='#152323'; g.fillRect(0,0,256,256);
    g.fillStyle='#ecd9b2'; g.font='100px Georgia'; g.textAlign='center';
    g.fillText(token.name?.[0] ?? '?',128,153);
  });
  art.colorSpace=T.SRGBColorSpace;
  art.anisotropy=4;
  const u = {
    glow:uniform(new T.Color(0)), turn:uniform(0),
    ratio:uniform(1), round:uniform(0), coverage:uniform(1), gain:uniform(1),
    arch:uniform(new T.Vector3(128,0,256)),
    dim:uniform(new T.Vector2(256,256)), upright:uniform(new T.Vector4(128,0,256,256)),
    closeup:uniform(new T.Vector3(128,128,256)),
  };
  if (token.imageUrl) {
    const image=previewImage ?? new Image();
    const upload=()=>{
      const w=image.naturalWidth, h=image.naturalHeight;
      u.dim.value.set(w,h);
      loaded=true;
      const ctx=art.image.getContext('2d');
      ctx.resetTransform();
      ctx.clearRect(0,0,art.image.width,art.image.height);
      ctx.drawImage(image,0,0,art.image.width,art.image.height);
      art.needsUpdate=true;
    };
    if (previewImage) upload();
    else {
      image.crossOrigin='anonymous';
      image.onload=upload;
      image.src=token.imageUrl;
    }
  }
  const ornament=paint(256,128,g=>{
    g.translate(128,10)
    g.strokeStyle='#fff';g.lineWidth=4;g.lineCap='round'
    for(const side of [-1,1]){
      g.save();g.scale(side,1)
      g.stroke(new Path2D('M0 103 Q-2 79 11 55 Q22 32 0 1 M0 89 C26 39 60 29 59 76 Q33 54 0 89 M0 88 Q29 108 33 83 M13 60 Q71 51 112 90'))
      g.restore()
    }
    g.fillStyle='white';g.fill(new Path2D('M0 68 L8 81 L0 95 L-8 81 Z'))
  })
  const plane=new T.Mesh(new T.PlaneGeometry(),panel(art,ornament,u))
  if (previewImage) plane.material.blending=T.NormalBlending;
  root.face=plane;
  plane.renderOrder=5
  // La base se mantiene fija al variar el ángulo.
  const foot=new T.Group()
  const lacquer=new T.MeshStandardMaterial({color:0x201c1c,roughness:.47,metalness:.26})
  const brass=new T.MeshStandardMaterial({color:0xb99559,metalness:.57,roughness:.36,
    emissive:0xb99559})
  brass.emissive.multiplyScalar(.17);
  const lower=brass.clone();
  const band=new T.MeshStandardMaterial({color:token.color ?? 0x75152b,roughness:.42,metalness:.18,
    emissive:token.color ?? 0x75152b,emissiveIntensity:.14})
  function layer(name,y0,y1,r0,r1,material){
    const part=new T.Mesh(new T.CylinderGeometry(r1,r0,y1-y0,72),material)
    part.position.y=(y0+y1)/2
    part.name=name
    part.receiveShadow=true
    foot.add(part)
  }
  layer('Foot',0,.16,.47,.50,lacquer)
  layer('Lower bevel',.16,.26,.50,.50,lower)
  layer('Band',.26,.73,.50,.50,band)
  layer('Rim',.73,.88,.50,.485,brass)
  layer('Face',.88,1,.485,.469,lacquer)
  const veilMaterial=new T.NodeMaterial();
  const strength=uniform(0);
  const rim=abs(dot(normalView,positionViewDirection)).oneMinus().pow(5);
  const fade=abs(uv().y.mul(2).sub(1)).mul(.3).add(.7);
  veilMaterial.transparent=true;
  veilMaterial.depthWrite=false;
  veilMaterial.fragmentNode=vec4(mix(vec3(.008,.012,.014).mul(fade),vec3(.42,.28,.13),
    smoothstep(.18,.94,rim).mul(.56)).add(u.glow.mul(rim.mul(.22))),strength.mul(.97));
  const veil=new T.Mesh(new T.CylinderGeometry(.49,.49,1,64,1,true),veilMaterial);
  // Una silueta de altura constante solo para los mapas de sombra.
  const shade=new T.Mesh(new T.CylinderGeometry(.5,.5,1,48),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  shade.castShadow=true;
  root.add(plane,foot,veil,shade);
  const dir=new T.Vector3(), center=new T.Vector3();
  const amber=new T.Color(1.5,.48,.095), mint=new T.Color(.26,1.14,.84);
  const dark=new T.Color(0), metal=brass.emissive.clone();
  const ruby=new T.Color(1.25,.032,.058);
  // La selección enciende el bronce. El turno ocupa la moldura inferior,
  // de modo que siga siendo reconocible al seleccionar la misma ficha.
  root.highlight = (selected,active,hover,blend) => {
    u.glow.value.lerp(hover ? mint : selected ? amber : dark,blend);
    u.turn.value=T.MathUtils.lerp(u.turn.value,active ? 1 : 0,blend);
    brass.emissive.copy(metal).add(u.glow.value);
    lower.emissive.copy(brass.emissive).lerp(ruby,u.turn.value);
  };
  root.present = (camera,diameter,height,firstPerson,color,scale,frames) => {
    if (loaded && (frames!==last?.frames || height!==last?.height || diameter!==last?.diameter || scale!==last?.scale)) {
      const {circle,arch,crop,coverage,gain}=portraitLayout(token.id,token.imageUrl,source,
        u.dim.value.x,u.dim.value.y,frames,height/scale,diameter/scale);
      u.upright.value.set(crop.left+crop.width/2,crop.top,crop.width,crop.height);
      u.arch.value.set(arch.x,arch.y-arch.height/2,arch.height);
      u.closeup.value.set(circle.x,circle.y,circle.width);
      u.coverage.value=coverage;
      u.gain.value=gain;
      last={frames,height,diameter,scale};
    }
    plane.visible=foot.visible=!firstPerson;
    band.color.setHex(color ?? 0x75152b);
    band.emissive.copy(band.color).add(u.glow.value);
    shade.scale.set(diameter,height,diameter);
    shade.position.y=height/2;
    const elevation=Math.asin(T.MathUtils.clamp(-camera.getWorldDirection(dir).y,0,1));
    const t=T.MathUtils.smoothstep(elevation,Math.PI/7,Math.PI*.43);
    const cap=T.MathUtils.smoothstep(elevation,Math.PI*.32,Math.PI*.445);
    const thickness=Math.min(.095*scale,diameter*.105);
    const width=diameter*(1-.058*t);
    const upright=Math.max(.01,height-thickness);
    const span=width*t, rise=upright*(1-cap), lift=upright*cap;
    const yaw=camera.isOrthographicCamera ? camera.rotation.y : Math.atan2(-dir.x,-dir.z);
    const length=Math.hypot(rise,span);
    plane.rotation.set(-Math.atan2(span,rise),yaw,0,'YXZ');
    plane.scale.set(width,length,1);
    plane.position.y=thickness+lift+rise*.5;
    foot.scale.set(diameter,thickness,diameter);
    veil.visible=!firstPerson && cap>.001;
    strength.value=T.MathUtils.smoothstep(cap,0,.1);
    veil.scale.set(width,Math.max(.001,lift),width);
    veil.position.y=thickness+lift/2;
    center.copy(root.position).add(plane.position).applyMatrix4(camera.matrixWorldInverse);
    const slope=camera.isPerspectiveCamera ? center.y/Math.max(camera.near,-center.z) : 0;
    const correction=T.MathUtils.smoothstep(t,0,.5)*slope*(rise*Math.sin(elevation)-span*Math.cos(elevation));
    const projected=rise*Math.cos(elevation)+span*Math.sin(elevation);
    u.ratio.value=Math.max(1,(projected+correction)/width);
    u.round.value=cap;
    // En planta la ficha se lee también sobre el respaldo del asiento.
    plane.material.depthTest=!camera.isOrthographicCamera;
  };
  return root;
}
