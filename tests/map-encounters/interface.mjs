import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8");
const tick = () => new Promise((r) => setTimeout(r, 10));
const load = (w, f) => w.eval(read(f));
let active = false;
const noop = () => {};
function mock(w) {
  const channels = new Map();
  w.escapeHtml = (s) => s;
  w.supabase = {
    realtime: { setAuth: noop },
    from(table) {
      let filtered = false;
      return {
        select() {
          return this;
        },
        eq(key, value) {
          this.encounterId = key === "encounter_id" ? value : null;
          return this;
        },
        in(k, v) {
          filtered = true;
          return this;
        },
        order() {
          return this;
        },
        maybeSingle() {
          if (this.encounterId === "o") return { data: null };
          return {
            data: table === "chronicle_characters" ? { chronicle_id: "c" } : { id: "s", chronicle_id: "c" },
          };
        },
        then(fn) {
          const rows =
            table === "map_scenes"
              ? [{ id: "s", encounter_id: "e", status: "in_game", name: "Nuevo" }]
              : [
                  { id: "e", scene: [{ id: "s" }], name: "Nuevo", status: active ? "in_game" : "wip" },
                  { id: "o", name: "Viejo", scene: null, status: "ready" },
                ];
          fn({ data: rows.filter((r) => !filtered || r.status === "in_game") });
        },
      };
    },
    async rpc(name, args) {
      if (name === "map_scene_role") return { data: active ? "player" : null };
      if (name === "get_active_encounter_for_chronicle")
        return { data: active ? { id: "e", name: "Nuevo" } : null };
      if (name === "is_narrator_or_chronicle_owner") return { data: false };
      if (name === "set_map_encounter_status") {
        assert.equal(args.p_encounter_id, "e");
        active = args.p_status === "in_game";
        return { error: null };
      }
      throw Error(name);
    },
    channel(topic) {
      const ch = {
        topic,
        on(type, info, cb) {
          this.notify = cb;
          return this;
        },
        subscribe(cb) {
          channels.set(topic, this);
          cb?.("SUBSCRIBED");
          return this;
        },
        unsubscribe: noop,
      };
      return ch;
    },
    removeChannel(ch) {
      channels.delete(ch.topic);
    },
  };
  load(w, "features/shared/map-encounters.js");
  return channels;
}
function world(html, url = "#chronicle?id=c") {
  const { window: w } = new JSDOM(html, { url: "http://localhost/" + url, runScripts: "outside-only" });
  const channels = mock(w);
  return {
    w,
    channels,
    get: (s) => w.document.querySelector(s),
    change: async () => {
      channels.get("mesa:c").notify();
      await tick();
    },
  };
}
const base = read("fragments/chronicle.html");
async function mesa(isNarrator) {
  const ctx = world(base);
  const { w } = ctx;
  load(w, "features/chronicle-detail/service.js");
  load(w, "features/chronicle-detail/mesa.js");
  await w.ABNChronicleDetail.mesa.init({
    chronicleId: "c",
    isNarrator,
    currentUserId: "n",
    isChronicleOwner: isNarrator,
  });
  await tick();
  return ctx;
}
const gm = await mesa(true),
  player = await mesa(false);
assert.equal(player.get(".cd-mesa-card"), null);
assert.equal(gm.w.document.querySelectorAll(".cd-mesa-card").length, 1);
assert.equal(gm.get(".cd-mesa-card-title").textContent, "Nuevo");
gm.get("#cd-mesa-filter-archived").click();
assert.equal(gm.get(".cd-mesa-card"), null);
gm.get("#cd-mesa-filter-active").click();
const select = gm.get(".cd-mesa-status-select");
select.value = "in_game";
select.dispatchEvent(new gm.w.Event("change"));
await tick();
await player.change();
assert.equal(player.get(".cd-mesa-card-title").textContent, "Nuevo");
assert.equal(player.get(".cd-mesa-status-select"), null);
player.get(".cd-mesa-card").click();
assert.equal(player.w.location.hash, "#map-scene?id=s&chronicle=c");
assert.equal(
  await gm.w.ABNShared.mapEncounters.resolveRoute(new URLSearchParams("id=e&embed=true")),
  "map-scene?id=s&chronicle=c&embed=true",
);
assert.equal(await gm.w.ABNShared.mapEncounters.resolveRoute(new URLSearchParams("id=o")), null);
const sheet = world("");
sheet.w.ABNActiveCharacterSheet = { service: { getSheetIdFromHash: () => "sheet" } };
load(sheet.w, "features/active-character-sheet/encounter-bridge.js");
const bridge = sheet.w.ABNActiveCharacterSheet.encounterBridge;
await bridge.connect();
await tick();
assert.equal(bridge.state.connected, true);
const map = world(read("fragments/map-scene.html"), "#map-scene?id=s");
const { w } = map;
w.localStorage.setItem("currentChronicleId", "c");
let closed = false;
const stub = { init: noop, show: noop };
w.ABNMapScene = {
  lightPanel: stub,
  tokenDialog: stub,
  lightingSettings: stub,
  pinNote: stub,
  toolbarCatalog: { defaults: { tool: "move" } },
  createToolbar: () => ({ refresh: noop, destroy: noop }),
  atlasControls: { tooltip: noop },
};
const view = new Proxy(
  {
    then: undefined,
    store: {
      getState: () => ({ grid: { size: 70, offsetX: 0, offsetY: 0 }, lighting: {} }),
      subscribe: noop,
    },
    fogLook: { kind: "color" },
  },
  { get: (o, k) => (k in o ? o[k] : noop) },
);
w.ABNMapEngine = {
  MapView: { create: async () => view },
  openScene: async ({ sceneId }) => {
    assert.equal(sceneId, "s");
    return {
      role: "player",
      scene: { chronicleId: "c", status: "in_game" },
      close() {
        closed = true;
      },
    };
  },
};
load(w, "features/map-scene/index.js");
await w.ABNMapScene.init();
await tick();
assert(!closed);
active = false;
await map.change();
await player.change();
await sheet.change();
assert.equal(bridge.state.connected, false);
assert(closed);
assert.equal(player.get(".cd-mesa-card"), null);
assert(map.get("#map-scene-canvas").classList.contains("hidden"));
assert.equal(map.channels.size, 0);
active = true;
await sheet.change();
assert.equal(bridge.state.connected, true);
bridge.destroy();
assert.equal(sheet.channels.size, 0);
player.w.ABNChronicleDetail.mesa.destroy();
assert.equal(player.channels.size, 0);
w.location.hash = "#map-scene?id=otra";
await w.ABNMapScene.init();
assert.match(map.get("#map-scene-empty").textContent, /no está disponible/);
console.log(
  "OK: Mesa, jugador, legado, enlace embebido, hoja, cierre del mapa, reapertura, canales y enlace inaccesible",
);
for (const ctx of [gm, map, sheet, player]) ctx.w.close();
