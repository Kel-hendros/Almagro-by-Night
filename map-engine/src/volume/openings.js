import { MathUtils, Matrix4, Vector3 } from 'three/webgpu';
import { DOOR_GLYPH_PATHS } from '../atlas/lighting/doorGlyphs.ts';

function svg(name, attributes) {
  const node=document.createElementNS('http://www.w3.org/2000/svg',name);
  for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
  return node;
}

// Los mismos símbolos que DoorIcons y drawWindowIcons, en unidades de radio.
function badge({kind,color}) {
  const group=svg('g',{'data-opening':kind,color:'#'+color.toString(16).padStart(6,'0')});
  group.append(svg('circle',{r:1,fill:'#1b1b1f','fill-opacity':.88,stroke:'currentColor','stroke-width':.14}));
  group.append(svg('path',kind==='window' ? {
    d:'M-.48 -.48H.48V.48H-.48Z M0 -.48V.48 M-.48 0H.48',
    fill:'none',stroke:'currentColor','stroke-width':.14,
  } : {
    d:DOOR_GLYPH_PATHS[kind],fill:'currentColor',transform:'scale('+1.35/512+') translate(-256 -271)',
  }));
  return group;
}

export function projectedOpenings(canvas,[ox,oy],unit,level) {
  const overlay=svg('svg',{class:'mesa-openings','aria-hidden':true});
  const point=new Vector3(), nodes=new Map(), targets=[];
  const projection=new Matrix4(), pose=new Matrix4(), active=new Set();
  let width,height,last;
  function draw(camera,frame,scale,plan) {
    const {snapshot,doorsInReach,fog}=frame;
    const openings=camera && frame.player && snapshot?.player && snapshot.openings;
    if (!openings?.length) {
      if (last) {
        overlay.remove();
        overlay.replaceChildren();
        nodes.clear();
        targets.length=0;
        last=null;
      }
      return;
    }
    // El parpadeo de una vela no requiere proyectar ni tocar el DOM.
    const size=frame.state.grid.size;
    if (last?.openings===openings && last.doorsInReach===doorsInReach && last.fog===fog &&
        last.size===size && last.scale===scale && last.plan===plan && width===frame.width && height===frame.height &&
        pose.equals(camera.matrixWorldInverse) && projection.equals(camera.projectionMatrix)) return;
    last={openings,doorsInReach,fog,size,scale,plan};
    pose.copy(camera.matrixWorldInverse);
    projection.copy(camera.projectionMatrix);
    width=frame.width;
    height=frame.height;
    targets.length=0;
    active.clear();
    for (const opening of openings) {
      const {id,x,y,kind}=opening;
      const ask=kind==='closed' && doorsInReach.has(id);
      // En planta Pixi ya dibuja y atiende los pedidos de apertura.
      if ((plan && ask) || fog?.covers(opening)) continue;
      point.set((x-ox)/unit,level+opening.height*scale,(y-oy)/unit).applyMatrix4(camera.matrixWorldInverse);
      const depth=-point.z;
      if (depth<camera.near || depth>camera.far) continue;
      const pxPerMeter=height*.5*camera.projectionMatrix.elements[5]/(camera.isPerspectiveCamera ? depth : 1);
      const r=MathUtils.clamp(frame.badgeShare*size/unit*pxPerMeter,11,23);
      point.applyMatrix4(camera.projectionMatrix);
      const cx=width*(1+point.x)/2,cy=height*(1-point.y)/2;
      if (cx<0 || cx>width || cy<0 || cy>height) continue;
      let node=nodes.get(id);
      if (node?.dataset.opening!==kind) {
        node?.remove();
        node=badge(opening);
        nodes.set(id,node);
        overlay.append(node);
      }
      const transform='translate('+cx+' '+cy+') scale('+r+')';
      if (node.getAttribute('transform')!==transform) node.setAttribute('transform',transform);
      node.toggleAttribute('data-request',ask);
      if (ask) targets.push({id,cx,cy,r,depth});
      active.add(id);
    }
    for (const [id,node] of nodes) if (!active.has(id)) {
      node.remove();
      nodes.delete(id);
    }
    if (nodes.size && !overlay.parentNode) canvas.parentNode.append(overlay);
    if (!nodes.size && overlay.parentNode) overlay.remove();
  }
  function hit(screen) {
    const x=width*(1+screen.x)/2,y=height*(1-screen.y)/2;
    let closest;
    for (const t of targets) {
      if (Math.hypot(x-t.cx,y-t.cy)<=t.r && (!closest || t.depth<closest.depth)) closest=t;
    }
    return closest?.id;
  }
  return {draw,hit,destroy:()=>overlay.remove()};
}
