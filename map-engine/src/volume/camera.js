import * as T from 'three/webgpu';
import { DEFAULT_BODY, eyes } from '../engine/heights.ts';

const { clamp, lerp, smoothstep } = T.MathUtils;
const vertical = Math.PI / 2;
const ease = u => smoothstep(u,0,1);
// 0 es el encuadre de Atlas, 1 son los ojos. Se puede alejar más en planta.
// El margen lateral se reduce con el acercamiento, sin bloquear el primer gesto.
const freedom = u => 1-smoothstep(u,.12,.91);

export function cameraPath(view,[ox,oy],unit,floor,level) {
  const plan = new T.OrthographicCamera(-1,1,1,-1,.01,200);
  const travel = new T.PerspectiveCamera(65,1,.035,150);
  const focus = new T.Vector3(), actor = new T.Vector3(), forward = new T.Vector3();
  const ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0,1,0),-level);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const keys = new Set();
  const sight = new T.Line3();
  let camera, player, lastActor, native = true, span, scale = 1;
  let u = 0, goal = 0, yaw = 0, tilt = 0, look = 0, lift = 0;
  let recovery, destination, cursor, previous = .65, pivot;

  function under(screen) {
    ray.setFromCamera(screen,camera);
    const p = ray.ray.intersectPlane(ground,new T.Vector3());
    return p && p.distanceTo(camera.position)<camera.far ? p : null;
  }

  function zoom(pixels,screen) {
    if (!pixels) return;
    if (goal===1 && pixels>0 && u===1) {
      keys.clear();
      goal = Math.min(.76, Math.max(-.7,1-pixels/1050));
    } else if (goal!==1 || pixels>0) {
      goal = clamp(goal-pixels/1050,-.7,1);
      if (goal===1) previous = clamp(u,.25,.72);
    }
    if (pixels<0 && !player && u<1 && (!cursor || cursor.distanceTo(screen)>.025)) {
      // Un mismo gesto conserva su destino aun cuando el piso se inclina.
      cursor = screen.clone();
      destination = under(screen);
      if (destination) floor.clamp(destination);
    }
    if (pixels>0) cursor = destination = null;
  }

  function begin(screen,orbit) {
    recovery = cursor = destination = null;
    const anchor = under(screen);
    const aspect = camera.isPerspectiveCamera ? camera.aspect : plan.right/plan.top;
    const slope = Math.max(.28,-camera.getWorldDirection(forward).y);
    return (dx,dy)=>{
      if (u===1) {
        yaw -= dx*2.2;
        look = clamp(look-dy*2.2,-1.48,1.48);
      } else if (orbit) {
        const turn = -dx*Math.PI;
        yaw += turn;
        const base=vertical*(1-ease(Math.max(0,u)));
        tilt=clamp(base+tilt+dy*2.4,.16,vertical)-base;
        if (player) {
          focus.sub(actor).applyAxisAngle(ground.normal,turn).add(actor);
        } else if (anchor) {
          pivot = {anchor,screen};
        }
      } else {
        const x = -dx*2*span*aspect, z = -dy*2*span/slope;
        focus.x += (x*Math.cos(yaw)+z*Math.sin(yaw))*freedomForPan();
        focus.z += (z*Math.cos(yaw)-x*Math.sin(yaw))*freedomForPan();
      }
    };
  }

  function freedomForPan() { return player ? freedom(u) : 1; }

  function walk(dt) {
    const axis = (a,b)=>Number(keys.has(a))-Number(keys.has(b));
    const x=axis('KeyD','KeyA'), z=axis('KeyS','KeyW'), y=axis('KeyE','KeyQ');
    const speed=dt*scale*(keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5 : 2.3)/Math.max(1,Math.hypot(x,y,z));
    focus.x += speed*(x*Math.cos(yaw)+z*Math.sin(yaw));
    focus.z += speed*(z*Math.cos(yaw)-x*Math.sin(yaw));
    lift = clamp(lift+speed*y,-1.5*scale,30*scale);
  }

  function reset() {
    u = goal = yaw = tilt = lift = look = 0;
    recovery = pivot = destination = cursor = null;
    keys.clear();
    native = true;
  }

  function update(frame,eye,ratio,dt) {
    const {width,height,center,zoom:flatZoom} = frame;
    if (player!==frame.player || lastActor!==eye?.id) {
      reset();
      player=frame.player;
      lastActor=eye?.id;
    }
    scale=ratio;
    const old = u;
    const amount = reduced.matches ? 1 : 1-Math.exp(-dt*14);
    u = lerp(u,goal,amount);
    if (Math.abs(goal-u)<.001) u=goal;
    // Al salir de la cámara libre sobre el decorado, recuperar la superficie
    // jugable más cercana antes de que desaparezca el fondo. No limita WASD.
    if (old===1 && u<1 && !player && floor.sections?.length && !floor.contains(focus)) {
      const to=focus.clone();
      floor.clamp(to);
      recovery={from:focus.clone(),to};
    }
    if (recovery) {
      if (u>old) recovery=null;
      else {
        focus.lerpVectors(recovery.from,recovery.to,smoothstep(1-u,0,.24));
        if (u<=.76) recovery=null;
      }
    }
    if (native) focus.set((center.x-ox)/unit,0,(center.y-oy)/unit);
    if (eye) {
      const x=(eye.x-ox)/unit, z=(eye.y-oy)/unit;
      if (old>0) {
        focus.x+=(x-actor.x)*(1-freedom(old));
        focus.z+=(z-actor.z)*(1-freedom(old));
      }
      actor.set(x,0,z);
      // La ficha puede haber quedado fuera de pantalla. Cada avance recupera
      // parte del desplazamiento restante, incluso si el puntero está lejos.
      if (u>old && old<1) {
        focus.lerp(actor,1-Math.pow((1-u)/(1-old),5));
      }
      if (u>.12) {
        const radius=scale*1.25*freedom(u)/(u-.12);
        focus.sub(actor).clampLength(0,radius).add(actor);
      }
    } else if (!player && u>old && destination && old<1) {
      focus.lerp(destination,(u-old)/(1-old));
    }
    focus.y=0;
    if (u===1 && !player) walk(dt);
    if (u===1) { tilt=0; cursor=destination=null; }
    if (u<=0 && old>0) { look=0; lift=0; }
    if (old>0 && u<old) tilt*=Math.max(0,u)/old;
    const t=Math.max(0,u), first=smoothstep(t,.68,1);
    const inclination=lerp(clamp(vertical*(1-ease(t))+tilt,.16,vertical),-look,first);
    const aspect=width/height, half=height/(2*flatZoom*unit);
    // La ventana ortográfica se convierte en perspectiva conservando el
    // tamaño del plano focal. Al final el radio de la órbita llega a cero.
    span = u<=0 ? half*Math.exp(-1.55*u) :
      lerp(half,Math.min(half,1.5),smoothstep(t,0,.8))*(1-first);
    const overhead = inclination===vertical;
    if (overhead) {
      camera=plan;
      Object.assign(plan,{left:-span*aspect,right:span*aspect,top:span,bottom:-span});
      plan.position.set(focus.x,60,focus.z);
      plan.rotation.set(-vertical,yaw,0,'YXZ');
    } else {
      camera=travel;
      const perspective=lerp(smoothstep(vertical-inclination,0,1.1),1,first);
      const lens=Math.max(.001,Math.tan(65*Math.PI/360)*perspective);
      const radius=span/lens;
      travel.aspect=aspect;
      travel.fov=2*Math.atan(lens)*180/Math.PI;
      travel.far=radius+140;
      travel.rotation.set(-inclination,yaw,0,'YXZ');
      travel.getWorldDirection(forward);
      const head=eye ? eyes(eye)*scale : lerp(1.65,1.65*scale+lift,first);
      travel.position.copy(focus);
      travel.position.y=lerp(0,head,smoothstep(t,.18,1));
      travel.position.addScaledVector(forward,-radius);
      // Al salir de planta la lente es muy estrecha y la cámara puede
      // estar a decenas de metros. Reservar profundidad desde el techo,
      // con margen para el haz del indicador y las fichas elevadas.
      let highest=Math.max(floor.highest,level+7*scale);
      for (const token of Object.values(frame.state.tokens)) {
        highest=Math.max(highest,((token.elevation??0)+(token.bodyHeight??DEFAULT_BODY))*scale+.1);
      }
      // La componente vertical de cualquier rayo por unidad de profundidad
      // está acotada por la longitud del rayo en el borde superior.
      const clear=(travel.position.y-highest)/Math.hypot(1,lens);
      travel.near=Math.max(.025,radius-80,clear*.8);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (pivot) {
      const next=under(pivot.screen);
      if (next) {
        const shift=pivot.anchor.clone().sub(next);
        if (shift.length()<span*2) {
          focus.add(shift);
          camera.position.add(shift);
          camera.updateMatrixWorld();
        }
      }
      pivot=null;
    }
    sight.start.copy(camera.position);
    sight.end.copy(focus);
    if (eye) sight.end.lerp(actor,smoothstep(u,.08,.36));
    sight.end.y=eye ? eyes(eye)*scale*.72 : Math.min(1,scale);
    const aligned=overhead && u===0 && yaw===0;
    if (aligned && !native) view.centerFloor(ox+focus.x*unit,oy+focus.z*unit);
    native=aligned;
    return camera;
  }

  return {
    update,begin,zoom,reset,keys,sight,
    back() { goal=previous; keys.clear(); },
    // La escenografía acompaña la transición de perspectiva. El encuadre
    // puede cruzar el límite de un piso sin salir del espacio de la escena.
    get exterior() {
      if (u===1) return 1;
      if (!camera?.isPerspectiveCamera) return 0;
      const down=-Math.sin(camera.rotation.x);
      return smoothstep(u,.36,.62)*(1-smoothstep(down,.76,.98));
    },
    get first() { return u===1; },
    get aligned() { return native; },
  };
}
