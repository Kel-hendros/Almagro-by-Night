import * as T from 'three/webgpu'

// Each wick has its own local origin. Only the envelope above the wick moves.
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

const profiles=new WeakMap()
function profile(source){
 if(!profiles.has(source)){
  const geo=source.clone(),p=geo.attributes.position
  const fire=new T.Color(0xff8d27),core=new T.Color(0xfff6c2),colors=[]
  for(let i=0;i<p.count;i++){
   const f=Math.min(1,p.getY(i)/.084)
   const c=fire.clone().lerp(core,Math.exp(-14*(f-.31)**2))
   colors.push(...c.multiplyScalar(2.4).toArray())
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  profiles.set(source,geo)
 }
 return profiles.get(source)
}
export function installWicks(e,halo){
 e.fires=e.wicks.map((flame,i)=>{
  flame.geometry=profile(flame.geometry)
  flame.material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const aura=new T.Sprite(halo.clone())
  aura.material.color.setHex(0xffa448)
  aura.scale.setScalar(.68)
  aura.userData.candle=true
  flame.parent.add(aura)
  aura.position.copy(flame.position);aura.position.y+=.034
  e.toggles.push(flame,aura)
  const seed=parseInt(e.id.slice(0,6),16)*.00013+i*2.399
  return {flame,aura,seed,base:flame.quaternion.clone(),scale:flame.scale.clone()}
 })
 for(const lamp of e.lamps)if(e.fires.length)lamp.userData.candle=true
}
const tilt=new T.Euler(),q=new T.Quaternion()
export function animateWicks(entries,t){
 for(const e of entries){
  if(!e.fires.length||!e.d.on)continue
  let total=0
  for(const {flame,aura,seed:s,base,scale} of e.fires){
   const phase=t*(3.4+.56*Math.cos(s))+s
   const sway=.072*Math.sin(phase)+.033*Math.sin(t*8.7+2*s)+.012*Math.cos(t*14.3+s)
   const flutter=.059*Math.sin(phase*1.49)+.031*Math.cos(t*12.2+s)+.016*Math.sin(17*t+3*s)
   const strength=reduced.matches?0:flutter
   tilt.set(reduced.matches?0:.046*Math.cos(phase*1.3),0,reduced.matches?0:sway)
   flame.quaternion.copy(base).multiply(q.setFromEuler(tilt))
   flame.scale.set(scale.x*(1-.32*strength),scale.y*(1+strength),scale.z*(1-.32*strength))
   aura.material.opacity=.57*(1+strength)
   total+=strength
  }
  // One stable pool of light per fixture. Small variations average across the wicks.
  for(const lamp of e.lamps)lamp.intensity=lamp.userData.cd*(1+total/e.fires.length)
 }
}
