import * as T from 'three/webgpu';
import { DEFAULT_BODY } from '../engine/heights';

// x,z sobre el mapa, y vertical. Las únicas coordenadas que ingresan a la
// partida son las del plano interactivo de Atlas. Ninguna malla es un collider.
const timber = 0x643c2d, bronze = 0xc19859, slate = 0x22403e;
const neutral = new T.Color();
const transform = new T.Object3D();
const shape = (type, color, x, y, z, w, h, d, turn = 0) =>
  ({ type, color, x, y, z, w, h, d, turn });

function shade(color, brightness) {
  return neutral.set(color).multiplyScalar(brightness).getHex();
}

// Una sola llamada de dibujo por material y forma, incluso al arrastrar.
function batches(scene) {
  const geometries = {
    box: new T.BoxGeometry(), ball: new T.SphereGeometry(.5, 20, 14),
    base: new T.CylinderGeometry(.45, .5, 1, 32),
    pawn: new T.LatheGeometry([
      [.46,0],[.48,.04],[.46,.1],[.37,.12],[.37,.16],[.31,.2],[.23,.32],
      [.18,.52],[.2,.67],[.28,.71],[.28,.75],[.21,.8],[.12,.85],[0,.85],
    ].map(([x,y]) => new T.Vector2(x,y-.5)), 32),
  };
  const lit = new T.MeshStandardMaterial({ roughness: .56, metalness: .18 });
  const glow = new T.MeshBasicMaterial();
  const meshes = new Map();
  return {
    set(items) {
      for (const mesh of meshes.values()) mesh.count = 0;
      for (const item of items) {
        let mesh = meshes.get(item.type);
        if (!mesh || mesh.count === mesh.instanceMatrix.count) {
          const count = mesh?.count ?? 0;
          const next = new T.InstancedMesh(geometries[item.type] ?? geometries.ball,
            item.type === 'flame' ? glow : lit, Math.max(32, count * 2));
          if (mesh) {
            next.instanceMatrix.array.set(mesh.instanceMatrix.array);
            next.setColorAt(0, neutral);
            next.instanceColor.array.set(mesh.instanceColor.array);
            scene.remove(mesh);
            mesh.dispose();
          }
          next.count = count;
          next.frustumCulled = false;
          meshes.set(item.type, mesh = next);
          scene.add(mesh);
        }
        transform.position.set(item.x, item.y, item.z);
        transform.rotation.y = item.turn;
        transform.scale.set(item.w, item.h, item.d);
        transform.updateMatrix();
        mesh.setMatrixAt(mesh.count, transform.matrix);
        mesh.setColorAt(mesh.count++, neutral.set(item.color));
      }
      for (const mesh of meshes.values()) {
        mesh.visible = !!mesh.count;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of meshes.values()) mesh.dispose();
      for (const geo of Object.values(geometries)) geo.dispose();
      lit.dispose();
      glow.dispose();
    },
  };
}

// Sobre cada lado se consulta la visión actual de Atlas, nunca lo explorado.
// No revelar un extremo oculto de un tramo largo ni completar salas a oscuras.
export function visibleSpans(wall, unit, visible) {
  const dx = wall.x2 - wall.x1, dz = wall.y2 - wall.y1;
  const length = Math.hypot(dx,dz);
  if (!length) return [];
  if (!visible) return [[0,1]];
  const n = Math.max(1, Math.min(512, Math.ceil(length / unit * 12)));
  const u = dz / length * unit * .012, v = -dx / length * unit * .012;
  const spans = [];
  let first = null;
  for (let i=0; i<=n; i++) {
    const t = i/n, x = wall.x1 + t*dx, z = wall.y1 + t*dz;
    if (visible(x+u,z+v) || visible(x-u,z-v)) {
      if (first === null) first = i;
    } else if (first !== null) {
      if (i-1 > first) spans.push([first/n,(i-1)/n]);
      first = null;
    }
  }
  if (first !== null && first < n) spans.push([first/n,1]);
  return spans;
}

