// Ejecutar desde la raíz con Node 24+ y Python 3.9+.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const moduleAt = name => import(pathToFileURL("features/chronicle-detail/scenario/" + name + ".js"));
const { archive } = await moduleAt("archive");
const { normalize } = await moduleAt("manifest");
const base = {
  format:"babn.blender/0.3", name:"Salón", image:"fondo.png", width:800, height:400,
  grid:{grid_size:100,grid_meters_per_cell:0.5,grid_offset_x:4},
  assets:{silla:{assetId:"silla",name:"Silla",sizeMeters:[1,0.5],pivot:[0,0.5],
    image:"silla.png",defaults:{kind:"prop",move:true}}},
  instances:[{id:"a",x:100,y:90,assetId:"silla",rotation:90,scale:[2,1],z:1,parent:"b"},
    {id:"b",x:400,y:120,assetId:"silla",locked:true}],
  map_walls:[{type:"door",x1:50,y1:10,x2:80,y2:10,is_open:true},
    {type:"solid",x1:80,y1:10,x2:90,y2:10,blocks:"movement"}],
  map_lights:[{id:"a",x:100,y:90,bright:1,dim:3,hidden:true}],
  map_pins:[{id:"b",x:400,y:120,body:"Ver [[private|carta]]",data:{revealMeters:1,character_id:"private"}}],
  discoveries:[{kind:"pin",target:"b",mode:"pause"}],
  map_tokens:[{name:"private"}], initiative:["private"], explored:"private"
};
const { plan, assets } = normalize(base);
assert.equal(assets.size,1);
assert.equal(plan.instances[0].id,"b");
assert.equal(plan.instances[0].locked,true);
const item = plan.instances[1];
assert.equal(item.parent,"b");
assert.ok(Math.abs(item.x-100)<1e-6 && item.y===290);
assert.equal(item.width,4);
assert.equal(item.aspect,4);
assert.equal(item.movement,true);
assert.equal(plan.walls[0].is_open,true);
assert.equal(plan.walls[0].wall_height,null);
const elevated = normalize({...base,
  map_walls:[{...base.map_walls[0],elevation:-1,wall_height:2.5}],
  map_lights:[{...base.map_lights[0],elevation:1.7}]}).plan;
assert.equal(elevated.walls[0].elevation,-1);
assert.equal(elevated.walls[0].wall_height,2.5);
assert.equal(elevated.lights[0].elevation,1.7);
assert.throws(() => normalize({...base,map_walls:[{...base.map_walls[0],wall_height:0}]}));
assert.equal(plan.walls[1].blocks,"movement");
assert.equal(plan.lights[0].hidden,true);
assert.equal(plan.pins[0].data.revealMeters,1);
assert.equal(plan.pins[0].mode,"pause");
assert.equal(plan.pins[0].body,"Ver carta");
assert.ok(!JSON.stringify(plan).includes("private"));
for (const change of [
  d=>d.format="unknown", d=>d.grid.grid_size=0, d=>d.instances[0].x=Infinity,
  d=>d.instances[0].parent="c", d=>d.instances[1].parent="a", d=>d.instances[1].id="a",
  d=>d.assets={}, d=>d.assets.silla.defaults.kind="npc", d=>d.map_walls[0].locked=true,
  d=>d.discoveries[0].target="c", d=>d.map_lights[0].dim=-1
]) {
  const bad = structuredClone(base);
  change(bad);
  assert.throws(()=>normalize(bad),/Dato inválido/);
}
const folder = mkdtempSync(join(tmpdir(),"babn-test-"));
try {
  const source = join(folder,"Escena.babn.json"), target = join(folder,"Salón.babn");
  writeFileSync(source,JSON.stringify(base));
  for (const path of ["fondo.png","silla.png","private.png"]) writeFileSync(join(folder,path),path);
  execFileSync("python3",["scripts/package-scenario.py",source,target]);
  const data=readFileSync(target);
  const zip=await archive(new Blob([data]));
  assert.equal(zip.manifest.format,"babn.scenario/1");
  assert.equal(zip.manifest.map_tokens,undefined);
  assert.deepEqual(normalize(zip.manifest).plan,plan);
  assert.equal(new TextDecoder().decode(await zip.read("silla.png")),"silla.png");
  await assert.rejects(zip.read("private.png"),/Falta/);
  await assert.rejects(archive(new Blob([data.subarray(0,-2)])));
  const header=data.indexOf(Buffer.from([80,75,1,2]));
  data[header+16] ^= 1;
  await assert.rejects(archive(new Blob([data])),/dañado/);
} finally {
  rmSync(folder,{recursive:true,force:true});
}
console.log("OK escenario, escala, pivote, estados, vínculos, privacidad, archivos incompletos y CRC");
