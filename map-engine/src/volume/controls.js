import * as T from 'three/webgpu';

// Sólo se consulta la geometría al pulsar. La primera superficie opaca impide
// elegir una ficha detrás del mobiliario, pero nunca decide si se puede caminar.
export function pick(ray, entries, people) {
  const targets = new Map(), meshes = [];
  function collect(root, target) {
    root.traverseVisible(o => {
      if (!o.isMesh || o.material.colorWrite === false) return;
      if (!target && o.material.transparent && !o.material.depthWrite) return;
      meshes.push(o);
      if (target) targets.set(o,target);
    });
  }
  for (const [id,root] of people) collect(root,{id,root});
  for (const e of entries) collect(e.root,e.doorId ? {door:e.doorId} : null);
  const hit = ray.intersectObjects(meshes,false)[0];
  return hit && {point:hit.point,target:targets.get(hit.object)};
}

export function roomControls(canvas, view, roomCam, entries, people, origin, unit, ceiling, rulers) {
  let camera = roomCam;
  const angles = {yaw:0,pitch:0,zoom:1,lift:0};
  const ray = new T.Raycaster(), point = new T.Vector3();
  const events = new AbortController();
  const on = (name,fn) => canvas.addEventListener(name,fn,{signal:events.signal});
  let drag, active = false, player;
  const at = e => {
    const box = canvas.getBoundingClientRect();
    return new T.Vector2(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height);
  };
  function targetAt(screen) {
    ray.layers.mask = camera.layers.mask;
    ray.setFromCamera(screen,camera);
    return pick(ray,entries,people)?.target;
  }
  function finish(e) {
    const d = drag;
    if (!d || (e && e.pointerId !== d.pointer)) return;
    drag = null;
    canvas.style.cursor = '';
    if (d.measure) {
      if (canvas.hasPointerCapture(d.pointer)) canvas.releasePointerCapture(d.pointer);
      if (e?.type==='pointerup') rulers.point(e,camera);
      else view.cancelProjectedMeasure();
      return;
    }
    if (canvas.hasPointerCapture(d.pointer)) canvas.releasePointerCapture(d.pointer);
    if (!e || e.type !== 'pointerup' || e.button!==(d.right ? 2 : 0)) return d.grab?.cancel();
    if (d.grab) return d.grab.release();
    if (d.moved || view.tool==='measure') return;
    const hit = d.right ? targetAt(at(e)) : d.hit;
    if (hit?.id && (d.right || player)) view.showTokenMenu(hit.id,e);
    else if (!d.right && hit?.door) view.useDoor(hit.door);
    else if (!d.right && !player && !hit && !e.shiftKey) view.clearSelection();
  }
  on('contextmenu',e=>e.preventDefault());
  on('pointerdown',e=>{
    if (!active || drag || !e.isPrimary || (e.button!==0 && e.button!==2)) return;
    const right = e.button===2;
    if (!right && view.tool==='measure') {
      if (!rulers.point(e,camera)) return;
      canvas.setPointerCapture(e.pointerId);
      drag = {pointer:e.pointerId,measure:true};
      return;
    }
    const start = at(e);
    const hit = right ? null : targetAt(start);
    canvas.setPointerCapture(e.pointerId);
    drag = {pointer:e.pointerId,right,hit,x:e.clientX,y:e.clientY,...angles,
      elevate:right && e.shiftKey && !player};
    if (!right && !player && hit?.id) {
      drag.grab = view.grabToken(hit.id,e);
      if (drag.grab) {
        // El cursor mantiene su distancia en pantalla respecto de los pies.
        const base = hit.root.position;
        drag.offset = new T.Vector2().copy(point.copy(base).project(camera)).sub(start);
        drag.plane = new T.Plane(new T.Vector3(0,1,0),-base.y);
      }
    }
  });
  on('pointermove',e=>{
    const d = drag;
    if (active && view.tool==='measure' && (!d || d.measure) && e.isPrimary) {
      rulers.point(e,camera);
      return;
    }
    if (!d || d.pointer!==e.pointerId) return;
    const dx = e.clientX-d.x, dy = e.clientY-d.y;
    if (!d.moved && Math.hypot(dx,dy)<4) return;
    d.moved = true;
    if (d.right) {
      canvas.style.cursor = 'grabbing';
      if (d.elevate) {
        const base = roomCam.position.y-angles.lift;
        angles.lift = T.MathUtils.clamp(base+d.lift-dy*.008,.15,ceiling)-base;
      } else {
        angles.yaw = d.yaw+dx*.003/d.zoom;
        angles.pitch = T.MathUtils.clamp(d.pitch+dy*.003/d.zoom,-1.5,1.5);
      }
    } else if (d.grab) {
      canvas.style.cursor = 'grabbing';
      ray.setFromCamera(at(e).add(d.offset),camera);
      if (ray.ray.intersectPlane(d.plane,point) && point.distanceTo(camera.position)<camera.far) {
        d.grab.move({x:origin[0]+point.x*unit,y:origin[1]+point.z*unit},e.altKey);
      }
    }
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) on(name,finish);
  window.addEventListener('blur',()=>finish(),{signal:events.signal});
  on('wheel',e=>{
    e.preventDefault();
    if (active && !drag) angles.zoom = T.MathUtils.clamp(angles.zoom*Math.exp(-.001*e.deltaY),.85,4);
  });
  return {
    angles,
    enable(inside,firstPerson,current) {
      if (!inside || player!==firstPerson) finish();
      camera = current;
      if (!drag) {
        const cursor = inside && view.tool==='measure' ? 'crosshair' : '';
        if (canvas.style.cursor!==cursor) canvas.style.cursor = cursor;
      }
      active = inside;
      player = firstPerson;
    },
    reset() { finish(); Object.assign(angles,{yaw:0,pitch:0,zoom:1,lift:0}); },
    destroy() { finish(); events.abort(); },
  };
}
