// Ejecutar desde la raíz después de compilar map-engine. No se conecta a la base.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.text().includes("destroyed while still bound")) errors.push(message.text());
  });
  await page.route("**/*", route => route.request().isNavigationRequest()
    ? route.fulfill({ contentType: "text/html", body: '<body style="margin:0"><div id="map" style="height:100vh"></div></body>' })
    : route.abort());
  await page.goto("http://localhost/");
  await page.addScriptTag({ path: resolve("map-engine/dist/abn-map-engine.js") });
  const result = await page.evaluate(async () => {
    const { MapView, openScene } = window.ABNMapEngine;
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 640;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 960, 640);
    const background = canvas.toDataURL();
    const ids = ["Selene", "Ghoul", "Bruno", "Oculto"];
    const tables = {
      map_scenes: { id: "test", grid_size: 50, grid_type: "square", grid_meters_per_cell: 1, grid_offset_x: 0,
        grid_offset_y: 0, lighting_enabled: true, ambient: 1, status: "in_game", background_url: background },
      map_tokens: ids.map((id, i) => ({ id, name: id, x: 120 + i * 240, y: 320, size: 1, color: 0xff0000,
        character_sheet_id: i % 2 === 0 ? id : null, vision: { enabled: true }, hidden: id === "Oculto" })),
      map_walls: [240,480,720].map(x => ({ id: String(x), x1: x, x2: x, y1: 0, y2: 640, type: "solid" })),
    };
    const privateRows = {};
    const messages = [];
    const rooms = async mask => {
      if (!mask) return [];
      const image = new Image();
      image.src = mask;
      await image.decode();
      ctx.clearRect(0,0,960,640);
      ctx.drawImage(image,0,0,960,640);
      return ids.filter((_, i) => ctx.getImageData(120+i*240,320,1,1).data[3] > 128);
    };
    const opened = async (actor, followers = [], manual = null, paint = false, preview = false, reset = false) => {
      let sceneUpdate;
      const gm = actor === "GM";
      const client = {
        realtime: { async setAuth() {} },
        rpc: name => ({ data: name === "map_scene_role" ? (gm ? "narrator" : "player") : [actor] }),
        from(table) {
          const row = table === "map_player_explored" ? privateRows[actor] :
            table === "map_revealed" ? { mask: manual } : tables[table] ?? [];
          return {
            data: row, select() { return this; }, eq() { return this; }, order() { return this; }, maybeSingle() { return this; },
            insert(input) { return this.update({ ...input, revision: 1 }); },
            update(input) {
              if (gm || table !== "map_player_explored") throw Error("Escritura inesperada en " + table);
              privateRows[actor] = input;
              this.data = [{ revision: input.revision }];
              return this;
            },
            upsert(input) {
              if (!gm || table !== "map_revealed") throw Error("Escritura común inesperada");
              manual = input.mask;
              return {};
            },
          };
        },
        channel() { return { on(type,filter,handler) {
          if (type === "postgres_changes" && filter.table === "map_scenes" && filter.event === "UPDATE") sceneUpdate = handler;
          return this;
        }, subscribe() {}, send(m) { messages.push([actor,m.event]); } }; },
        async removeChannel() {},
      };
      let scene;
      const view = await MapView.create({
        container: document.getElementById("map"), playerView: () => !gm || preview, canEdit: () => gm && !preview,
        controlsToken: t => preview ? t.id === "Selene" : !!scene?.controlsToken(t),
      });
      scene = await openScene({ client, sceneId: "test", view });
      scene.setControl(followers, null);
      view.refreshPermissions();
      const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await frame();
      await frame();
      if (preview) {
        view.setPreviewMemory(privateRows.Selene.mask);
        await frame();
        view.setPreviewMemory(privateRows.Bruno.mask);
        await frame();
      }
      if (reset) {
        delete privateRows[actor];
        manual = null;
        sceneUpdate({ new: { ...tables.map_scenes, memory_epoch: 1 } });
        await frame();
        await frame();
      }
      if (paint) view.revealAllExplored();
      await frame();
      await scene.close();
      view.destroy();
      return gm ? manual : rooms(privateRows[actor]?.mask);
    };
    const selene = await opened("Selene", ["Ghoul"]);
    const bruno = await opened("Bruno");
    const narrator = await opened("GM", [], null, false, true);
    const revealed = await opened("GM", [], null, true);
    // Selene ya no controla al ghoul y el narrador revela todo. Su memoria
    // conserva la segunda sala y no incorpora las dos de la derecha.
    const reload = await opened("Selene", [], revealed);
    const afterReset = await opened("Selene", [], revealed, false, false, true);
    return { selene, bruno, narrator, reload, afterReset, epoch:privateRows.Selene.memory_epoch, manual: await rooms(revealed), messages };
  });
  assert.deepEqual(result.selene, ["Selene","Ghoul"]);
  assert.deepEqual(result.bruno, ["Bruno"]);
  assert.equal(result.narrator, null);
  assert.deepEqual(result.manual, ["Selene","Ghoul","Bruno","Oculto"]);
  assert.deepEqual(result.reload, result.selene);
  assert.deepEqual(result.afterReset, ["Selene"]);
  assert.equal(result.epoch, 1);
  assert.deepEqual(result.messages.filter(([, event]) => event !== "player-memory"), [["GM","manual-reveal"]]);
  assert(result.messages.some(([who, event]) => who === "Selene" && event === "player-memory"));
  assert.deepEqual(errors, []);
  console.log("OK: cuatro salas, visión del seguidor, memorias privadas, recarga y revelación manual");
} finally {
  await browser.close();
}
