import { layout, validatePackage } from './layout.js';
import { BACKGROUND, visibility } from './visibility.js';
import { DEFAULT_BODY } from '../engine/heights';
import { signals } from './signals.js';
import { floorRanges } from './floorRanges.js';
import { floorGrid } from './floorGrid.js';
import { pick, roomControls } from './controls.js';
import { film } from './film.js';
import { atmosphere } from './atmosphere.js';
import { tokenMarkers } from './tokenMarkers.js';
import { projectedOpenings } from './openings.js';
import { projectedRulers } from './rulers.js';
import { cameraPath } from './camera.js';
import * as T from 'three/webgpu';
import { sceneLights } from './emitters.js';
import { biblioteca } from './models.js';
import { animateWicks } from './flames.js';
import { portrait } from './portraits.js';

function release(scene) {
  const resources = new Set();
  scene.traverse(o => {
    if (o.geometry) resources.add(o.geometry);
    if (o.shadow) resources.add(o.shadow);
    if (o.material) {
      resources.add(o.material);
      for (const value of Object.values(o.material)) if (value?.isTexture) resources.add(value);
    }
  });
  for (const r of resources) { r.dispose(); r.image?.close?.(); }
  scene.removeFromParent();
}

// El editor dibuja a demanda y no interrumpe el render ni la cámara de la partida.
// El mismo arco, material y base con luz neutra, sin el grano ni el haz del mapa.
async function portraitPreview(source,id,image,width,height) {
  const canvas=document.createElement('canvas');
  const renderer=new T.WebGPURenderer({canvas,forceWebGL:true,alpha:true,antialias:true});
  const scene=new T.Scene();
  const dispose=()=>{
    release(scene);
    renderer.dispose();
    canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  };
  try {
    await renderer.init();
    renderer.setClearColor(0,0);
    renderer.setSize(width,height,false);
    const camera=new T.OrthographicCamera(0,1,1,0,.01,100);
    const token=portrait({id,imageUrl:image.src},source,image);
    const key=new T.DirectionalLight(0xffecd4,2.2);
    key.position.set(2,4,3);
    scene.add(token,key,new T.HemisphereLight(0xffffff,0x998877,1.65));
    return {
      draw(ctx,state,pixels,baseline) {
        const w=width/(4*pixels), top=baseline/pixels, bottom=(baseline-height/2)/pixels;
        Object.assign(camera,{left:-w,right:w,top,bottom});
        camera.position.set(0,0,12);
        camera.rotation.x=-.052;
        camera.position.y=12*Math.tan(.052);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        token.present(camera,state.diameter,state.height,false,state.color,1,state.frames);
        renderer.render(scene,camera);
        ctx.drawImage(canvas,0,0,width/2,height/2);
      },
      dispose,
    };
  } catch (e) { dispose(); throw e; }
}