function architecture(frame, unit, section) {
  const { state, player, snapshot, visible, bounds } = frame;
  const parts = [];
  const wallList = Object.values(state.walls);
  const south = bounds ? bounds.height * .8 : Infinity;
  for (const wall of wallList) {
    const dx = wall.x2-wall.x1, dz = wall.y2-wall.y1;
    const length = Math.hypot(dx,dz);
    const angle = -Math.atan2(dz,dx);
    const base = Math.max(0, wall.elevation ?? 0);
    // Sin altura sigue bloqueando a cualquier cota. 2,6 m sólo es la convención gráfica.
    const top = (wall.elevation ?? 0) + (wall.wallHeight ?? 2.6);
    if (top <= base || !length) continue;
    const door = wall.type === 'door' && (!player || !wall.secret);
    const window = !door && wall.blocks === 'movement' && !wall.passable;
    const cut = section && (Math.min(wall.y1,wall.y2) > south || Math.abs(dz) > Math.abs(dx));
    const height = cut ? Math.min(.23, top-base) : top-base;
    const spans = visibleSpans(wall, unit, player ? visible : null);
    for (const [start,end] of spans) {
      const span = (end-start)*length/unit;
      const mid = (start+end)/2;
      const x = wall.x1 + mid*dx, z = wall.y1 + mid*dz;
      const level = snapshot?.level({ x:x-dz/length*2, y:z+dx/length*2 });
      const gain = level === 'bright' ? 1 : level === 'dim' ? .66 : .32;
      const put = (color,left,bottom,width,h,depth,offset=0) => {
        if (h <= 0 || width <= 0) return;
        const a = left + width/2 - span/2;
        parts.push(shape('box',shade(color,gain),x/unit + (a*dx-offset*dz)/length,
          base+bottom+h/2,z/unit+(a*dz+offset*dx)/length,width,h,depth,angle));
      };
      // Un límite óptico sin colisión suele trazarse sobre mobiliario ya dibujado.
      // En corte se indica la cota sin tapar la textura ni el punto de interacción.
      if (section && wall.passable && !door) {
        put(bronze,0,height-.018,span,.018,.028);
        for (const side of [0,span-.02]) put(timber,side,0,.02,height,.028);
        continue;
      }
      if (door && wall.open) {
        if (start === 0) put(timber,0,0,.055,height,.14);
        if (end === 1) put(timber,span-.055,0,.055,height,.14);
        continue;
      }
      if (height < .08) { put(bronze,0,0,span,height,.09); continue; }
      if (window && !cut) {
        const sill = Math.min(.62,height*.32);
        put(slate,0,0,span,sill,.105);
        put(timber,0,sill-.05,span,.05,.14);
        const panes = Math.max(1, Math.round(span/.36));
        for (let i=0; i<=panes; i++) put(bronze,i*span/panes-.012,sill,.024,height-sill,.045);
        put(timber,0,height-.07,span,.07,.1);
        put(bronze,0,height*.78,span,.028,.05);
        continue;
      }
      const panel = Math.min(height*.76, .82);
      put(door ? timber : slate,0,0,span,height,.105);
      put(0x321f19,0,0,span,.065,.145);
      put(timber,0,.064,span,panel-.064,.118);
      put(bronze,0,panel,span,.018,.132);
      const count = Math.max(1,Math.round(span/.54));
      for(let i=0; i<=count; i++) put(timber,i*span/count-.017,.06,.034,panel-.06,.139);
      put(0x36241e,-.012,height-.066,span+.024,.066,.15);
      put(bronze,0,height-.015,span,.016,.09);
      if (!cut && !door && height > 1.4) {
        for (let i=0; i<count; i++) {
          const w = span/count;
          put(0x16302d,i*w+.024,panel+.06,w-.048,height-panel-.21,.112);
          put(0x34534d,i*w+.038,panel+.075,w-.076,height-panel-.24,.115);
        }
        put(0x643c2d,0,height-.14,span,.075,.132);
      }
      if (door && !cut) {
        for (let i=0;i<2;i++) {
          const lower = i ? .42 : .055;
          put(0x391f18,.115,lower*height,span-.23,(i ? .5 : .32)*height,.138);
          put(0x704331,.142,lower*height+.028,span-.284,(i ? .5 : .32)*height-.056,.144);
        }
        put(0x35221d,.026,.08,.05,height-.12,.142);
        put(0x35221d,span-.076,.08,.05,height-.12,.142);
        put(bronze,span-.16,Math.min(1,height*.5),.09,.035,.12,.08);
      }
    }
  }
  return parts;
}

