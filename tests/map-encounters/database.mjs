import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const q = async (text) => (await db.query(text)).rows;
const run = async (text) => {
  try {
    return await db.exec(text);
  } catch (e) {
    console.error(e.message, e.position, text.slice(+e.position - 90, +e.position + 100));
    process.exit(1);
  }
};
const id = (n) => "10000000-0000-4000-9000-" + String(n).padStart(12, "0");
const [n, p, x, c, legacy] = [1, 2, 3, 4, 5].map(id);
await run(`
create role anon;
create role authenticated;
create schema auth;
create schema realtime;
create table auth.users(id uuid primary key);
insert into auth.users values ('${n}'), ('${p}'), ('${x}');
create function auth.uid() returns uuid language sql stable as $$select current_setting('app.actor')::uuid$$;
create table public.chronicles(id uuid primary key);
insert into public.chronicles values ('${c}');
create table public.character_sheets(id uuid primary key, data jsonb default '{}', updated_at timestamptz);
create table public.chronicle_characters(chronicle_id uuid,character_sheet_id uuid);
create table public.chronicle_entities(id uuid primary key,chronicle_id uuid,kind text,props jsonb,archived_at timestamptz,updated_at timestamptz);
create table public.encounters(id uuid primary key default gen_random_uuid(), user_id uuid, chronicle_id uuid, name text, status text, data jsonb,created_at timestamptz default now());
insert into public.encounters(id,chronicle_id,name,status) values ('${legacy}','${c}','Viejo','in_game');
alter table public.encounters enable row level security;
create policy encounters_select_policy on public.encounters for select to authenticated using(status='in_game');
create function public.is_narrator_or_chronicle_owner(chronicle_id uuid) returns bool language sql stable as $$select auth.uid()='${n}' and chronicle_id='${c}'$$;
create function public.get_my_chronicle_ids() returns setof uuid language sql stable as $$select '${c}'::uuid where auth.uid() in ('${n}','${p}')$$;
create function public.get_my_character_sheet_ids() returns setof uuid language sql stable as $$select id from public.character_sheets where id=auth.uid()$$;
create table realtime.messages(topic text,event text);
create function realtime.topic() returns text language sql as $$select current_setting('app.topic')$$;
create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$insert into realtime.messages values($3,$2)$$;
create publication supabase_realtime;
grant usage on schema auth, realtime to authenticated;
`);
await run(fs.readFileSync("sql/map_scenes.sql", "utf8"));
const opacityMigration = fs.readFileSync("sql/map_grid_opacity.sql", "utf8");
await run(opacityMigration);
await run(opacityMigration);
const scaleMigration = fs.readFileSync("sql/map_grid_scale.sql", "utf8");
await run(scaleMigration);
await run(scaleMigration);
await run(fs.readFileSync("encounter_bridge.sql", "utf8").split("-- 3. RPC")[0]);
const active = async () =>
  (await q("select public.get_active_encounter_for_chronicle('" + c + "') active"))[0].active;
await run(fs.readFileSync("sql/map_tokens_vision_light.sql", "utf8"));
const initiative = fs.readFileSync("sql/map_initiative.sql", "utf8");
const migration = fs.readFileSync("sql/map_encounters.sql", "utf8");
await run(migration);
await run(migration);
await run(initiative);
await run(initiative);
const healthSql = fs.readFileSync("sql/map_health.sql", "utf8");
await run(healthSql);
await run(healthSql);
const magicSql = fs.readFileSync("sql/map_magic.sql","utf8");
await run(magicSql);
await run(magicSql);
await run(
  `grant select,insert,delete,update on all tables in schema public to authenticated; set role authenticated; set app.actor='${n}';`,
);
const as = (who) => q(`set app.actor='${who}'`);
const create = async (name) =>
  (await q(`select public.create_map_encounter('${c}', '${name}') pair`))[0].pair;
