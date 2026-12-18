import { DEFAULT_BODY, eyes } from '../engine/heights';
import { signals } from './signals.js';
import { floorGrid } from './floorGrid.js';
import { pick, roomControls } from './controls.js';
import { film } from './film.js';
import { atmosphere } from './atmosphere.js';
import { projectedRulers } from './rulers.js';
import { cameraPath } from './camera.js';
import * as T from 'three/webgpu';
import { biblioteca, configureShadow } from './models.js';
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

export async function mount(canvas, view, fail, source, url) {
  const result = await fetch(url);
  if (!result.ok) throw Error('No se encontró el paquete 3D');
  const data = await result.json();
  const { room } = data;
  if (room?.format !== 'babn.room/1' || !room.instances?.length) throw Error('Sala 3D vacía');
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
  renderer.setClearColor(0x0b1014);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const sky = new T.HemisphereLight(0xc6e6ff,0xc19783,room.ambient);
  scene.add(sky);
  const floor = new T.Box3();
  const roof = 1, exterior = 2, front = 3;
  for (const e of entries) {
    scene.add(e.root);
    if (e.d.kind==='floor') floor.expandByObject(e.root);
    const layer = e.d.kind==='ceiling' ? roof : e.d.cutaway ? front :
      ['exterior','hall'].includes(e.d.kind) ? exterior : 0;
    for (const mesh of e.meshes) mesh.layers.set(layer);
    for (const light of e.root.getObjectsByProperty('isPointLight',true)) light.shadow.camera.layers.enableAll();
    if (e.d.kind === 'door') e.doorId = source.bindings?.[e.id];
  }
  // La alfombra es parte de la superficie de juego, no un obstáculo para la grilla.
  const surface = floor.clone();
  for (const e of entries) if (e.d.kind==='rug') surface.expandByObject(e.root);
  const level = surface.isEmpty() ? 0 : surface.max.y+.003;
  const gridLines = floorGrid(scene,floor,level,source.origin,unit);
  const marks = signals(scene,source.origin,level);
  let currentCamera;
  const air = atmosphere(scene,entries,exterior);
  const finish = film(renderer,air.beam);
  const roomCam = new T.PerspectiveCamera(49,1,.035,70);
  const planCam = new T.OrthographicCamera(-1,1,1,-1,.01,120);
  planCam.up.set(0,0,-1);
  const path = cameraPath(roomCam,planCam);
  const rulers = projectedRulers(canvas,view,source.origin,unit,level,floor);
  const people = new Map(), emitters = new Map();
  const roofBounds = new T.Box3();
  for (const e of entries) if (e.d.kind==='ceiling') roofBounds.expandByObject(e.root);
  const controls = roomControls(canvas,view,roomCam,entries,people,source.origin,unit,roofBounds.min.y-.1,rulers);
  const { angles } = controls;
  let frame, target, onPosition, connected = false, dead = false, raf, last, lastTime = 0;

  function lights(scale) {
    const active = new Map((frame.snapshot?.lights ?? []).filter(l=>!l.darkness).map(l=>[l.key,l]));
    // Las fuentes de Atlas viven en la escena y nunca son hijas de un mueble.
    for (const [key,light] of emitters) if (!active.has(key)) {
      light.removeFromParent();
      light.dispose();
      emitters.delete(key);
    }
    for (const [key,lamp] of active) {
      const placed = key.startsWith('light:') && frame.state.lights[key.slice(6)];
      let light = emitters.get(key);
      if (!light) {
        light = new T.PointLight();
        if (placed) {
          configureShadow(light);
          light.shadow.camera.layers.enableAll();
        }
        scene.add(light);
        emitters.set(key,light);
      }
      light.visible = frame.visible(lamp.x,lamp.y);
      light.position.set((lamp.x-ox)/unit,(lamp.elevation ?? 1)*scale,(lamp.y-oy)/unit);
      if (placed) light.color.set(placed.color);
      else light.color.setRGB(...lamp.color);
      // Compensar la atenuación cuadrática a igual distancia de juego.
      light.intensity = lamp.intensity*5*scale*scale;
      light.distance = lamp.dim/unit;
    }
    sky.intensity = room.ambient*(frame.state.lighting.enabled ? frame.state.lighting.ambient/.65 : 1);
  }

  function render(time) {
    if (!frame || dead) return;
    const { state, player, width, height, center, zoom, snapshot, fog } = frame;
    const scale = state.grid.size/(unit*state.grid.metersPerCell);
    const changed = last?.snapshot !== snapshot || last?.player !== player ||
      last?.fog !== fog || last?.scale !== scale;
    if (last?.width !== width || last.height !== height) renderer.setSize(width,height,false);
    if (changed) lights(scale);
    const eye = player && Object.values(state.tokens).find(t=>frame.owns(t) && frame.tokenAt(t.id));
    {
      const w = width/(unit*zoom), h = height/(unit*zoom);
      Object.assign(planCam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
      planCam.position.set((center.x-ox)/unit,40,(center.y-oy)/unit);
      planCam.lookAt(planCam.position.x,0,planCam.position.z);
      planCam.updateProjectionMatrix();
    }
    {
      roomCam.aspect = width/height;
      roomCam.zoom = angles.zoom;
      if (eye) {
        roomCam.position.set((eye.x-ox)/unit,eyes(eye)*scale,(eye.y-oy)/unit);
        roomCam.lookAt(0,1.22,-1);
        roomCam.fov = 69;
      } else {
        roomCam.position.fromArray(room.eye);
        roomCam.lookAt(...room.target);
        roomCam.fov = 2*Math.atan(room.tanHalfFov/Math.min(1.285,roomCam.aspect))*180/Math.PI;
      }
      roomCam.rotation.reorder('YXZ');
      roomCam.rotation.y += angles.yaw;
      roomCam.rotation.x = T.MathUtils.clamp(roomCam.rotation.x+angles.pitch,-1.56,1.56);
      if (!player) roomCam.position.y += angles.lift;
      roomCam.updateProjectionMatrix();
    }

    const camera = path.at(time,player);
    const plan = camera===planCam, inside = camera===roomCam;
    controls.enable(!plan && target===path.position && (!player || !!eye),player,camera);
    if (last?.position !== path.position) onPosition?.(path.position);
    camera.layers.set(0);
    if (inside) camera.layers.enable(roof);
    if (!plan) camera.layers.enable(exterior);
    if (inside && player) camera.layers.enable(front);
    camera.updateMatrixWorld();
    const mode = plan ? 'plan' : 'room';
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
    const selected = inside && !player ? view.selectedTokens : null;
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
      const self = token===eye && camera.position.distanceTo(root.position)<height+.35*scale;
      root.present(camera,diameter,height,self,token.color,selected?.includes(token.id),scale);
    }
    animateWicks(entries,time/1000);
    scene.visible = !player || !!eye;
    if (changed) renderer.shadowMap.needsUpdate = true;
    air(time,camera);
    currentCamera = camera;
    gridLines(state.grid,frame.gridOpacity);
    marks.update(camera,frame,unit,time,scale);
    rulers.draw(plan ? null : camera,width,height);
    finish.render(scene,camera,time);
    last = {width,height,player,snapshot,fog,scale,position:path.position};
    lastTime = time;
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
  }
  function tick(time) {
    if (dead) return;
    try { render(time); } catch (error) { fail(error); return; }
    raf = requestAnimationFrame(tick);
  }
  return {
    reset: controls.reset,
    followPing: marks.follow,
    pingPosition(clientX,clientY) {
      if (!currentCamera || !scene.visible || floor.isEmpty()) return null;
      const box=canvas.getBoundingClientRect();
      const ray=new T.Raycaster();
      ray.layers.mask=currentCamera.layers.mask;
      ray.setFromCamera(new T.Vector2((clientX-box.left)*2/box.width-1,
        1-(clientY-box.top)*2/box.height),currentCamera);
      // Si se señaló una ficha o un mueble, apoyar la señal justo debajo.
      const hit=pick(ray,entries,people)?.point;
      if (!hit || hit.x<floor.min.x || hit.x>floor.max.x || hit.z<floor.min.z || hit.z>floor.max.z) return null;
      return {x:ox+hit.x*unit,y:oy+hit.z*unit};
    },
    show(value,instant=false,notify) {
      target = T.MathUtils.clamp(Number(value),0,1);
      onPosition = notify;
      controls.enable(false);
      path.go(target,!connected || instant);
      if (canvas.dataset.camera !== 'room') canvas.dataset.camera = 'room';
      if (connected) return;
      connected = true;
      const bounds=floor.isEmpty()?undefined:{
        x:ox+floor.min.x*unit, y:oy+floor.min.z*unit,
        width:(floor.max.x-floor.min.x)*unit, height:(floor.max.z-floor.min.z)*unit,
      };
      view.projectFloor(current => { frame = current; },bounds);
      raf = requestAnimationFrame(tick);
    },
    destroy() {
      if (dead) return;
      dead = true;
      controls.destroy();
      rulers.destroy();
      marks.destroy();
      cancelAnimationFrame(raf);
      if (connected) view.projectFloor();
      finish.dispose();
      release(scene);
      renderer.dispose();
      canvas.remove();
    },
  };
}