function figures(frame, unit, items) {
  for (const token of Object.values(frame.state.tokens)) {
    const position = frame.tokenAt(token.id);
    if (!position) continue;
    const x = position.x/unit, z = (position.y+position.lift)/unit;
    if (!frame.visible(position.x,position.y+position.lift)) continue;
    const base = Math.max(0, token.elevation ?? 0);
    const h = token.bodyHeight ?? DEFAULT_BODY;
    const width = Math.min(position.radius/unit*1.15,h*.38);
    const color = token.color ?? 0x436786;
    items.push(shape('base',bronze,x,base+.024*h,z,width,.048*h,width),
      shape('pawn',color,x,base+.46*h,z,width,.84*h,width),
      shape('base',bronze,x,base+.66*h,z,width*.58,.025*h,width*.58),
      shape('ball',shade(color,1.32),x,base+.86*h,z,width*.66,.28*h,width*.66));
  }
  for (const lamp of frame.snapshot?.lights ?? []) {
    if (lamp.darkness || lamp.intensity <= 0 || !frame.visible(lamp.x,lamp.y)) continue;
    const x=lamp.x/unit, z=lamp.y/unit, y=Math.max(.04,lamp.elevation ?? 0);
    const tint = neutral.setRGB(...lamp.color).multiplyScalar(lamp.intensity).getHex();
    if (!frame.player && lamp.key.startsWith('light:') && y>.09)
      items.push(shape('base',bronze,x,y/2,z,.014,y,.014));
    items.push(shape('base',bronze,x,y-.025,z,.092,.045,.092),
      shape('flame',tint,x,y+.045,z,.064,.106,.064));
  }
}

export async function mount(canvas, view, fail) {
  const renderer = new T.WebGPURenderer({ canvas, antialias:true, alpha:true, forceWebGL:!navigator.gpu });
  try { await renderer.init(); } catch(error) { renderer.dispose(); throw error; }
  renderer.setClearColor(0x000000,0);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  canvas.dataset.backend = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,1000);
  const key = new T.DirectionalLight(0xffedd4,2.3);
  key.position.set(-3,6,4);
  scene.add(key, new T.HemisphereLight(0xfff3da,0x566783,1.55));
  const objects = batches(scene);
  let disposed=false, last=null, cut=true, dirty=true;
  let parts = [];
  function render(frame) {
    if (disposed) return;
    try {
      const {state,center,width,height,cosine,zoom,player,snapshot,fog} = frame;
      const unit = state.grid.size / state.grid.metersPerCell;
      const scale = unit * zoom;
      const rebuild = dirty || last?.snapshot !== snapshot || last?.state.walls !== state.walls ||
        last?.state.grid !== state.grid || last?.player !== player || last?.fog !== fog || last?.bounds !== frame.bounds;
      if (rebuild) parts = architecture(frame,unit,cut);
      const items = parts.slice();
      figures(frame,unit,items);
      const dynamic = JSON.stringify(items.slice(parts.length));
      if (!rebuild && last?.dynamic === dynamic && last.zoom===zoom && last.cx===center.x &&
          last.cy===center.y && last.width===width && last.height===height && last.cosine===cosine) return;
      if (last?.width !== width || last.height !== height) renderer.setSize(width,height,false);
      if (rebuild || last?.dynamic !== dynamic) objects.set(items);
      const w=width/scale, h=height/scale;
      const distance=Math.max(50,2*(w+h));
      camera.left=-w/2; camera.right=w/2; camera.top=h/2; camera.bottom=-h/2;
      camera.far=distance*3;
      camera.position.set(center.x/unit,distance*cosine,center.y/unit+distance*Math.sqrt(1-cosine*cosine));
      camera.lookAt(center.x/unit,0,center.y/unit);
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
      last={state,player,snapshot,fog,bounds:frame.bounds,dynamic,zoom,width,height,cosine,cx:center.x,cy:center.y};
      dirty=false;
    } catch (error) { queueMicrotask(() => { if (!disposed) fail(error); }); }
  }
  return {
    show(angle,section) {
      cut=section;
      dirty=true;
      view.projectFloor(Math.cos(angle*Math.PI/180),render);
    },
    destroy() {
      disposed=true;
      if (canvas.isConnected) view.projectFloor(1);
      objects.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
