import * as T from 'three/webgpu';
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

// Mirar alrededor nunca escribe posiciones. En cenital los eventos van al lienzo de Atlas.
function look(canvas) {
  const angles = { yaw:0, pitch:0, zoom:1 };
  let drag;
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX,e.clientY,angles.yaw,angles.pitch];
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onpointermove = e => {
    if (!drag) return;
    angles.yaw = drag[2]+(e.clientX-drag[0])*.003/angles.zoom;
    angles.pitch = T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.003/angles.zoom,-1.2,1.2);
  };
  canvas.onwheel = e => {
    e.preventDefault();
    angles.zoom = T.MathUtils.clamp(angles.zoom*Math.exp(-.001*e.deltaY),.85,4);
  };
  canvas.ondblclick = () => Object.assign(angles,{ yaw:0, pitch:0, zoom:1 });
  return angles;
}

export async function mount(canvas, view, fail, source, url) {
  const result = await fetch(url);
  if (!result.ok) throw Error('No se encontró el paquete 3D');
  const data = await result.json();
  const { room } = data;
  if (room?.format !== 'babn.room/1' || !room.instances?.length) throw Error('Sala 3D vacía');
  const [ox,oy] = source.origin;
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
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const sky = new T.HemisphereLight(0xc6e6ff,0xc19783,room.ambient);
  scene.add(sky);
  for (const e of entries) {
    scene.add(e.root);
    e.binding = source.bindings?.[e.id];
    e.start = e.root.position.clone();
    e.bulb = e.lamps[0]?.getWorldPosition(new T.Vector3());
  }
  const angles = look(canvas);
  const roomCam = new T.PerspectiveCamera(49,1,.035,70);
  const planCam = new T.OrthographicCamera(-1,1,1,-1,.01,120);
  planCam.up.set(0,0,-1);
  const people = new Map(), added = new Map();
  let frame, top, connected = false, dead = false, raf, last, lastTime = 0;

  function lights(unit) {
    const active = new Map((frame.snapshot?.lights ?? []).filter(l=>!l.darkness).map(l=>[l.key,l]));
    for (const e of entries) {
      if (!e.binding || e.d.kind !== 'light') continue;
      const key = 'light:'+e.binding;
      const lamp = active.get(key);
      active.delete(key);
      e.d.on = !!lamp && lamp.intensity>0;
      if (lamp) {
        e.root.position.set((lamp.x-ox)/unit,e.start.y+lamp.elevation-e.bulb.y,(lamp.y-oy)/unit);
        for (const light of e.lamps) {
          light.userData.cd = light.userData.initial*lamp.intensity;
          light.color.set(frame.state.lights[e.binding].color);
          light.distance = lamp.dim/unit;
        }
      }
      library.sync(e);
    }
    for (const [key,light] of added) if (!active.has(key)) {
      scene.remove(light); added.delete(key);
    }
    for (const [key,lamp] of active) {
      let light = added.get(key);
      if (!light) {
        light = new T.PointLight();
        scene.add(light); added.set(key,light);
      }
      light.visible = frame.visible(lamp.x,lamp.y);
      light.position.set((lamp.x-ox)/unit,lamp.elevation ?? 1,(lamp.y-oy)/unit);
      light.color.setRGB(...lamp.color);
      light.intensity = lamp.intensity*5;
      light.distance = lamp.dim/unit;
    }
    sky.intensity = room.ambient*(frame.state.lighting.enabled ? frame.state.lighting.ambient/.65 : 1);
  }

  function render(time) {
    if (!frame || dead) return;
    const { state, player, width, height, center, zoom, snapshot, fog } = frame;
    const unit = state.grid.size/state.grid.metersPerCell;
    const changed = last?.snapshot !== snapshot || last?.player !== player ||
      last?.top !== top || last?.fog !== fog || last?.unit !== unit;
    if (last?.width !== width || last.height !== height) renderer.setSize(width,height,false);
    if (changed) lights(unit);
    const eye = player && Object.values(state.tokens).find(t=>frame.owns(t) && frame.tokenAt(t.id));
    if (top) {
      const w = width/(unit*zoom), h = height/(unit*zoom);
      Object.assign(planCam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
      planCam.position.set((center.x-ox)/unit,40,(center.y-oy)/unit);
      planCam.lookAt(planCam.position.x,0,planCam.position.z);
      planCam.updateProjectionMatrix();
    } else {
      roomCam.aspect = width/height;
      roomCam.zoom = angles.zoom;
      if (eye) {
        roomCam.position.set((eye.x-ox)/unit,(eye.elevation??0)+(eye.eyeHeight??1.6),(eye.y-oy)/unit);
        roomCam.lookAt(0,1.22,-1);
        roomCam.fov = 69;
      } else {
        roomCam.position.fromArray(room.eye);
        roomCam.lookAt(...room.target);
        roomCam.fov = 2*Math.atan(room.tanHalfFov/Math.min(1.285,roomCam.aspect))*180/Math.PI;
      }
      roomCam.rotation.reorder('YXZ');
      roomCam.rotation.y += angles.yaw;
      roomCam.rotation.x += angles.pitch;
      roomCam.updateProjectionMatrix();
    }

    for (const e of entries) {
      if (changed) {
        const {x,z} = e.root.position;
        const hidden = player && !frame.visible(ox+x*unit,oy+z*unit);
        const kind = e.d.kind;
        e.root.visible = kind==='ceiling' ? !top : e.d.cutaway ? !top && player :
          kind==='exterior' ? !top : kind==='hall' ? !top && !hidden :
          !hidden || ['wall','floor','window','door','ambient','fill','rug'].includes(kind);
      }
      if (e.d.kind==='door' && e.binding) {
        const target = Number(!!state.walls[e.binding]?.open);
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
    for (const token of Object.values(state.tokens)) {
      const pos = frame.tokenAt(token.id);
      let root = people.get(token.id);
      const visible = !top && token!==eye && !!pos && frame.visible(pos.x,pos.y+pos.lift);
      if (visible && !root) {
        root = portrait(token,source.portraits?.[token.id]);
        scene.add(root); people.set(token.id,root);
        renderer.shadowMap.needsUpdate = true;
      }
      if (!root) continue;
      if (visible !== root.visible) renderer.shadowMap.needsUpdate = true;
      root.visible = visible;
      if (!visible) continue;
      const x = (pos.x-ox)/unit, z = (pos.y+pos.lift-oy)/unit;
      if (root.position.x!==x || root.position.z!==z) renderer.shadowMap.needsUpdate = true;
      root.position.set(x,.035+(token.elevation??0),z);
      root.scale.setScalar(token.bodyHeight ?? 1.75);
      root.rotation.y = Math.atan2(roomCam.position.x-x,roomCam.position.z-z);
    }
    animateWicks(entries,time/1000);
    scene.visible = !player || !!eye;
    if (changed) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene,top ? planCam : roomCam);
    last = {width,height,top,player,snapshot,fog,unit};
    lastTime = time;
    canvas.dataset.ready = 'true';
  }
  function tick(time) {
    if (dead) return;
    try { render(time); } catch (error) { fail(error); return; }
    raf = requestAnimationFrame(tick);
  }
  return {
    show(overhead) {
      top = overhead;
      canvas.dataset.camera = top ? 'plan' : 'room';
      if (connected) return;
      connected = true;
      view.projectFloor(current => { frame = current; });
      raf = requestAnimationFrame(tick);
    },
    destroy() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      if (connected) view.projectFloor();
      release(scene);
      renderer.dispose();
      canvas.remove();
    },
  };
}
