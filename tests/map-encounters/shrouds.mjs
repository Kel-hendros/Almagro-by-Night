// Ejecutar desde la raíz después de compilar map-engine. Sin conexión a Supabase.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setContent('<body style="margin:0"><div id="map" style="height:100vh"></div></body>');
  await page.addScriptTag({ path: resolve("map-engine/dist/abn-map-engine.js") });
  await page.evaluate(async () => {
    const view = await window.ABNMapEngine.MapView.create({
      container: document.querySelector("#map"), canEdit: () => false, playerView: () => true,
      controlsToken: t => t.id === "pj", canMove: t => t.id === "pj",
      onTokenDrop: (id, x, y) => { window.drop = { id, x, y }; },
    });
    await view.setBackground(null);
    const grid = { ...view.store.getState().grid, size: 50, metersPerCell: 1 };
    const token = (id, x, y) => ({ id, name: id, x, y, size: 1, color: 0x3388aa });
    const lamp = { id: "lamp", x: 225, y: 375, bright: 14, dim: 16, intensity: 1, animation: "none", color: "#ffffff" };
    const mask = { id: "m", casterId: "otro", x: 475, y: 375, diameter: 3, exempt: false };
    window.check = async ({ eye = 225, lights = [], ambient = 1, own = false, follower = false, enabled = true,
      off = false, extra = false, x = 475, y = 375, meters = 1, walls = [] }) => {
      const tokens = [{ ...token("pj", eye, 375), characterSheetId: "sheet" },
        token("target", 725, 375), token("side", 225, 175), token("inside", 475, 375)];
      view.store.getState().replaceScene({ grid: { ...grid, metersPerCell: meters }, tokens, walls,
        lights: lights.map(l => ({ ...lamp, ...l })), lighting: { enabled, ambient } });
      const shrouds = [{ ...mask, x, y, casterId: own ? "pj" : "otro", exempt: own || follower }];
      if (extra) shrouds.push({ ...mask, id: "second", x: 525 });
      view.setShrouds(off ? [] : shrouds);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return tokens.filter(t => view.centerToken(t.id)).map(t => t.id);
    };
    window.dragLocations = async () => {
      view.setTool('move');
      view.viewport.moveCenter(475,375);
      view.viewport.setZoom(1, true);
      await new Promise(resolve => {
        const stop = view.followToken("pj", (x, y) => {
          const p = view.viewport.toScreen(225,375);
          if (Math.hypot(p.x-x, p.y-y)<1) requestAnimationFrame(() => { stop(); resolve(); });
        });
      });
      return [225,625].map(x => {
        const p = view.viewport.toScreen(x,375);
        return [p.x,p.y];
      });
    };
  });
  const check = args => page.evaluate(input => window.check(input), args);
  const all = ["pj","target","side","inside"];
  const near = ["pj","side"];
  assert.deepEqual(await check({ off:true }), all);
  assert.deepEqual(await check({}), near);
  assert.deepEqual(await check({ enabled:false }), near);
  assert.deepEqual(await check({ own:true }), all);
  assert.deepEqual(await check({ follower:true }), near);
  assert.deepEqual(await check({ own:true, extra:true }), near);
  assert.deepEqual(await check({ eye:475 }), ["pj"]);
  assert.deepEqual(await check({ y:475 }), all);
  assert.deepEqual(await check({ y:475, meters:0.5 }), near);
  assert.deepEqual(await check({ own:true, walls:[{id:"w", type:"solid", x1:325, y1:100, x2:325, y2:600}] }), near);

  // El observador está del lado del objetivo. Solo se interpone en el trayecto de la luz.
  const dark = { eye:625, ambient:0, lights:[{}] };
  assert((await check({ ...dark, off:true })).includes("target"));
  assert(!(await check(dark)).includes("target"));
  assert(!(await check({ ...dark, lights:[{x:475}] })).includes("target"));
  assert((await check({ ...dark, lights:[{x:650}] })).includes("target"));
  assert((await check({ ...dark, lights:[{priority:1}] })).includes("target"));
  assert.deepEqual(await check({ lights:[{priority:1}] }), all);
  assert.deepEqual(await check({ lights:[{priority:1, bright:4, dim:5}] }), near);
  assert.deepEqual(await check({ lights:[{priority:1, bright:5, dim:6}] }), ["pj","side","inside"]);
  assert.deepEqual(await check({ lights:[{priority:1, hidden:true}] }), near);
  assert.deepEqual(await check({}), near);

  const [from,to] = await page.evaluate(() => window.dragLocations());
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 10 });
  await page.mouse.up();
  const drop = await page.evaluate(() => window.drop);
  assert.equal(drop?.id,"pj");
  assert(Math.abs(drop.x - 625) < 1);
  assert.deepEqual(errors, []);
  console.log("OK: Manto, visión, luz normal, prioridad, inmunidad, escala y paso libre");
} finally {
  await browser.close();
}
