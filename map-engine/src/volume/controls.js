import * as T from 'three/webgpu';

// Sólo se consulta la geometría al pulsar. La primera superficie opaca impide
// elegir una ficha detrás del mobiliario, pero nunca decide si se puede caminar.
export function pick(ray, entries, people, cutaway) {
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
  const hit = ray.intersectObjects(meshes,false).find(hit=>!cutaway.clipped(hit));
  return hit && {point:hit.point,target:targets.get(hit.object)};
}

export function roomControls(canvas,view,path,entries,people,origin,unit,rulers,openings,cutaway) {
  let camera, enabled=false, player=false, drag, orbitPointer;
  const ray = new T.Raycaster(), point = new T.Vector3();
  const events = new AbortController();
  const on = (name,fn) => canvas.addEventListener(name,fn,{signal:events.signal});
  const navigable = () => view.tool==='move' || (view.tool==='measure' && (player || view.measureTool.mode==='ruler'));
  const at = e => {
    const box = canvas.getBoundingClientRect();
    return new T.Vector2(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height);
  };
  function targetAt(screen) {
    ray.layers.mask = camera.layers.mask;
    ray.setFromCamera(screen,camera);
    return pick(ray,entries,people,cutaway)?.target;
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
    if (hit?.id && (d.right || path.first)) view.showTokenMenu(hit.id,e);
    else if (!d.right && hit?.door) view.useDoor(hit.door);
    else if (!d.right && !path.first && !hit && !e.shiftKey) view.clearSelection();
  }
  on('contextmenu',e=>e.preventDefault());
  on('pointerdown',e=>{
    if (!enabled || drag || !e.isPrimary || (e.button!==0 && e.button!==2)) return;
    const right = e.button===2;
    if (!right && view.tool==='measure') {
      if (!rulers.point(e,camera)) return;
      canvas.setPointerCapture(e.pointerId);
      drag = {pointer:e.pointerId,measure:true};
      return;
    }
    const start = at(e);
    const door = !right && view.tool==='move' && openings.hit(start);
    const hit = right ? null : door ? {door} : targetAt(start);
    canvas.setPointerCapture(e.pointerId);
    drag = {pointer:e.pointerId,right,hit,x:e.clientX,y:e.clientY};
    if (right) drag.navigate = path.begin(start,e.shiftKey);
    if (!right && !path.first && hit?.id) {
      drag.grab = view.grabToken(hit.id,e);
      if (drag.grab) {
        // El cursor mantiene su distancia en pantalla respecto de los pies.
        const base = hit.root.position;
        drag.offset = new T.Vector2().copy(point.copy(base).project(camera)).sub(start);
        drag.plane = new T.Plane(new T.Vector3(0,1,0),-base.y);
      }
    }
  });
  function movePointer(e) {
    const d = drag;
    if (enabled && view.tool==='measure' && (!d || d.measure) && e.isPrimary) {
      rulers.point(e,camera);
      return;
    }
    if (!d || d.pointer!==e.pointerId) return;
    const dx = e.clientX-d.x, dy = e.clientY-d.y;
    if (!d.moved && Math.hypot(dx,dy)<4) return;
    d.moved = true;
    if (d.right) {
      canvas.style.cursor = 'grabbing';
      d.navigate(dx/canvas.clientWidth,dy/canvas.clientHeight);
      d.x=e.clientX;
      d.y=e.clientY;
    } else if (d.grab) {
      canvas.style.cursor = 'grabbing';
      ray.setFromCamera(at(e).add(d.offset),camera);
      if (ray.ray.intersectPlane(d.plane,point) && point.distanceTo(camera.position)<camera.far) {
        d.grab.move({x:origin[0]+point.x*unit,y:origin[1]+point.z*unit},e.altKey);
      }
    }
  }
  on('pointermove',movePointer);
  const options={capture:true,signal:events.signal};
  // La captura puede cambiar de elemento sin que se haya soltado la ficha.
  // Mientras siga el gesto, escuchar el mismo puntero incluso sobre la interfaz.
  on('lostpointercapture',e=>{ if (!drag?.grab) finish(e); });
  window.addEventListener('pointermove',e=>{
    if (drag?.grab && e.target!==canvas) movePointer(e);
  },options);
  for (const name of ['pointerup','pointercancel']) window.addEventListener(name,finish,options);
  function clear() {
    finish();
    orbitPointer=null;
    path.keys.clear();
  }
  // Perder el foco de un botón al pulsar el mapa no cancela el arrastre.
  window.addEventListener('blur',clear,{signal:events.signal});
  window.addEventListener('focusin',()=>path.keys.clear(),options);
  function key(e) {
    if (e.type==='keyup') { path.keys.delete(e.code); return; }
    if (!enabled || !path.first || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable=true]') ||
        document.querySelector('dialog[open], [popover]:popover-open, [role=menu]:not([hidden]):not(.hidden)')) return;
    if (e.key==='Escape') path.back();
    else if (player && !['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'].includes(e.code)) return;
    else if (!player && ['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(e.code)) path.keys.add(e.code);
    else if (e.key.length!==1 && !['Delete','Backspace'].includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  window.addEventListener('keydown',key,options);
  window.addEventListener('keyup',key,options);
  function connect() {
    // Capturar también la rueda sobre Pixi en cenital. El resto de sus
    // herramientas conserva el zoom y los gestos planos de Atlas.
    const host=canvas.parentElement;
    const fromMap=e=>e.target.tagName==='CANVAS' && e.target.parentElement===host;
    host.addEventListener('wheel',e=>{
      if (!enabled || !fromMap(e) || !navigable() || !e.deltaY) return;
      e.preventDefault();
      e.stopPropagation();
      if (!drag && !orbitPointer && !e.buttons) path.zoom(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?600:1),at(e));
    },{...options,passive:false});
    host.addEventListener('pointerdown',e=>{
      if (!enabled || !path.aligned || !fromMap(e) || !e.isPrimary || e.button!==2 || !e.shiftKey || !navigable()) return;
      e.stopPropagation();
      e.preventDefault();
      e.target.setPointerCapture(e.pointerId);
      orbitPointer={id:e.pointerId,x:e.clientX,y:e.clientY,move:path.begin(at(e),true)};
    },options);
    host.addEventListener('pointermove',e=>{
      const d=orbitPointer;
      if (d?.id!==e.pointerId) return;
      e.stopPropagation();
      d.move((e.clientX-d.x)/canvas.clientWidth,(e.clientY-d.y)/canvas.clientHeight);
      d.x=e.clientX;
      d.y=e.clientY;
    },options);
    for (const type of ['pointerup','pointercancel','lostpointercapture']) host.addEventListener(type,e=>{
      if (orbitPointer?.id!==e.pointerId) return;
      orbitPointer=null;
      e.stopPropagation();
    },options);
  }
  return {
    connect,
    enable(active,isPlayer,current) {
      if (!active || player!==isPlayer) clear();
      camera=current;
      if (!drag) {
        const cursor = active && view.tool==='measure' ? 'crosshair' : '';
        if (canvas.style.cursor!==cursor) canvas.style.cursor=cursor;
      }
      enabled=active;
      player=isPlayer;
    },
    reset() { clear(); path.reset(); },
    destroy() { clear(); events.abort(); },
  };
}
