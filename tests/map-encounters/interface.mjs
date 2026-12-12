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
      let wanted;
      return {
        select() {
          return this;
        },
        eq(key, value) {
          if (key === "id") wanted = value;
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
        limit() {
          return this;
        },
        maybeSingle() {
          if (table === "encounters")
            return {
              data: {
                data: {
                  round: 2,
                  activeInstanceId: "v",
                  instances: [
                    { id: "h", name: "Secreto", visible: false, initiative: 22 },
                    { id: "x", name: "Extra", extraActionSourceInstanceId: "h", initiative: 21 },
                    { id: "v", name: "Selene", initiative: 13 },
                  ],
                },
              },
            };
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
          fn({
            data: rows.filter((r) => (!wanted || wanted === r.id) && (!filtered || r.status === "in_game")),
          });
        },
      };
    },
    async rpc(name, args) {
      if (name === "rename_map_encounter") return { data: args.p_name };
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
const stub = { init: noop, show: noop, isOpen: () => false };
w.ABNMapScene = {
  lightPanel: stub,
  tokenDialog: stub,
  lightingSettings: stub,
  pinNote: stub,
  toolbarCatalog: { defaults: { tool: "move" } },
  createToolbar: () => ({ refresh: noop, destroy: noop }),
};
load(w, "features/map-scene/atlas-controls.js");
w.ABNMapScene.atlasControls.tooltip = noop;
const grid = { size: 70, offsetX: 0, offsetY: 0, alpha: 0.67 };
const view = new Proxy(
  {
    then: undefined,
    store: {
      getState: () => ({ grid, lighting: {} }),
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
      scene: { chronicleId: "c", status: "in_game", name: "Nuevo" },
      close() {
        closed = true;
      },
    };
  },
};
load(w, "features/map-scene/encounter.js");
load(w, "features/map-scene/index.js");
await w.ABNMapScene.init();
await tick();
assert(!closed);
assert.equal(map.get('#map-scene-grid-opacity [role="slider"]'), null);
assert.equal(map.get("#map-scene-edit").disabled, true);
assert.equal(map.get("#map-scene-title").textContent, "Nuevo");
assert.equal(map.get("#map-turns-list").children.length, 1);
assert.equal(map.get("#map-turns-list [aria-current]").textContent, "13Selene");
assert.equal(map.get("#map-turns-round").textContent, "Ronda 2");
assert.equal(map.get("#map-turns").open, true);
map.get("#map-turns").open = false;
map.channels.get("map-turns:e").notify({
  new: {
    data: {
      round: 3,
      activeInstanceId: "v",
      instances: [
        { id: "v", name: "Selene", initiative: 13 },
        { id: "j", name: "Jorge", initiative: 17 },
      ],
    },
  },
});
assert.equal(map.get("#map-turns-list li").textContent, "17Jorge");
assert.equal(map.get("#map-turns-round").textContent, "Ronda 3");
assert.equal(map.get("#map-turns").open, false);
assert.equal(map.get("#mesa-back").getAttribute("href"), "#chronicle?id=c");
active = false;
await map.change();
await player.change();
await sheet.change();
assert.equal(bridge.state.connected, false);
assert(closed);
assert.equal(player.get(".cd-mesa-card"), null);
assert(map.get("#map-scene-canvas").classList.contains("hidden"));
assert.equal(map.channels.size, 0);
assert.equal(map.get("#map-turns").hidden, true);
const stop = w.ABNMapScene.bindEncounter(
  { encounterId: "e", scene: { role: "narrator", scene: { name: "Nuevo" } } },
  noop,
);
map.get("#map-scene-edit").click();
const input = map.get("#map-scene-name");
input.value = "Sin guardar";
input.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
assert.equal(map.get("#map-scene-title").textContent, "Nuevo");
map.get("#map-scene-edit").click();
input.value = "  Nombre nuevo  ";
map.get("#map-scene-save").click();
await tick();
assert.equal(map.get("#map-scene-title").textContent, "Nombre nuevo");
assert.equal(map.get("#map-turns-list").children.length, 3);
stop();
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
// El narrador puede ocultar las líneas sin escribir los campos de escala y posición.
const previews = [];
const updates = [];
view.previewGridOpacity = (value) => previews.push(value);
w.ABNMapEngine.openScene = async () => ({
  role: "narrator",
  scene: { chronicleId: "c", status: "in_game", name: "Nuevo" },
  async updateScene(patch) {
    updates.push({ ...patch });
    grid.alpha = patch.gridOpacity / 100;
  },
  close: noop,
});
w.location.hash = "#map-scene?id=s";
await w.ABNMapScene.init();
const opacity = map.get('#map-scene-grid-opacity [role="slider"]');
assert.equal(opacity.getAttribute("aria-valuetext"), "67%");
for (const [key, percent] of [["Home", 0], ["ArrowRight", 33], ["ArrowRight", 67], ["End", 100]]) {
  opacity.dispatchEvent(new w.KeyboardEvent("keydown", { key, bubbles: true }));
  await tick();
  assert.equal(map.get("#map-scene-grid-percent").textContent, percent + "%");
  assert.equal(opacity.getAttribute("aria-valuetext"), percent + "%");
}
assert.deepEqual(previews, [0, 33, 67, 100]);
assert.deepEqual(updates, previews.map((gridOpacity) => ({ gridOpacity })));
console.log(
  "OK: visibilidad de la grilla, Mesa, jugador, legado, enlace embebido, hoja, cierre del mapa, reapertura, canales y enlace inaccesible",
);
for (const ctx of [gm, map, sheet, player]) ctx.w.close();
