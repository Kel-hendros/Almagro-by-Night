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
const id = (n) => "10000000-0000-4000-9000-00000000000" + n;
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
create table public.character_sheets(id uuid primary key);
create table public.encounters(id uuid primary key default gen_random_uuid(), user_id uuid, chronicle_id uuid, name text, status text, data jsonb,created_at timestamptz default now());
insert into public.encounters(id,chronicle_id,name,status) values ('${legacy}','${c}','Viejo','in_game');
alter table public.encounters enable row level security;
create policy encounters_select_policy on public.encounters for select to authenticated using(status='in_game');
create function public.is_narrator_or_chronicle_owner(chronicle_id uuid) returns bool language sql stable as $$select auth.uid()='${n}' and chronicle_id='${c}'$$;
create function public.get_my_chronicle_ids() returns setof uuid language sql stable as $$select '${c}'::uuid where auth.uid() in ('${n}','${p}')$$;
create function public.get_my_character_sheet_ids() returns setof uuid language sql stable as $$select id from public.character_sheets$$;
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
const migration = fs.readFileSync("sql/map_encounters.sql", "utf8");
await run(migration);
await run(migration);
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
