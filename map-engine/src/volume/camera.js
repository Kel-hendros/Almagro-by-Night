import * as T from 'three/webgpu';

// Desplazar el punto de mira y reducir el ángulo del lente a la vez evita un
// salto de escala al llegar a la proyección ortográfica de Atlas.
export function cameraPath(roomCam, planCam) {
  const travel=new T.PerspectiveCamera(45,1,.035,5000);
  const focus=new T.Vector3(), axis=new T.Vector3();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let progress=0, target=0, stamp;
  return {
    go(overhead,instant) {
      target=overhead ? 1 : 0;
      if (instant || reduced.matches) progress=target;
      stamp=performance.now();
    },
    at(time,player) {
      if (progress!==target) {
        const step=T.MathUtils.clamp(time-stamp,0,95)/780;
        progress+=Math.sign(target-progress)*Math.min(step,Math.abs(target-progress));
      }
      stamp=time;
      if (progress===0) return roomCam;
      if (progress===1) return planCam;
      const t=T.MathUtils.smoothstep(progress,0,1);
      const depth=player ? 1.5 : Math.max(1,roomCam.position.length());
      roomCam.getWorldDirection(axis);
      focus.copy(roomCam.position).addScaledVector(axis,depth);
      focus.lerp(axis.set(planCam.position.x,0,planCam.position.z),t);
      const tangent=Math.tan(T.MathUtils.degToRad(roomCam.getEffectiveFOV()/2));
      const span=T.MathUtils.lerp(depth*tangent,planCam.top,t);
      const lens=T.MathUtils.lerp(tangent,.012,t*t);
      travel.fov=T.MathUtils.radToDeg(2*Math.atan(lens));
      travel.aspect=roomCam.aspect;
      // Evitar que el horizonte se ladee cuando el jugador mira de costado.
      const yaw=Math.atan2(Math.sin(roomCam.rotation.y),Math.cos(roomCam.rotation.y));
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
