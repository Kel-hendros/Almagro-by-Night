// Ejecutar desde la raíz después de compilar map-engine. No se conecta a la base.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 720 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => route.request().isNavigationRequest()
    ? route.fulfill({ contentType: "text/html", body: '<body style="margin:0"><div id="map" style="height:100vh"></div></body>' })
    : route.abort());
  await page.goto("http://localhost/");
  await page.addScriptTag({ path: resolve("map-engine/dist/abn-map-engine.js") });
  await page.evaluate(async () => {
    const { MapView, openScene } = window.ABNMapEngine;
    const map = { id: "test", grid_size: 50, grid_type: "square", grid_offset_x: 0, grid_offset_y: 0,
      lighting_enabled: false, ambient: 1, background_url: null, status: "in_game" };
    const tokens = ["a","b","c","d"].map((id,i) => ({
      id, name: id, x: 425 + i * 150, y: 375, size: 1, color: 0xff0000,
    }));
    const writes = [], remote = {}, screen = {}, changes = [];
    // El segundo cliente escucha lo que publica el primero.
    const listeners = {};
    const releases = [];
    let delayed = false, changed;
    function client(receiver) {
      return {
        realtime: { async setAuth() {} },
        from(table) {
          return {
            data: table === "map_scenes" ? map : table === "map_tokens" ? tokens : table === "map_explored" ? null : [],
            select() { return this; }, eq() { return this; }, order() { return this; }, maybeSingle() { return this; },
          };
        },
        rpc(name, args) {
          if (name === "move_map_token") {
            writes.push([args.p_token_id,args.p_x,args.p_y]);
            if (delayed) return new Promise(resolve => releases.push(resolve));
          }
          return { data: name === "map_scene_role" ? (receiver ? "player" : "narrator") : [] };
        },
        channel() {
          return {
            on(type, filter, handler) {
              if (!receiver && type === "postgres_changes" && filter.table === "map_tokens" && filter.event === "UPDATE") changed = handler;
              if (receiver && type === "broadcast") listeners[filter.event] = handler;
              return this;
            },
            subscribe() {},
            send({ event, payload }) { if (!receiver) listeners[event]?.({ payload: structuredClone(payload) }); },
          };
        },
      };
    }
    const peer = await MapView.create({ container: document.body.appendChild(document.createElement("div")), canEdit: () => false });
    peer.showRemoteDrag = (id,x,y) => { remote[id] = [x,y]; };
    await openScene({ client: client(true), sceneId: map.id, view: peer });
    let scene;
    const view = await MapView.create({
      container: document.getElementById("map"),
      onTokenDrag: (...args) => scene.sendDrag(...args),
      onTokenDrop: (...args) => scene.dropToken(...args),
    });
    scene = await openScene({ client: client(false), sceneId: map.id, view });
    view.setTool("move");
    for (const { id } of tokens) view.followToken(id,(x,y) => { screen[id] = [x,y]; });
    const positions = () => tokens.map(({id}) => {
      const {x,y} = view.store.getState().tokens[id];
      return [id,x,y];
    });
    view.store.subscribe((s,prev) => { if (s.tokens !== prev.tokens) changes.push(positions()); });
    window.races = async () => {
      delayed = true;
      const move = (x) => {
        view.store.getState().moveToken("d",x,275);
        return scene.dropToken("d",x,275);
      };
      const echo = (x, n) => changed({new:{...tokens[3], x, y:275, name:"Corregido",
        updated_at: new Date(n*1000).toISOString()}});
      const d = () => view.store.getState().tokens.d;
      const trace = [];
      const first = move(775);
      const second = move(725);
      await Promise.resolve();
      echo(775, 1);
      trace.push([d().x,d().name,releases.length]);
      releases.shift()({data:null});
      await first;
      await Promise.resolve();
      trace.push(d().x);
      releases.shift()({data:null});
      await second;
      echo(725, 2);
      echo(775, 1);
      trace.push(d().x);
      echo(675, 3);
      trace.push(d().x);
      const failed = move(625);
      const next = move(575);
      await Promise.resolve();
      releases.shift()({error:"rechazado"});
      await failed;
      await Promise.resolve();
      trace.push(d().x);
      releases.shift()({error:"rechazado"});
      await next;
      trace.push(d().x);
      // Las dos respuestas HTTP pueden ganarle al primer aviso de Realtime.
      for (const x of [525,475]) {
        const done = move(x);
        releases.shift()({data:null});
        await done;
      }
      echo(525,4);
      trace.push(d().x);
      echo(475,5);
      echo(525,6); // ahora sí, otra persona vuelve al destino anterior.
      trace.push(d().x);
      return trace;
    };
    window.fly = (ids) => view.setFlyingTokens(new Set(ids));
    window.snapshot = () => ({ screen, selected: view.selectedTokens, positions: positions(), writes, remote, changes });
  });
  const snapshot = () => page.evaluate(() => window.snapshot());
  const { screen, positions } = await snapshot();
  await page.mouse.click(...screen.a);
  await page.keyboard.down("Shift");
  await page.mouse.click(...screen.b);
  await page.mouse.click(...screen.c);
  await page.keyboard.up("Shift");
  assert.deepEqual((await snapshot()).selected, ["a","b","c"]);
  // Arrastrar desde el segundo, dejando un cuarto fuera de la selección.
  const [x,y] = screen.b;
  const cell = (screen.b[0] - screen.a[0]) / 3;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+2*cell,y+cell,{steps:5});
  await page.waitForFunction(() => Math.abs((window.snapshot().remote.c?.[0] ?? 0) - 825) < 2);
  const moving = await snapshot();
  await page.mouse.up();
  const end = await snapshot();

  const expected = positions.map(([id,x,y]) => id === "d" ? [id,x,y] : [id,x+100,y+50]);
  assert.deepEqual(end.positions, expected);
  assert.deepEqual(end.writes, expected.slice(0,3));
  assert.deepEqual(end.selected, ["a","b","c"]);
  assert.deepEqual(end.changes, [expected]);
  assert.deepEqual(Object.keys(moving.remote).sort(), ["a","b","c"]);
  for (const [id,x,y] of expected.slice(0,3)) {
    assert(Math.hypot(moving.remote[id][0]-x,moving.remote[id][1]-y)<2);
  }
  // Volver a mover uno solo después de deseleccionar. Los avisos del grupo ya no se reenvían.
  await page.mouse.click(80,80);
  await page.mouse.move(...screen.d);
  await page.mouse.down();
  await page.mouse.move(screen.d[0],screen.d[1] - 2*cell,{steps:4});
  await page.waitForFunction(() => Math.abs((window.snapshot().remote.d?.[1] ?? 0) - 275) < 2);
  await page.mouse.up();
  const single = await snapshot();
  assert.deepEqual(single.positions, [...expected.slice(0,3),["d",875,275]]);
  assert.deepEqual(single.writes, single.positions);
  // El cuerpo sube, pero la regla y el guardado mantienen el pie en la grilla.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => window.fly(["d"]));
  await page.waitForFunction(y => window.snapshot().screen.d[1] < y, single.screen.d[1] - cell * .24);
  const raised = await snapshot();
  assert.deepEqual(raised.positions, single.positions);
  assert.deepEqual(raised.writes, single.writes);
  const [fx,fy] = raised.screen.d;
  // Agarrar el borde elevado que queda fuera del círculo en el suelo.
  await page.mouse.move(fx, fy - cell * .31);
  await page.mouse.down();
  await page.mouse.move(fx - cell, fy - cell * .31, { steps: 5 });
  await page.mouse.up();
  const flown = await snapshot();
  assert.deepEqual(flown.writes.slice(single.writes.length), [["d",825,275]]);
  await page.evaluate(() => window.fly([]));
  await page.waitForFunction(y => Math.abs(window.snapshot().screen.d[1] - y) < .1, single.screen.d[1]);
  const landed = await snapshot();
  assert.deepEqual(landed.positions, flown.positions);
  assert.deepEqual(landed.writes, flown.writes);
  console.log("OK: vuelo, arrastre desde el retrato y aterrizaje sin desplazar la casilla");
  assert.deepEqual(await page.evaluate(()=>window.races()), [[725,"Corregido",1],725,725,675,575,675,475,525]);
  console.log("OK: dos destinos seguidos, eco tardío, cambio ajeno y rechazo del servidor");
  assert.deepEqual(errors, []);
  console.log("OK: arrastre conjunto, selección, guardado y movimiento remoto");
} finally {
  await browser.close();
}
