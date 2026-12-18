import * as T from 'three/webgpu';

// Desplazar el punto de mira y reducir el ángulo del lente a la vez evita un
// salto de escala al llegar a la proyección ortográfica de Atlas.
export function cameraPath(roomCam, planCam) {
  const travel=new T.PerspectiveCamera(45,1,.035,5000);
  const focus=new T.Vector3(), axis=new T.Vector3();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let progress=0, target=0, start=0, stamp, yaw;
  return {
    get position() { return progress; },
    go(value,instant) {
      target=T.MathUtils.clamp(Number(value),0,1);
      if (instant || reduced.matches) progress=target;
      start=progress;
      stamp=performance.now();
    },
    at(time,player) {
      if (progress!==target) {
        const duration=180+600*Math.abs(target-start);
        const t=T.MathUtils.smoothstep(time-stamp,0,duration);
        progress=t===1 ? target : T.MathUtils.lerp(start,target,t);
      }
      if (progress===0 || progress===1) yaw=undefined;
      if (progress===0) return roomCam;
      if (progress===1) return planCam;
      const t=progress;
      const depth=player ? 1.5 : Math.max(1,roomCam.position.length());
      roomCam.getWorldDirection(axis);
      focus.copy(roomCam.position).addScaledVector(axis,depth);
      focus.lerp(axis.set(planCam.position.x,0,planCam.position.z),t);
      const tangent=Math.tan(T.MathUtils.degToRad(roomCam.getEffectiveFOV()/2));
      const span=T.MathUtils.lerp(depth*tangent,planCam.top,t);
      const lens=T.MathUtils.lerp(tangent,.002,t*t);
      travel.fov=T.MathUtils.radToDeg(2*Math.atan(lens));
      travel.aspect=roomCam.aspect;
      // Evitar que el horizonte se ladee cuando el jugador mira de costado.
      // Conservar la vuelta al cruzar ±π mientras se orbita a media altura.
      const previous=yaw ?? 0, delta=roomCam.rotation.y-previous;
      yaw=previous+Math.atan2(Math.sin(delta),Math.cos(delta));
      travel.rotation.set(T.MathUtils.lerp(roomCam.rotation.x,-Math.PI/2,t),yaw*(1-t),0,'YXZ');
      travel.getWorldDirection(axis);
      travel.position.copy(focus).addScaledVector(axis,-span/lens);
      travel.near=Math.max(.035,span/lens-60);
      travel.far=span/lens+100;
      travel.updateProjectionMatrix();
      return travel;
    },
  };
}
