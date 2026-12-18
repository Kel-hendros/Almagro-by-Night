import * as T from 'three/webgpu';
import { cameraPosition, clamp, dot, mix, mx_noise_float, normalize, output, positionWorld, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

// Atlas sólo guarda la luz ambiental. Interpolar sus cuatro posiciones
// también cubre los ajustes manuales entre Oscuridad, Noche, Anochecer y Día.
export function daylightAt(ambient) {
  return {
    light:T.MathUtils.smoothstep(ambient,0,.15),
    twilight:T.MathUtils.smoothstep(ambient,.15,.5),
    day:T.MathUtils.smoothstep(ambient,.5,1),
  };
}

// Las primeras cúpulas sin role contienen el cielo y los astros en la misma
// malla. Exigir que envuelva el tablero y que sea una bóveda, no una fachada.
export function isSky(mesh,bounds) {
  if (mesh.userData.role) return mesh.userData.role==='sky';
  if (bounds.isEmpty()) return false;
  const box=new T.Box3().setFromObject(mesh);
  const size=box.getSize(new T.Vector3());
  if (!box.containsBox(bounds) || size.y<Math.max(size.x,size.z)*.4) return false;
  const center=box.getCenter(new T.Vector3());
  center.y=bounds.max.y;
  const radius=Math.max(size.x,size.z)*.5;
  const p=new T.Vector3(),attr=mesh.geometry.getAttribute('position');
  for (let i=0;i<attr.count;i+=Math.max(1,Math.floor(attr.count/64))) {
    p.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
    if (Math.abs(p.distanceTo(center)-radius)>.18*radius) return false;
  }
  return true;
}

function skyColor(axis,twilight,day,overcast) {
  const ray=normalize(positionWorld.sub(cameraPosition));
  const altitude=clamp(ray.y,0,1);
  const horizon=mix(vec3(2.9,.54,.15),vec3(1.55,1.95,2.55),day);
  const zenith=mix(vec3(.075,.067,.19),vec3(.095,.4,1.38),day);
  const gradient=mix(horizon,zenith,altitude.pow(.48));
  // Ruido continuo en la dirección de la vista, sin costura en el horizonte.
  const at=ray.mul(vec3(4,10,4));
  const noise=mx_noise_float(at).add(mx_noise_float(at.mul(2.5)).mul(.42))
    .add(mx_noise_float(at.mul(6)).mul(.15));
  const clouds=smoothstep(.04,.62,noise.add(overcast.mul(.46)));
  const cloud=mix(vec3(1.1,.38,.22),vec3(2.15,2.35,2.6),day);
  const sky=mix(gradient,cloud,clouds.mul(.86));
  const cosine=clamp(dot(ray,axis),0,1);
  const glow=cosine.pow(24).mul(.52).add(cosine.pow(510).mul(1.6));
  const disk=smoothstep(.99954,.99968,cosine).mul(16);
  const sunlight=mix(vec3(1,.46,.12),vec3(1,.87,.63),day);
  const sun=glow.add(disk).mul(overcast.mul(.8).oneMinus()).mul(smoothstep(.7,1,twilight));
  return mix(sky,vec3(.64,.76,.95),overcast.mul(.64)).add(sunlight.mul(sun));
}

export function daylight(entries,floor,air,hemisphere) {
  const {settings,source}=air;
  const axis=uniform(new T.Vector3());
  const light=uniform(1),twilight=uniform(0),day=uniform(0),overcast=uniform(0);
  const daylightSky=skyColor(axis,twilight,day,overcast);
  const configured=new Set();
  for (const {d,meshes} of entries) {
    for (const mesh of meshes) {
      let material=mesh.material;
      const sky=d.kind==='exterior' && isSky(mesh,floor.bounds);
      if (!sky && !(material.isMeshBasicMaterial &&
          (d.kind==='exterior' || material.vertexColors && ['wall','decor'].includes(d.kind)))) continue;
      // Separar el cielo de la ciudad incluso si Blender compartía el material.
      if (sky) material=mesh.material=material.clone();
      if (configured.has(material)) continue;
      configured.add(material);
      const key=material.customProgramCacheKey()+(sky?':sky':':scenery');
      material.customProgramCacheKey=()=>key;
      // Las fachadas pintadas no reciben luz de Three. Recuperar los medios
      // tonos sin multiplicar el brillo de los carteles ni las ventanas.
      const rgb=output.rgb;
      const warm=rgb.mul(vec3(2.2,1.36,1.08));
      const sunlit=rgb.mul(4.5).add(vec3(.010,.016,.022)).div(rgb.mul(2.7).add(1));
      const lit=sky ? daylightSky : mix(warm,sunlit,day);
      // Apagar la luna pintada antes de que aparezca el disco solar.
      const blend=sky ? smoothstep(0,.7,twilight) : twilight;
      material.outputNode=vec4(mix(rgb,lit,blend).mul(light),output.a);
    }
  }

  const ambient=hemisphere.intensity;
  const top=hemisphere.color.clone(),base=hemisphere.groundColor.clone();
  const tint=new T.Color(),moonColor=new T.Color(settings.moonColor ?? '#80baff');
  const moon=air.axis;
  const horizontal=new T.Vector3(moon.x,0,moon.z).normalize();
  const altitude=Math.asin(moon.y);
  const radius=source?.position.distanceTo(source.target.position);
  let lastAmbient,lastColor,lastCloud;
  function update(lighting,weather){
    const amount=lighting.enabled ? lighting.ambient : 1;
    const color=lighting.enabled ? lighting.ambientColor ?? '#ffffff' : '#ffffff';
    const cloud=weather?.kind==='rain' ? weather.density : 0;
    if (lastAmbient===amount && lastColor===color && lastCloud===cloud) return false;
    const moved=lastAmbient!==amount;
    lastAmbient=amount;lastColor=color;lastCloud=cloud;
    const v=daylightAt(amount);
    light.value=v.light;twilight.value=v.twilight;day.value=v.day;overcast.value=cloud;
    tint.set(color);
    hemisphere.color.copy(top).lerp(new T.Color('#ebb8a3'),v.twilight)
      .lerp(new T.Color('#d5e8ff'),v.day).multiply(tint);
    hemisphere.groundColor.copy(base).lerp(new T.Color('#f9cb98'),v.twilight)
      .lerp(new T.Color('#fff1dd'),v.day).multiply(tint);
    hemisphere.intensity=ambient*amount*(1.54+v.day*.85);
    if (!source) return false;
    // Conservar el rumbo de Blender. El sol rasante se eleva durante el día.
    const angle=T.MathUtils.lerp(altitude,.19,v.twilight)+v.day*.64;
    const dir=axis.value.copy(horizontal).multiplyScalar(Math.cos(angle));
    dir.y=Math.sin(angle);
    dir.normalize();
    source.position.copy(source.target.position).addScaledVector(dir,radius);
    source.color.copy(moonColor).lerp(new T.Color('#ff9352'),v.twilight)
      .lerp(new T.Color('#fff1cd'),v.day);
    source.intensity=T.MathUtils.lerp(settings.moonPower,4.2+v.day*5.8,v.twilight)
      *v.light*(1-.45*cloud*v.twilight);
    if (moved) air.redirect(dir);
    return moved;
  }
  return {update,twilight};
}