const update = (e, status) => q(`select public.set_map_encounter_status('${e.id}', '${status}')`);
const count = async (table) => (await q("select * from " + table)).length;
const first = await create(" Castelar ");
const second = await create("Estación");
const opacity = async (scene) => (await q("select grid_opacity from map_scenes where id='" + scene + "'"))[0].grid_opacity;
const setOpacity = (value) => q("update map_scenes set grid_opacity=" + value + " where id='" + first.scene_id + "'");
for (const value of [33, 67, 100, 0]) {
  await setOpacity(value);
  assert.equal(await opacity(first.scene_id), value);
}
assert.equal(await opacity(second.scene_id), 67);
await assert.rejects(setOpacity(101), { code: "23514" });
const scale = async (scene) => (await q("select grid_meters_per_cell as meters from map_scenes where id='" + scene + "'"))[0].meters;
const setScale = (meters) => q("update map_scenes set grid_meters_per_cell=" + meters + " where id='" + first.scene_id + "'");
assert.equal(await scale(first.scene_id), 1);
for (const invalid of [0, -1, "'NaN'", "'Infinity'"]) await assert.rejects(setScale(invalid), { code: "23514" });
await setScale(1.5);
assert.equal(await scale(first.scene_id), 1.5);
assert.equal(await scale(second.scene_id), 1);
assert.equal(await count("encounters"), 2);
assert.equal(await active(), null);
await assert.rejects(update({ id: legacy }, "archived"), { code: "42501" });
assert.equal(await count("map_scenes"), 2);
assert.equal((await q("select name from map_scenes where id='" + first.scene_id + "'"))[0].name, "Castelar");
await assert.rejects(
  q("update map_scenes set status='in_game' where id='" + first.scene_id + "'"),
  /coincidir/,
);
await assert.rejects(
  q("update map_scenes set encounter_id=null where id='" + first.scene_id + "'"),
  /reasignar/,
);
await q("delete from map_scenes where id='" + first.scene_id + "'");
assert.equal(await count("map_scenes"), 2);
const rename = (value) => q("select public.rename_map_encounter('" + first.id + "', '" + value + "')");
await assert.rejects(rename("   "), { code: "22023" });
await rename("  Castelar de noche  ");
assert.equal(
  (await q("select name from map_scenes where id='" + first.scene_id + "'"))[0].name,
  "Castelar de noche",
);
await update(first, "ready");
await as(p);
assert.equal(await count("map_scenes"), 0);
assert.equal(await count("encounters"), 0);
await assert.rejects(create("Otro"), { code: "42501" });
await assert.rejects(update(first, "in_game"), { code: "42501" });
await as(n);
await update(first, "in_game");
await assert.rejects(update(second, "in_game"), { code: "23505" });
await as(p);
assert.equal(await count("encounters"), 1);
assert.equal(await count("map_scenes"), 1);
const role = async () => (await q("select public.map_scene_role('" + first.scene_id + "') as role"))[0].role;
assert.equal(await role(), "player");
await setOpacity(100);
assert.equal(await opacity(first.scene_id), 0);
await setScale(3);
assert.equal(await scale(first.scene_id), 1.5);
await assert.rejects(rename("Cambio del jugador"), { code: "42501" });
assert.equal((await active()).name, "Castelar de noche");
assert.equal((await active()).id, first.id);
await as(x);
assert.equal(await active(), null);
assert.equal(await role(), null);
assert.equal(await count("encounters"), 0);
assert.equal(await count("map_scenes"), 0);
await as(n);
// Un rol controla los cambios de iniciativa. Sólo se comparte el resultado.
await q(`insert into character_sheets values ('${p}'), ('${x}')`);
const add = (tid, sheet, resource = null) => q(`insert into map_tokens(id,scene_id,name,x,y,character_sheet_id,resource)
 values ('${tid}','${first.scene_id}','Selene',0,0,${sheet ? "'" + sheet + "'" : "null"},${resource ? "'" + JSON.stringify(resource) + "'" : "null"})`);
const change = async (action, target, value, previous = null) => (await db.query(
  "select change_map_initiative($1,$2,$3,$4,$5) d", [first.id, action, target, value, previous ? JSON.stringify(previous) : null])).rows[0].d;
await q(`insert into chronicle_characters values ('${c}','${p}')`);
await add(id(7),p);
await add(id(8),null,{kind:"decor"});
await add(id(9),null,{kind:"object"});
await add(id(10),null,{kind:"archetype"});
await q(`insert into chronicle_entities(id,chronicle_id,kind,props) values ('${id(19)}','${c}','npc','{"groups":[],"maxHealth":4}')`);
await add(id(11),null,{kind:"npc",entityId:id(19)});
await add(id(12),p);
assert.equal((await active()).instances.length,3);
const trait = (key,value,token=7) => db.query("select change_map_trait($1,$2,$3,$4)",[first.id,id(token),key,value]);
const caster = async () => (await active()).instances.find(i => i.characterSheetId===p);
await as(p);
await assert.rejects(trait("hidden",1,10),{code:"42501"});
await assert.rejects(trait("power_obfuscation_veil",1),{code:"42501"});
await assert.rejects(trait("whatever",1),{code:"22023"});
await trait("prone",1);
await as(n);
await q(`update character_sheets set data='{"disciplines":[{"id":29,"level":1},{"id":27,"level":3},{"id":10,"level":1},{"id":44,"level":1}]}' where id='${p}'`);
await trait("hidden",1);
await as(p);
await trait("power_obfuscation_veil",1);
await trait("power_obfuscation_veil",0);
assert.equal((await caster()).conditions.hidden,true);
await trait("hidden",0);
await trait("power_obfuscation_veil",1);
await trait("power_obfuscation_veil",0);
assert.ok(!(await caster()).conditions.hidden);
assert.equal((await caster()).conditions.prone,true);
await trait("power_fly",1);
assert.equal((await caster()).conditions.flying,true);
await trait("power_quietus_silence_sphere",1);
await trait("power_obtenebration_night_shroud",3.5);
assert.equal((await caster()).effects.night_shroud,3.5);
assert.equal((await caster()).effects.silence_sphere,true);
await assert.rejects(trait("power_obtenebration_tentacles",13),{code:"22023"});
await trait("power_obtenebration_tentacles",2);
assert.equal((await active()).instances.length,5);
assert.equal((await q("select count(*)::int n from map_tokens where image_url='images/map-powers/brazo-del-abismo.webp'"))[0].n,2);
const follow = async (follower, leader) => (await db.query(
  "select set_map_follower($1,$2,$3) d",[first.id,follower,leader])).rows[0].d;
