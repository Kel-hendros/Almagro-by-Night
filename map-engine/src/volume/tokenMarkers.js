import { Box3, Raycaster, Vector3 } from 'three/webgpu';

// Las marcas siguen el panel del retrato, que cambia de forma al inclinarse.
// El plano conserva sus propias marcas de Pixi y las reglas siguen en Atlas.
export function tokenMarkers(canvas,view,entries) {
  const labels=new Map(), positions=new Map(), active=new Set();
  const center=new Vector3(), top=new Vector3(), bottom=new Vector3(), ray=new Raycaster();
  const walls=entries.filter(e=>['wall','door','window','decor','seat'].includes(e.d.kind))
    .map(entry=>({entry,box:new Box3().setFromObject(entry.root)}));
  const hits=[], cache=new WeakMap();
  let revision=0;
  // Solo una puerta animada cambia de geometría. Un cambio de cámara
  // también puede retirar una pared o volver a mostrar un mueble.
  function updateWalls() {
    for (const wall of walls) {
      const {entry}=wall;
      const shown=!entry.cut && entry.root.visible;
      if (entry.progress!==wall.progress) {
        wall.progress=entry.progress;
        wall.box.setFromObject(entry.root);
        revision++;
      }
      if (shown!==wall.shown) { wall.shown=shown; revision++; }
    }
  }
  function obstructed(camera) {
    ray.ray.origin.copy(camera.position);
    ray.ray.direction.subVectors(center,camera.position);
    ray.far=ray.ray.direction.length()-.025;
    ray.near=camera.near;
    ray.ray.direction.normalize();
    ray.layers.mask=camera.layers.mask;
    for (const {entry,box,shown} of walls) {
      if (!shown || !ray.ray.intersectsBox(box)) continue;
      for (const mesh of entry.meshes) {
        if (!mesh.visible || !mesh.material.depthWrite || !mesh.material.colorWrite) continue;
        ray.intersectObject(mesh,false,hits);
        if (hits.length) { hits.length=0; return true; }
      }
    }
    return false;
  }

  function covered(camera,face) {
    if (camera.isOrthographicCamera) return false;
    let check=cache.get(face);
    if (!check) {
      check={origin:new Vector3(),point:new Vector3()};
      cache.set(face,check);
    }
    if (check.revision!==revision || check.near!==camera.near ||
        !check.origin.equals(camera.position) || !check.point.equals(center)) {
      check.origin.copy(camera.position);
      check.point.copy(center);
      check.revision=revision;
      check.near=camera.near;
      check.blocked=obstructed(camera);
    }
    return check.blocked;
  }

  function publish(id,x,y,radius,halfHeight,root,pos,caption) {
    const round=root.round, groundX=pos.x, groundY=pos.y+pos.lift;
    const old=positions.get(id);
    if (old && old.x===x && old.y===y && old.radius===radius && old.halfHeight===halfHeight &&
        old.round===round && old.groundX===groundX && old.groundY===groundY && old.caption===caption) return old;
    const corner=radius*(.06+.94*round);
    const outline=radius+'px '+radius+'px '+corner+'px '+corner+'px';
    const marker={x,y,radius,halfHeight,round,groundX,groundY,caption,outline};
    positions.set(id,marker);
    return marker;
  }

  function label(id,marker,text,selected,hidden) {
    let node=labels.get(id);
    if (!marker.radius || (!text && !selected && !hidden)) {
      if (node) { node.remove(); labels.delete(id); }
      return;
    }
    if (!node) {
      node=document.createElement('div');
      node.className='mesa-token';
      node.append(document.createElement('span'));
      canvas.parentElement.append(node);
      labels.set(id,node);
    }
    if (node.marker===marker && node.firstChild.textContent===text &&
        node.classList.contains('is-selected')===selected && node.classList.contains('is-hidden-token')===hidden) return;
    node.marker=marker;
    const {x,y,radius:r,halfHeight:h}=marker;
    node.classList.toggle('is-selected',selected);
    node.classList.toggle('is-hidden-token',hidden);
    if (node.firstChild.textContent!==text) node.firstChild.textContent=text;
    node.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
    node.style.width=2*r+'px';
    node.style.height=2*h+'px';
    node.style.borderRadius=marker.outline;
  }

  function draw(camera,frame,people,selected) {
    active.clear();
    const {width,height,player,state}=frame;
    if (camera?.isPerspectiveCamera) updateWalls();
    if (camera) for (const [id,root] of people) {
      const token=state.tokens[id], pos=frame.tokenAt(id);
      if (!root.visible || !token || !pos || (player && token.hidden)) continue;
      active.add(id);
      const face=root.face;
      face.updateWorldMatrix(true,false);
      const world=face.matrixWorld;
      center.setFromMatrixPosition(world);
      top.set(0,.5,0).applyMatrix4(world).applyMatrix4(camera.matrixWorldInverse);
      bottom.set(0,-.5,0).applyMatrix4(world).applyMatrix4(camera.matrixWorldInverse);
      const depth=-(top.z+bottom.z)/2;
      // El propio PJ puede ser origen de un efecto aunque la cámara esté en sus ojos.
      if (!face.visible || Math.max(top.z,bottom.z)>=-camera.near || depth>=camera.far) {
        label(id,publish(id,0,0,0,0,root,pos,false));
        continue;
      }
      const radius=face.scale.x*height*camera.projectionMatrix.elements[5]/4/(camera.isPerspectiveCamera?depth:1);
      top.applyMatrix4(camera.projectionMatrix);
      bottom.applyMatrix4(camera.projectionMatrix);
      const x=(1+(top.x+bottom.x)/2)*width/2, y=(1-(top.y+bottom.y)/2)*height/2;
      const halfHeight=Math.abs(top.y-bottom.y)*height/4;
      if (x<0 || x>width || y<0 || y>height || covered(camera,face)) {
        label(id,publish(id,0,0,0,0,root,pos,false));
        continue;
      }
      const hidden=!player && !!token.hidden;
      const text=[token.showNameplate && token.name.trim(), token.elevation && frame.heightLabel(token),
        hidden && 'Oculto'].filter(Boolean).join(' · ');
      const marker=publish(id,x,y,radius,halfHeight,root,pos,!!text);
      label(id,marker,text,!!selected?.includes(id),hidden);
    }
    for (const id of positions.keys()) if (!active.has(id)) {
      labels.get(id)?.remove();
      labels.delete(id);
      positions.delete(id);
    }
    view.projectTokenMarkers(camera ? positions : null);
  }
  function destroy() {
    for (const node of labels.values()) node.remove();
    labels.clear();
    positions.clear();
  }
  return {draw,destroy};
}
