import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {installWicks} from './flames.js'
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

// Biblioteca de VTT-Revolution. Solo se importan las mallas.
// El encuentro asigna las reglas a las entidades de Atlas por separado.
export function biblioteca(renderer,{catalog,models},base){
const V=(...xyz)=>new T.Vector3(...xyz)
const cache=new Map()
const manager=new T.LoadingManager()
manager.setURLModifier(url=>{
 if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('El GLB debe ser autocontenido')
 return url
})
const loader=new GLTFLoader(manager)
async function parseModel(file){
 if(!/^[a-f0-9]{64}\.glb$/.test(file))throw Error('Referencia GLB inválida')
 const response=await fetch(new URL(file,base))
 if(!response.ok)throw Error('Modelo ausente: '+file)
 const buffer=await response.arrayBuffer()
 if(new DataView(buffer).getUint32(0,true)!==0x46546c67)throw Error('Se esperaba un GLB')
 return (await loader.parseAsync(buffer,'')).scene
}
function model(key){
 const file=models[key]
 if(!cache.has(file))cache.set(file,parseModel(file))
 return cache.get(file)
}
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
 return new T.CanvasTexture(c)
}
const glow=paint(128,128,g=>{
 const f=g.createRadialGradient(64,64,0,64,64,64)
 for(const [r,a] of [[0,.9],[.1,.55],[.32,.18],[1,0]])f.addColorStop(r,'rgba(255,166,58,'+a+')')
 g.fillStyle=f;g.fillRect(0,0,128,128)
})
const halo=new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending})


function sync(e){
 const {d,root}=e
 if(d.kind==='light'){
  for(const obj of e.toggles)obj.visible=d.on
  for(const {mat,power} of e.shades){
   mat.emissiveIntensity=d.on?power:0
   mat.opacity=d.on ? .75 : 1
  }
 }
 if(d.kind==='door'){
  e.leaf.quaternion.copy(e.closed).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),e.progress*d.angle*Math.PI/180))
 }
 root.updateMatrixWorld(true)
 renderer.shadowMap.needsUpdate=true
}
async function place(i){
 const d={...catalog[i.asset],...i.overrides}
 // Compatibilidad con exportaciones que empaquetaban piso y paredes juntos.
 if(d.kind==='hall')Object.assign(d,{kind:'floor',composite:true})
 const root=(await model(i.asset)).clone(true)
 new T.Matrix4().set(...i.matrix).decompose(root.position,root.quaternion,root.scale)
 const embedded=[]
 const e={...i,d,root,wicks:[],progress:+!!d.opened,toggles:[],shades:[],meshes:[]}
 if(d.kind==='door'){
  // El paño lateral y la banderola permanecen fijos.
  root.traverse(o=>{if(o.userData.role==='leaf')e.leaf=o})
  if(!e.leaf)throw Error('Falta la hoja de la puerta')
  e.closed=e.leaf.quaternion.clone()
 }
 root.traverse(o=>{
  if(o.isMesh){
   if(d.kind==='exterior'&&['sky','rooftops'].includes(o.userData.role)){
    // A painted panorama needs one texture sample and no lighting from the room.
    const mat=o.material
    o.material=new T.MeshBasicMaterial({map:mat.map,alphaTest:mat.alphaTest})
   }
   if(o.userData.role==='glazing'){
    o.material.depthWrite=false
    o.material.forceSinglePass=true
   }
   if(o.userData.role==='shade'){
    const mat=o.material=o.material.clone()
    e.shades.push({mat,power:mat.emissiveIntensity})
   }
   if(['rug','book','prop','floor','door','window'].includes(d.kind)&&o.material.map){
    o.material.map.anisotropy=4
    // Keep plank seams sharp at grazing angles. Microrelief can use ordinary mipmaps.
    if(d.kind!=='floor'){
     if(o.material.normalMap)o.material.normalMap.anisotropy=4
     if(o.material.roughnessMap)o.material.roughnessMap.anisotropy=4
    }
   }
   o.castShadow=d.light;o.receiveShadow=d.kind!=='exterior'
   e.meshes.push(o)

  }
  if(o.userData.role==='wick')e.wicks.push(o)
  if(o.userData.role==='flame')e.toggles.push(o)
  if(o.isPointLight){
   // Los artefactos del catálogo son decorado. Solo las luces ambientales
   // del escenario conservan su emisión importada.
   if(d.kind==='light')embedded.push(o)
   else {
    o.intensity*=4*Math.PI/683
    o.distance=d.dim||12
    if(d.kind!=='fill'&&!d.composite)configureShadow(o)
   }
  }
 })
 for(const lamp of embedded)lamp.removeFromParent()
 installWicks(e,halo)
 if(d.kind==='light')for(const mesh of e.meshes){
  if(!['shade','wick','flame'].includes(mesh.userData.role))continue
  const mat=mesh.material
  mat.transparent=true;mat.blending=T.NoBlending;mat.opacity=.75
  mat.forceSinglePass=true
  mesh.renderOrder=-10
 }
 sync(e)
 return e
}
 return {place,sync}
}