export async function mount(canvas, view, fail, source, url, onFirst=()=>{}, ownCharacter=()=>false) {
  const result = await fetch(url);
  if (!result.ok) throw Error('No se encontró el paquete 3D');
  const data = await result.json();
  validatePackage(data,source.origin);
  const { room } = data;
  const [ox,oy] = source.origin;
  // El plano de Atlas guarda 100 unidades por metro del archivo. La grilla
  // cambia lo que mide ese plano en el juego, nunca las coordenadas del paquete.
  const unit = 100;
  const renderer = new T.WebGPURenderer({ canvas, antialias:true, forceWebGL:!navigator.gpu });
  const scene = new T.Scene();
  const library = biblioteca(renderer,data,url);
  let entries;
  try {
    await renderer.init();
    entries = await Promise.all(room.instances.map(library.place));
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  canvas.dataset.backend = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
  renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio || 1));
  renderer.setClearColor(BACKGROUND);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const sky = new T.HemisphereLight(0xc6e6ff,0xc19783,room.ambient);
  scene.add(sky);
  const floor=layout(entries);
  const {level,bounds,sections}=floor;
  const roof = 1, exterior = 2, occluded = 3;
  for (const e of entries) {
    scene.add(e.root);
    const layer = e.d.kind==='ceiling' ? roof : e.d.kind==='exterior' ? exterior : 0;
    for (const mesh of e.meshes) mesh.layers.set(layer);
    for (const light of e.root.getObjectsByProperty('isPointLight',true)) light.shadow.camera.layers.enableAll();
    if (e.d.kind === 'door') e.doorId = source.bindings?.[e.id];
  }
  const sight=visibility(entries,bounds,source.origin,unit);
  const drawRanges=floorRanges(scene,sections,level,source.origin,unit,sight.ink);
  const grids=sections.map(box=>floorGrid(scene,box,level,source.origin,unit,sight.ink));
  const marks = signals(scene,source.origin,level);
  let currentCamera;
  const air = atmosphere(scene,entries,exterior);
  const finish = film(renderer,air.beam);
  const path = cameraPath(view,source.origin,unit,floor,level);
  // Recortar solo lo que queda entre la cámara y el centro de interés.
  // Cambiar de capa conserva la geometría en los mapas de sombras.
  const blockers = entries.filter(e=>['wall','door','window','decor'].includes(e.d.kind))
    .map(e=>{
      const box=new T.Box3().setFromObject(e.root).expandByScalar(.07);
      // Desde adentro se mira por el vano. Retirar el muro compartido
      // dejaría ver el cielo entre piezas contiguas.
      const partition=(e.d.kind==='wall' || e.d.kind==='door') &&
        floor.partition(box);
      return {e,box,partition};
    });
  const sightRay = new T.Ray(), hit = new T.Vector3();
  function cutaway(camera,inside) {
    const {start,end}=path.sight;
    sightRay.origin.copy(start);
    sightRay.direction.subVectors(end,start).normalize();
    const length=start.distanceTo(end);
    const overFloor=floor.contains(start);
    for (const {e,box,partition} of blockers) {
      const hide=!inside && !camera.isOrthographicCamera &&
        (box.containsPoint(start) || (!(partition && overFloor) &&
          sightRay.intersectBox(box,hit) && start.distanceTo(hit)<length-.12));
      if (e.cut===hide) continue;
      e.cut=hide;
      for (const mesh of e.meshes) mesh.layers.set(hide ? occluded : 0);
    }
  }
  const openings = projectedOpenings(canvas,source.origin,unit,level);
  const rulers = projectedRulers(canvas,view,source.origin,unit,level,floor);
  const people = new Map();
  const markers = tokenMarkers(canvas,view,entries);
  const emitters = sceneLights(scene,source.origin,unit);
  const controls = roomControls(canvas,view,path,entries,people,source.origin,unit,rulers,openings);
  let frame, connected=false, dead=false, raf, last, lastTime=0;

  function lights(scale) {
    emitters(frame,scale);
    sky.intensity = room.ambient*(frame.state.lighting.enabled ? frame.state.lighting.ambient/.65 : 1);
  }

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function render(time) {
    if (!frame || dead) return;
    const { state, player, width, height, snapshot, fog } = frame;
    const scale = state.grid.size/(unit*state.grid.metersPerCell);
    const changed = last?.snapshot !== snapshot || last?.player !== player ||
      last?.fog !== fog || last?.scale !== scale;
    if (last?.width !== width || last.height !== height) renderer.setSize(width,height,false);
    if (changed) { lights(scale); sight.update(frame); }
    // Un seguidor controlable puede estar antes que el PJ en la lista.
    const controlled = player ? Object.values(state.tokens).filter(t=>frame.owns(t) && frame.tokenAt(t.id)) : [];
    const eye = controlled.find(ownCharacter) ?? controlled[0];
    const camera=path.update(frame,eye,scale,T.MathUtils.clamp((time-lastTime)/1000,0,.1));
    const plan=path.aligned, inside=path.first;
    controls.enable(!player || !!eye,player,camera);
    const free=inside && !player;
    if (free!==(last?.free ?? false)) onFirst(free);
    camera.layers.set(0);
    if (inside) camera.layers.enable(roof);
    if (inside || (!camera.isOrthographicCamera && (bounds.isEmpty() || floor.contains(camera.position)))) {
      camera.layers.enable(exterior);
    }
    cutaway(camera,inside);
    camera.updateMatrixWorld();
    const mode = plan ? 'plan' : inside ? 'first' : 'room';
    if (canvas.dataset.camera!==mode) canvas.dataset.camera=mode;

    for (const e of entries) {
      if (changed) {
        const {x,z} = e.root.position;
        const hidden = player && !frame.visible(ox+x*unit,oy+z*unit);
        e.root.visible = !hidden || ['wall','floor','window','door','ambient','fill','rug','ceiling','exterior'].includes(e.d.kind);
      }
      if (e.d.kind==='door' && e.doorId) {
        const target = Number(!!state.walls[e.doorId]?.open);
        if (e.progress !== target) {
          e.progress = T.MathUtils.clamp(e.progress+Math.sign(target-e.progress)*Math.min(.2,(time-lastTime)/420),0,1);
          library.sync(e);
        }
      }
    }
    for (const [id,root] of people) {
      if (!state.tokens[id] || root.userData.image !== state.tokens[id].imageUrl) {
        release(root); people.delete(id);
        renderer.shadowMap.needsUpdate = true;
      } else if (root.visible && !frame.tokenAt(id)) {
        root.visible = false; renderer.shadowMap.needsUpdate = true;
      }
    }
    const selected = !player && !inside ? view.selectedTokens : null;
    const blend = reduced.matches ? 1 : 1-Math.exp(-Math.max(0,time-lastTime)/65);
    const {turn,hover,picked}=frame.tokenCues;
    for (const token of Object.values(state.tokens)) {
      const pos = frame.tokenAt(token.id);
      let root = people.get(token.id);
      const visible = !!pos && (eye===token || frame.visible(pos.x,pos.y+pos.lift));
      if (visible && !root) {
        root = portrait(token,source);
        scene.add(root); people.set(token.id,root);
        renderer.shadowMap.needsUpdate = true;
      }
      if (!root) continue;
      if (visible !== root.visible) renderer.shadowMap.needsUpdate = true;
      root.visible = visible;
      if (!visible) continue;
      const x = (pos.x-ox)/unit, z = (pos.y+pos.lift-oy)/unit;
      const y = .035+(token.elevation??0)*scale, height = (token.bodyHeight ?? DEFAULT_BODY)*scale;
      const diameter = 2*pos.radius/unit;
      if (root.position.x!==x || root.position.z!==z || root.position.y!==y ||
          root.userData.height!==height || root.userData.diameter!==diameter) {
        renderer.shadowMap.needsUpdate = true;
        root.position.set(x,y,z);
        Object.assign(root.userData,{height,diameter});
      }
      const self = token===eye && (inside || camera.position.distanceTo(root.position)<height+.35*scale);
      const chosen = player ? picked===token.id && frame.owns(token) : selected?.includes(token.id);
      root.highlight(chosen,turn===token.id,hover===token.id,blend);
      root.present(camera,diameter,height,self,token.color,scale,token.portraitFrames);
    }
    animateWicks(entries,time/1000);
    scene.visible = !player || !!eye;
    if (changed) renderer.shadowMap.needsUpdate = true;
    air(time,camera);
    currentCamera = camera;
    for (const grid of grids) grid(state.grid,frame.gridOpacity);
    marks.update(camera,frame,unit,time,scale,plan);
    drawRanges(plan || !scene.visible ? null : frame,people,scale);
    markers.draw(!plan && scene.visible ? camera : null,frame,people);
    openings.draw(scene.visible ? camera : null,frame,scale,plan);
    rulers.draw(plan ? null : camera,width,height);
    finish.render(scene,camera,time);
    last = {width,height,player,snapshot,fog,scale,free};
    lastTime = time;
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
  }
  function tick(time) {
    if (dead) return;
    try { render(time); } catch (error) { fail(error); return; }
    raf = requestAnimationFrame(tick);
  }
  return {
    preview: (id,image,w,h)=>portraitPreview(source,id,image,w,h),
    reset: controls.reset,
    followPing: marks.follow,
    pingPosition(clientX,clientY) {
      if (!currentCamera || !scene.visible || bounds.isEmpty()) return null;
      const box=canvas.getBoundingClientRect();
      const ray=new T.Raycaster();
      ray.layers.mask=currentCamera.layers.mask;
      ray.setFromCamera(new T.Vector2((clientX-box.left)*2/box.width-1,
        1-(clientY-box.top)*2/box.height),currentCamera);
      // Si se señaló una ficha o un mueble, apoyar la señal justo debajo.
      const hit=pick(ray,entries,people)?.point;
      if (!hit || !floor.contains(hit) || !frame.visible(ox+hit.x*unit,oy+hit.z*unit)) return null;
      return {x:ox+hit.x*unit,y:oy+hit.z*unit};
    },
    show() {
      if (connected) return;
      controls.connect();
      connected = true;
      const rect=bounds.isEmpty()?undefined:{
        x:ox+bounds.min.x*unit, y:oy+bounds.min.z*unit,
        width:(bounds.max.x-bounds.min.x)*unit, height:(bounds.max.z-bounds.min.z)*unit,
      };
      view.projectFloor(current => { frame = current; },rect);
      raf = requestAnimationFrame(tick);
    },
    destroy() {
      if (dead) return;
      dead = true;
      controls.destroy();
      if (last?.free) onFirst(false);
      markers.destroy();
      openings.destroy();
      rulers.destroy();
      marks.destroy();
      cancelAnimationFrame(raf);
      if (connected) view.projectFloor();
      sight.dispose();
      finish.dispose();
      release(scene);
      renderer.dispose();
      canvas.remove();
    },
  };
}
