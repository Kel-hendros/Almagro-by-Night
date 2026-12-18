import * as T from 'three/webgpu';
import ankhUrl from '../../../features/map-scene/Ankh.svg?inline';

const FALL_MS = 760;
const FALL_METERS = 4.6;
const SIGN_HEIGHT = 1.8;

function paint(w,h,draw) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'));
  return new T.CanvasTexture(canvas);
}

// Una sola colección de texturas por sala, incluso cuando señalan varios jugadores.
function artwork() {
  const sign = paint(512,1100,()=>{});
  const image = new Image();
  image.onload = ()=>{
    const ctx = sign.image.getContext('2d');
    ctx.drawImage(image,32,68,448,964);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='white';
    ctx.fillRect(0,0,512,1100);
    sign.needsUpdate = true;
  };
  image.src = ankhUrl;
  const beam = paint(256,512,g=>{
    for (let y=0;y<512;y++) {
      const t=y/512, width=128-71*t;
      const fade=g.createLinearGradient(128-width,0,128+width,0);
      for (const [x,a] of [[0,0],[.3,.11],[.45,.24],[.5,.52],[.55,.24],[.7,.11],[1,0]]) {
        fade.addColorStop(x,'rgba(255,255,255,'+a*t+')');
      }
      g.fillStyle=fade;
      g.fillRect(0,y,256,1);
    }
  });
  const glow = paint(256,256,g=>{
    const fade=g.createRadialGradient(128,128,0,128,128,128);
    for (const [r,a] of [[0,1],[.12,.85],[.38,.22],[1,0]]) fade.addColorStop(r,'rgba(255,255,255,'+a+')');
    g.fillStyle=fade;
    g.fillRect(0,0,256,256);
  });
  return {sign,beam,glow,dispose(){
    image.onload=null;
    for(const texture of [sign,beam,glow]) texture.dispose();
  }};
}

export function signals(scene,origin,level) {
  const live = new Set(), point = new T.Vector3(), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let art;
  function follow(ping,place) {
    art ??= artwork();
    const root = new T.Group();
    const tint = new T.Color().setHSL(ping.hue/360,.98,.68,T.SRGBColorSpace);
    function part(geometry,map,power) {
      const material = new T.MeshBasicMaterial({map,color:tint.clone().multiplyScalar(power),
        transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
      material.forceSinglePass=true;
      const mesh = new T.Mesh(geometry,material);
      mesh.renderOrder=4;
      root.add(mesh);
      return mesh;
    }
    const shaft=part(new T.PlaneGeometry(1.15,7),art.beam,1.3);
    shaft.position.y=3.5;
    const height=SIGN_HEIGHT*1100/964;
    const sign=part(new T.PlaneGeometry(height*512/1100,height),art.sign,3);
    const glow=part(new T.PlaneGeometry(1.6,1.6),art.glow,2.2);
    glow.rotation.x=-Math.PI/2;
    const wave=part(new T.RingGeometry(.47,.49,72),null,2);
    wave.rotation.x=-Math.PI/2;
    const entry={root,ping,place,sign,glow,wave,start:performance.now()};
    live.add(entry);
    scene.add(root);
    return ()=>{
      if (!live.delete(entry)) return;
      root.removeFromParent();
      for (const m of root.children) {m.geometry.dispose();m.material.dispose();}
    };
  }
  return {
    follow,
    update(camera,frame,unit,time,scale) {
      for (const {root,ping,place,sign,glow,wave,start} of live) {
        const plan=camera.isOrthographicCamera;
        root.position.set((ping.x-origin[0])/unit,level+.005,(ping.y-origin[1])/unit);
        root.visible=!plan;
        root.scale.setScalar(scale);
        root.rotation.y=Math.atan2(camera.position.x-root.position.x,camera.position.z-root.position.z);
        // Sólo cae el Ankh. El haz y el punto de llegada quedan anclados al piso.
        const age=Math.max(0,time-start);
        const fall=reduced.matches ? 1 : Math.min(1,age/FALL_MS);
        sign.position.y=SIGN_HEIGHT/2 + FALL_METERS*(1-fall*fall);
        const t=age/2800;
        const fade=reduced.matches ? 1 : Math.min(1,t*18,Math.max(0,(1-t)*5));
        for(const m of root.children) m.material.opacity=fade;

        // El contacto enciende el halo y dispara las ondas, sin cambiar la luz de la sala.
        const sinceImpact=Math.max(0,age-FALL_MS);
        const phase=reduced.matches ? .5 : (sinceImpact/1000)%1;
        wave.visible=fall===1;
        if (!reduced.matches) {
          glow.material.opacity*=fall<1 ? .25+.35*fall : 1+.65*Math.exp(-sinceImpact/130);
        }
        wave.scale.setScalar(.35+phase*1.35);
        wave.material.opacity*=1-phase;
        // El rótulo sigue al pie, incluso durante la transición de cámara.
        point.copy(root.position).applyMatrix4(camera.matrixWorldInverse);
        if (point.z>=-camera.near) { place(0,0,true,true); continue; }
        point.applyMatrix4(camera.projectionMatrix);
        place((point.x+1)*frame.width/2,(1-point.y)*frame.height/2,!plan,false);
      }
    },
    destroy(){art?.dispose();live.clear();},
  };
}