const arms = (await active()).instances.filter(row => row.isSummon);
assert.equal(arms.length,2);
assert(arms.every(i=>i.followsId===id(7) && i.initiative==null));
await assert.rejects(follow(id(10),id(7)), {code:"42501"});
await as(n);
await assert.rejects(follow(arms[0].id,id(10)), {code:"22023"});
await assert.rejects(follow(id(7),id(7)), {code:"22023"});
await assert.rejects(follow(id(7),id(43)), {code:"22023"});
const withScore=await change("score",id(7),0);
let turn=await change("advance",id(7),1,withScore);
for (const arm of arms) {
  turn=await change("advance",arm.id,1,turn);
  assert.equal(turn.activeInstanceId,arm.id);
}
await assert.rejects(change("score",arms[0].id,99),{code:"22023"});
await change("reset",null,null,turn);
await change("score",id(10),20);
const paired=await follow(id(10),id(7));
await assert.rejects(follow(id(7),id(10)),{code:"22023"});
await assert.rejects(change("advance",id(10),1,paired),{code:"22023"});
const restored=await follow(id(10),null);
assert.equal(restored.instances.find(i=>i.id===id(10)).initiative,20);
const nested=await follow(id(7),id(10));
await change("advance",arms[0].id,1,nested);
await as(p);
assert.equal(await change("sheet",p,27),null);
await as(n);
const detached=await follow(id(7),null);
await change("reset",null,null,detached);
console.log("OK: seguidores, límites de permisos, turnos sin tirada, cadenas, ciclos e iniciativa propia");
// Otro invocador no reutiliza los números, ni se renumera al retirar la primera tanda.
const armNames = async () => (await q("select name from map_tokens where resource->>'summonType'='tentacle' order by name")).map(r=>r.name);
await as(n);
await trait("power_obtenebration_tentacles",1,10);
assert.deepEqual(await armNames(),["Tentáculo 1","Tentáculo 2","Tentáculo 3"]);
await as(p);
await trait("power_obtenebration_tentacles",0);
assert.deepEqual(await armNames(),["Tentáculo 3"]);
await as(n);
await trait("power_obtenebration_tentacles",0,10);
await as(p);
assert.equal((await active()).instances.length,3);
await as(n);
const magicTurn = await change("score",id(10),10);
await change("advance",id(10),1,magicTurn);
await as(p);
await assert.rejects(trait("power_obfuscation_veil",1),{code:"42501"});
await trait("power_quietus_silence_sphere",0);
await as(n);
await change("reset",null,null,(await q("select data from encounters where id='" + first.id + "'"))[0].data);
console.log("OK: permisos, estados, Ofuscación, Vuelo, áreas y Brazos del Abismo");
const adjust = async (token, type, delta, expected = [0,0,0]) =>
  (await db.query("select change_map_health($1,$2,$3,$4,$5) as wounds", [first.id, id(token), type, delta, expected])).rows[0].wounds;
await as(p);
await assert.rejects(adjust(7,1,1), {code:"42501"});
await as(n);
await assert.rejects(adjust(9,2,1), {code:"22023"});
await add(id(14),x);
await assert.rejects(adjust(14,2,1), {code:"42501"});
await q(`delete from map_tokens where id='${id(14)}'`);
await add(id(15),null,{kind:"archetype",maxHealth:7,health:7});
assert.deepEqual(await adjust(10,2,1),[0,1,0]);
await assert.rejects(adjust(10,3,2),{code:"40001"});
await assert.rejects(adjust(10,3,-1,[0,1,0]),{code:"22023"});
await assert.rejects(adjust(10,1,7,[0,1,0]),{code:"22023"});
assert.equal((await q(`select resource from map_tokens where id='${id(15)}'`))[0].resource.health,7);
assert.deepEqual(await adjust(10,2,-1,[0,1,0]),[0,0,0]);
await q(`delete from map_tokens where id='${id(15)}'`);
assert.deepEqual(await adjust(11,3,4),[0,0,4]);
assert.deepEqual((await q(`select props from chronicle_entities where id='${id(19)}'`))[0].props,
  {groups:[],health:0,maxHealth:4,wounds:[0,0,4]});
