// Sin navegador ni base. Cambiar el conjunto visible no debe invalidar los
// programas gráficos ni dejar iluminando los focos que se acaban de ocultar.
import assert from 'node:assert/strict';
import { sceneLights } from '../../map-engine/src/volume/emitters.js';

const lights=[];
const sync=sceneLights({add:light=>lights.push(light)},[100,200],100);
const sources=Array.from({length:40},(_,i)=>({
  key:'light:'+i,x:100*(i+1),y:300,dim:400,intensity:i+1,elevation:1.5,
}));
const state={lights:Object.fromEntries(sources.map((_,i)=>[i,{color:i===2?'#ff0000':'#00ff00'}]))};
const show=(indices,scale=1,extra=[])=>sync({
  state,snapshot:{lights:[...sources,...extra]},visible:x=>indices.includes(x/100-1),
},scale);

show([0,1,2]);
assert.equal(lights.length,4);
const initial=[...lights];
show([2],2);
assert.deepEqual(lights[0].position.toArray(),[2,3,1]);
assert.equal(lights[0].color.getHex(),0xff0000);
assert.equal(lights[0].distance,4);
assert.equal(lights[0].intensity,60);
assert(lights.every((light,i)=>light===initial[i] && light.visible && light.castShadow &&
  light.shadow.autoUpdate===(i===0) && (i===0 || light.intensity===0)));
show([]);
assert(lights.every(l=>l.intensity===0 && !l.shadow.autoUpdate));
show([1,3,5,7,9]);
assert.equal(lights.length,5);
assert(lights.every(l=>l.intensity>0 && l.shadow.autoUpdate));
show([1],1,[{...sources[1],key:'token:pj',color:[1,.5,0]},{...sources[1],darkness:true}]);
assert.equal(lights.length,6);
assert.equal(lights[5].castShadow,false);
assert.equal(lights[5].intensity,10);
show([3,4]);
assert.equal(lights[5].intensity,0);
assert.deepEqual(lights.filter(l=>l.intensity>0).map(l=>l.intensity),[20,25]);
console.log('OK luces, sombras y cambio de visibilidad sin recrear los focos');
