// Ejecutar desde la raíz después de compilar map-engine. No se conecta a la base.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => route.request().isNavigationRequest()
    ? route.fulfill({ contentType: "text/html", body: '<body style="margin:0"><div id="map" style="height:100vh"></div></body>' })
    : route.abort());
  await page.goto("http://localhost/");
  await page.addScriptTag({ path: resolve("map-engine/dist/abn-map-engine.js") });
  await page.addScriptTag({ path: resolve("features/map-scene/exploration.js") });
  await page.addScriptTag({ path: resolve("features/map-scene/discovery.js") });
  await page.addScriptTag({ path: resolve("features/map-scene/turn-movement.js") });
  const { from, to } = await page.evaluate(async () => {
    const { MapView, openScene } = window.ABNMapEngine;
    const ns = window.ABNMapScene;
    ns.atlasControls = { icon: () => document.createElement("span") };
    const tables = {
      map_scenes: { id: "test", grid_size: 50, grid_type: "square", grid_meters_per_cell: 1,
        grid_offset_x: 0, grid_offset_y: 0, lighting_enabled: true, ambient: 1, status: "in_game" },
      map_tokens: ["pj", "enemy"].map((id,i) => ({ id, name: id, x: 225 + i * 500, y: 375, size: 1,
        color: 0xff0000, character_sheet_id: i ? null : "sheet" })),
      // Una cortina deja pasar al PJ y corta la línea de visión.
      map_walls: [{ id: "w", x1: 475, y1: 0, x2: 475, y2: 800, type: "solid", passable: true }],
      map_explored: null,
    };
    const client = {
      realtime: { async setAuth() {} },
      from(table) {
        return { data: tables[table] ?? [], select() { return this; }, eq() { return this; },
          order() { return this; }, maybeSingle() { return this; } };
      },
      rpc(name, args) {
        if (name === "map_explore") return new Promise(resolve => {
          window.pending = args;
          window.commit = ok => {
            window.pending = null;
            resolve(ok ? { data: { meters: args.p_meters } } : { error: { code: "40001" } });
          };
        });
        return { data: name === "map_scene_role" ? "player" : ["sheet"] };
      },
      channel() { return { on() { return this; }, subscribe() {}, send() {} }; },
    };
    const container = document.getElementById("map");
    let ex, movement, discovery;
    const view = await MapView.create({
      container, playerView: () => true, canEdit: () => false,
      controlsToken: t => t.id === "pj", canMove: t => t.id === "pj" && !!ex?.canMove(t),
      onSight: visible => discovery?.checkSight(visible),
      limitDrag: (id, point) => ex.limit(id, point),
      onTokenDrop: (id, x, y) => ex.drop(id, x, y),
    });
    const scene = await openScene({ client, sceneId: "test", view });
    const panel = document.body.appendChild(document.createElement("div"));
    const options = { opening: { scene, view }, panel, gm: () => false, preview: () => false, notify() {} };
    movement = ns.turnMovement.bind(options);
    ex = ns.exploration.bind({ ...options, movement, apply: result => { window.spent = result.meters; } });
    const row = { id: "pj", name: "PJ", isPC: true, canRead: true, token: view.store.getState().tokens.pj,
      profile: { combatRange: { free: 10, max: 20 } },
      explore: { leader: "pj", key: "r1", step: 0, round: 1, meters: 0 } };
    ex.render({ exploreId: "r1", instances: [row] }, [row]);
    panel.innerHTML = '<button id="map-turns-pause"></button>';
    window.hits = [];
    const snapshot = { exploreId:"r1", instances:[
      { ...row, mapTokenId:"pj", characterSheetId:"sheet" }, { mapTokenId:"enemy", visible:true }
    ], discoveries: {
      "pin:chapel":{ kind:"pin", id:"chapel", x:700, y:375, mode:"notify", key:"pin" },
      "npc:enemy":{ kind:"npc", id:"enemy", mode:"pause", key:"npc" },
    }};
    window.supabase = { async rpc(method, args) {
      window.hits.push([method,args.p_target,args.p_actor]);
      snapshot.discoveries[args.p_kind+":"+args.p_target].firedBy = args.p_actor;
      return { data:snapshot };
    }};
    discovery = ns.discovery.bind({ ...options, element: tag => document.createElement(tag),
      apply: latest => discovery.render(latest) });
    discovery.render(snapshot);
    view.setTool("move");
    view.viewport.moveCenter(475,375);
    view.viewport.setZoom(1, true);
    const screen = x => { const p = view.viewport.toScreen(x,375); return [p.x,p.y]; };
    window.remote = on => on ? view.showRemoteDrag("pj",625,375) : view.endRemoteDrag("pj");
    window.combat = () => {
      ex.render({ activeInstanceId: "pj" }, []);
      view.showRemoteDrag("pj",225,375);
    };
    window.statusOfSight = async () => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { seen: view.centerToken("enemy"), x: view.store.getState().tokens.pj.x };
    };
    view.followToken("pj", x => { window.shown = x; });
    return { from: screen(225), to: screen(625) };
  });
  const unchanged = async () => {
    assert.deepEqual(await page.evaluate(() => window.statusOfSight()), { seen: false, x: 225 });
    assert.deepEqual(await page.evaluate(() => window.hits), []);
  };
  const drag = async () => {
    await page.waitForFunction(x => Math.abs(window.shown - x) < 1, from[0], { timeout: 4000 });
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 8 });
    await page.waitForFunction(x => Math.abs(window.shown - x) < 1, to[0], { timeout: 4000 });
    await unchanged();
  };
  await unchanged();
  await page.evaluate(() => window.remote(true));
  await unchanged();
  await page.evaluate(() => window.remote(false));
  await drag();
  await page.mouse.move(...from, { steps: 8 });
  await page.mouse.up();
  await unchanged();
  assert.equal(await page.evaluate(() => window.pending.p_meters), 0);
  await page.evaluate(() => window.commit(true));
  for (const accepted of [false, true]) {
    await drag();
    await page.mouse.up();
    await unchanged();
    assert.equal(await page.evaluate(() => window.pending.p_meters), 8);
    await page.evaluate(ok => window.commit(ok), accepted);
    if (!accepted) await unchanged();
  }
  assert.equal(await page.evaluate(() => window.spent), 8);
  assert.deepEqual(await page.evaluate(() => window.statusOfSight()), { seen: true, x: 625 });
  await page.waitForFunction(() => window.hits.length >= 2, null, { timeout: 4000 });
  assert.deepEqual(await page.evaluate(() => window.hits), [
    ["map_discovery","enemy","pj"], ["map_discovery","chapel","pj"],
  ]);
  // En combate la visión vuelve a acompañar la previsualización del arrastre.
  await page.evaluate(() => window.combat());
  assert.deepEqual(await page.evaluate(() => window.statusOfSight()), { seen: false, x: 625 });
  await page.evaluate(() => window.remote(false));
  assert.deepEqual(await page.evaluate(() => window.statusOfSight()), { seen: true, x: 625 });
  assert.deepEqual(errors, []);
  console.log("OK: la cortina solo revela al enemigo después de pagar el recorrido confirmado");
} finally {
  await browser.close();
}
