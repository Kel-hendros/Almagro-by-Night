import * as T from 'three/webgpu';
import {lightShadowMatrix, mix, normalWorld, pointShadow, reference, renderGroup, shadowPositionWorld} from 'three/tsl'

// Los focos de Atlas proyectan sombras opacas. Conservar la profundidad y el
// filtro PCF de Three sin muestrear además una textura de color por cada foco.
// Se configura por luz, sin modificar las sombras de la luna ni otros visores.
function opaquePointShadow(light){
 const node=pointShadow(light)
 node.setupShadow=function(builder){
  const shadow=light.shadow
  const {shadowMap,depthTexture}=this.setupRenderTarget(shadow,builder)
  this.shadowMap=shadow.map=shadowMap
  shadow.camera.updateProjectionMatrix()
  const parameter=name=>reference(name,'float',shadow).setGroup(renderGroup)
  const position=shadowPositionWorld.add(normalWorld.mul(parameter('normalBias')))
  const shadowCoord=this.setupShadowCoord(builder,lightShadowMatrix(light).mul(position))
  const filterFn=this.getShadowFilterFn(builder.renderer.shadowMap.type)
  const visibility=this.setupShadowFilter(builder,{filterFn,depthTexture,shadowCoord,shadow})
  return mix(1,visibility,parameter('intensity')).toVar()
 }
 return node
}

export function configureShadow(light){
 light.castShadow=true
 light.shadow.shadowNode=opaquePointShadow(light)
 light.shadow.mapSize.set(256,256)
 light.shadow.normalBias=.018
 light.shadow.bias=-.00018
 light.shadow.camera.near=.04
}

// Three compila los materiales para un conjunto de luces. Cambiar la lista
// o la propiedad visible al mover una ficha recompila el escenario completo.
// Mantener los focos y cambiar sus valores. La identidad de cada luz de juego
// sigue en Atlas. Sólo las luces colocadas en el mapa proyectan sombras.
export function sceneLights(scene,[ox,oy],unit) {
  const placed=[], carried=[];
  function reserve(pool,count) {
    while (pool.length<count) {
      const light=new T.PointLight(0xffffff,0);
      if (pool===placed) {
        configureShadow(light);
        light.shadow.camera.layers.enableAll();
        light.shadow.autoUpdate=false;
      }
      scene.add(light);
      pool.push(light);
    }
  }

  return (frame,scale)=>{
    let fixed=0,moving=0;
    // Reservar hasta cuatro focos de entrada. Después crecer con el máximo
    // visible simultáneo, sin reservar sombras para todas las salas ocultas.
    reserve(placed,Math.min(4,Object.keys(frame.state.lights).length));
    for (const lamp of frame.snapshot?.lights ?? []) {
      if (lamp.darkness || !frame.visible(lamp.x,lamp.y)) continue;
      const source=lamp.key.startsWith('light:') && frame.state.lights[lamp.key.slice(6)];
      const pool=source ? placed : carried;
      const index=source ? fixed++ : moving++;
      reserve(pool,index+1);
      const light=pool[index];
      light.position.set((lamp.x-ox)/unit,(lamp.elevation ?? 1)*scale,(lamp.y-oy)/unit);
      if (source) {
        light.color.set(source.color);
        light.shadow.autoUpdate=true;
      } else light.color.setRGB(...lamp.color);
      // Compensar la atenuación cuadrática a igual distancia de juego.
      light.intensity=lamp.intensity*5*scale*scale;
      light.distance=lamp.dim/unit;
    }
    for (let i=fixed;i<placed.length;i++) {
      placed[i].intensity=0;
      placed[i].shadow.autoUpdate=false;
    }
    for (let i=moving;i<carried.length;i++) carried[i].intensity=0;
  };
}