await adjust(11,3,-4,[0,0,4]);
await q(`update character_sheets set data='{"nombre":"Selene"}' where id='${p}'`);
assert.deepEqual(await adjust(7,1,2),[2,0,0]);
assert.deepEqual(await adjust(12,2,1,[2,0,0]),[2,1,0]);
const wounded=(await q(`select data from character_sheets where id='${p}'`))[0].data;
assert.equal(wounded.nombre,"Selene");
assert(wounded.mapHealthRevision);
assert.equal(wounded["magullado-value"],"2");
assert.equal(wounded["lastimado-value"],"1");
assert.deepEqual(await adjust(7,2,-1,[2,1,0]),[2,0,0]);
console.log("OK: daño manual, curación, tipos, crónica, copias, ficha y escritura simultánea");
await as(x);
await assert.rejects(change("sheet",p,14), {code:"42501"});
await as(p);
assert.equal((await change("sheet",p,0)).instances.find(i=>i.isPC).initiative,0);
await assert.rejects(change("sheet",x,14), {code:"42501"});
await assert.rejects(change("score",id(7),14), {code:"42501"});
await assert.rejects(change("advance",id(7),1), {code:"42501"});
await assert.rejects(change("reset",null,null), {code:"42501"});
const rolled=await change("sheet",p,14);
await as(n);
const scored=await change("score",id(10),12);
assert.equal(scored.instances.find(i=>i.isPC).initiative,14);
await assert.rejects(change("advance",id(7),1,rolled), {code:"40001"});
await change("advance",id(7),1,scored);
assert.equal((await active()).activeInstanceId,id(7));
await q(`delete from map_tokens where id='${id(7)}'`);
const pc=(await active()).instances.find(i=>i.isPC);
assert.equal(pc.mapTokenId,id(12));
assert.equal(pc.initiative,14);
await q(`update map_tokens set hidden=true where id='${id(12)}'`);
const hidden = await active();
assert.equal(hidden.activeInstanceId,id(7));
assert.equal(hidden.instances.find(i=>i.isPC).initiative,14);
assert.equal(hidden.instances.find(i=>i.isPC).visible,false);
await as(p);
await assert.rejects(trait("prone",1,12),{code:"42501"});
const hiddenRoll=await change("sheet",p,18);
assert.equal(hiddenRoll.instances.find(i=>i.isPC).initiative,18);
await assert.rejects(change("advance",id(7),2), {code:"42501"});
await as(n);
const npcTurn=await change("advance",id(10),1,hiddenRoll);
const hiddenTurn=await change("advance",id(7),2,npcTurn);
assert.equal(hiddenTurn.activeInstanceId,id(7));
await q(`update map_tokens set hidden=false where id='${id(12)}'`);
const revealed=await active();
assert.equal(revealed.activeInstanceId,id(7));
assert.equal(revealed.round,2);
assert.equal(revealed.instances.find(i=>i.isPC).initiative,18);
assert.deepEqual(revealed.instances.map(i=>i.id),hidden.instances.map(i=>i.id));
const now=await change("score",id(10),16);
const cleared=await change("reset",null,null,now);
assert(cleared.instances.every(i=>i.initiative==null));
const lastRoll=await change("score",id(7),5);
await change("advance",id(7),1,lastRoll);
await q(`delete from map_tokens where id='${id(12)}'`);
assert.equal((await active()).activeInstanceId,null);
assert(!(await active()).instances.some(i=>i.isPC));
console.log("OK: tokens, iniciativa de ficha, propiedad, duplicados, turnos y cambios concurrentes");
await update(first, "archived");
await as(p);
assert.equal(await role(), null);
assert.equal(await count("map_scenes"), 0);
assert.equal(await count("encounters"), 0);
await q("reset role");
assert.deepEqual(
  await q("select topic,event from realtime.messages"),
  Array(2).fill({ topic: "mesa:" + c, event: "changed" }),
);
await q("delete from encounters where id='" + first.id + "'");
assert.equal(await count("map_scenes"), 1);
assert.equal((await q("select status from encounters where id='" + legacy + "'"))[0].status, "in_game");
console.log("OK: SQL x2, roles, creación, bloqueo, estado, exclusividad, avisos, archivo y cascada");
await db.close();
