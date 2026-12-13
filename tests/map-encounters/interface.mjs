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
            table === "character_sheets" ? [{ id: "pc", status: "in_game" }] :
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
      if (name === "map_turn_travel") return { data: { revision: 0, meters: 0 } };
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
assert(player.get("#cd-mesa-sections").classList.contains("hidden"));
assert(!gm.get("#cd-mesa-sections").classList.contains("hidden"));
assert.equal(player.channels.size, 0);
assert.equal(player.get(".cd-mesa-card"), null);
assert.equal(player.get('[data-panel="resumen"] a[href*="map-scene"]'), null);
gm.get(".cd-mesa-card").click();
assert.equal(gm.w.location.hash, "#map-scene?id=s&chronicle=c");
assert.equal(
  await gm.w.ABNShared.mapEncounters.resolveRoute(new URLSearchParams("id=e&embed=true")),
  "map-scene?id=s&chronicle=c&embed=true",
);
assert.equal(await gm.w.ABNShared.mapEncounters.resolveRoute(new URLSearchParams("id=o")), null);
// El gestor se carga al primer uso y no cambia la pestaña de la crónica.
let managerFetches = 0;
gm.w.fetch = async (url) => {
  assert.equal(url, "fragments/resource-manager.html");
  managerFetches++;
  return { ok: true, text: async () => read(url) };
};
const sections = [];
gm.w.ABNChronicleDetail.initResourceManager = ({ host, chronicleId, currentUserId }) => {
  assert.equal(chronicleId, "c");
  assert.equal(currentUserId, "n");
  assert(host.querySelector("#modal-decor"));
  return (section) => sections.push(section);
};
for (const section of ["templates", "decor", "list"]) {
  gm.get(`[data-section="${section}"]`).click();
  await tick();
  assert.equal(gm.get("#cd-mesa-resources").classList.contains("hidden"), section === "list");
}
assert.equal(managerFetches, 1);
assert.deepEqual(sections, ["templates", "decor"]);
assert.equal(player.get("#modal-decor"), null);

const sheet = world('<iframe id="acs-frame"></iframe>');
sheet.w.ABNActiveCharacterSheet = { service: { getSheetIdFromHash: () => "sheet" } };
load(sheet.w, "features/active-character-sheet/encounter-bridge.js");
const snapshots = [];
sheet.w.ABNActiveCharacterSheet.encounterPersiana = { setState: (state) => snapshots.push(state) };
load(sheet.w, "features/active-character-sheet/encounter-bar.js");
sheet.w.ABNActiveCharacterSheet.encounterBar.bind();
const bridge = sheet.w.ABNActiveCharacterSheet.encounterBridge;
await bridge.connect();
await tick();
assert.equal(bridge.state.connected, true);
assert.equal(snapshots.at(-1).encounterId, bridge.state.encounterId);
// El resultado sale de la hoja de PJ, nunca del mapa superpuesto ni de otro emisor.
const sheetRpc = sheet.w.supabase.rpc;
const rolls = [];
sheet.w.supabase.rpc = (name, args) => {
  if (name === "change_map_initiative") {
    rolls.push(args);
    return Promise.resolve({ data: {} });
  }
  return sheetRpc(name, args);
};
sheet.w.supabase.channel = ((original) => (topic) => ({ ...original(topic), send: noop }))(sheet.w.supabase.channel);
const result = { type: "abn-dice-roll-result", rollType: "initiative", total: 0 };
for (const source of [sheet.w, sheet.get("#acs-frame").contentWindow]) {
  sheet.w.dispatchEvent(new sheet.w.MessageEvent("message", { source, data: result }));
}
await tick();
assert.equal(rolls.length, 1);
assert.equal(rolls[0].p_target, "sheet");
assert.equal(rolls[0].p_value, 0);
const own = { id: "pc", characterSheetId: "sheet", isPC: true };
const extra = { id: "bonus", isExtraAction: true, extraActionSourceInstanceId: "pc" };
sheet.channels.get("sheet-encounter-bridge-e").notify({new: {
  id:"e", status:"in_game", data:{ instances:[own,extra], round:2, activeInstanceId:"bonus" },
}});
assert(bridge.isMyTurn());
// Un seguidor puede actuar sin iniciar otro turno de sangre para su invocador.
const ghoul = { id: "ghoul", name: "Ghoul", followsId: "pc", mapTokenId: "npc" };
const summon = { id: "arm", name: "Tentáculo 1", followsId: "ghoul", mapTokenId: "arm-token" };
function followerTurn(leader) {
  sheet.channels.get("sheet-encounter-bridge-e").notify({new: {
    id: "e", status: "in_game", data: { instances: [own, leader, summon], round: 2, activeInstanceId: "arm" },
  }});
  return bridge.snapshot();
}
assert.equal(followerTurn(ghoul).followerTurn, "Tentáculo 1");
assert(!bridge.isMyTurn());
assert.equal(followerTurn({ ...ghoul, visible: false }).followerTurn, null);
assert.equal(followerTurn({ ...ghoul, followsId: "arm" }).followerTurn, null);

// La ficha recibe el mensaje real del puente. Celeridad da control pero no renueva sangre.
{
  const frame = sheet.get("#acs-frame").contentWindow;
  const post = frame.postMessage;
  const start = (saved = "") => {
    const tracker = world('<input id="turn-tracker-state"><div class="blood-card"></div>');
    const input = tracker.get("#turn-tracker-state");
    let hooks;
    tracker.w.ABNSheetHealthBlood = { getBloodPerTurn: () => 1, setConsumeHooks: h => { hooks = h; } };
    load(tracker.w, "features/character-sheets/modules/encounter-blood-tracker.js");
    const api = tracker.w.ABNEncounterBloodTracker;
    api.init({ waitForSheet: true });
    frame.postMessage = data => tracker.w.dispatchEvent(new tracker.w.MessageEvent("message", { data }));
    return {
      ready() { input.value = saved; api.sheetLoaded(); },
      spend() {
        if (!hooks.beforeConsume(1)) return false;
        hooks.afterConsume(1);
        return true;
      },
      api,
      close() { const value = input.value; tracker.w.close(); return value; },
    };
  };
  function advance(round, activeInstanceId, normalTurnId) {
    const instances = [{ ...own, normalTurnId }, ghoul, extra, { ...extra, id: "bonus2" }, { id: "other" }];
    sheet.channels.get("sheet-encounter-bridge-e").notify({ new: {
      id: "e", status: "in_game", data: { round, activeInstanceId, instances },
    }});
  }
  let tracker = start();
  tracker.ready();
  advance(1, "pc", "first");
  assert(tracker.spend());
  advance(1, "pc", "first");
  assert(!tracker.spend(), "Un aviso repetido no otorga otro gasto");
  tracker.api.setCeleridadBypass(true);
  assert(tracker.spend());
  tracker.api.setCeleridadBypass(false);
  assert.equal(tracker.api.getSpentThisRound(), 1);
  for (const actor of ["ghoul", "bonus", "bonus2"]) {
    advance(1, actor, "first");
    assert(!tracker.spend());
  }
  advance(2, "other", "first");
  assert(!tracker.spend(), "Cambiar de ronda no renueva el cupo");
  tracker = start(tracker.close());
  advance(2, "other", "first");
  tracker.ready();
  assert(!tracker.spend(), "Al recargar antes de actuar se conserva el gasto de la ronda anterior");
  advance(2, "bonus", "first");
  assert(!tracker.spend(), "Ni siquiera la primera acción propia si es adicional");
  advance(2, "pc", "second");
  assert(tracker.spend());
  advance(2, "bonus", "second");
  advance(3, "pc", "third");
  assert(tracker.spend(), "Del último extra al primer turno normal");
  advance(4, "pc", "fourth");
  assert(tracker.spend(), "Turnos normales consecutivos");
  tracker = start(tracker.close());
  tracker.ready();
  advance(4, "pc", "fourth");
  assert(!tracker.spend(), "Recargar durante el mismo turno conserva el gasto");
  tracker = start(tracker.close());
  advance(5, "bonus", "fifth");
  tracker.ready();
  assert(tracker.spend(), "El turno normal comenzó con la ficha cerrada");
  tracker.close();
  frame.postMessage = post;
  console.log("OK: gasto hasta el turno normal, recargas, seguidores y acciones extra de Celeridad");
}

const map = world(read("fragments/map-scene.html"), "#map-scene?id=s");
const { w } = map;
w.localStorage.setItem("currentChronicleId", "c");
let closed = false;
const stub = { init: noop, show: noop, isOpen: () => false };
w.ABNMapScene = {
  lightPanel: stub,
  tokenDialog: stub,
  lightingSettings: stub,
};
load(w, "features/map-scene/atlas-controls.js");
load(w, "features/map-scene/pin-note.js");
load(w, "features/map-scene/toolbar-catalog.js");
load(w, "features/map-scene/toolbar.js");
w.ABNMapScene.atlasControls.tooltip = noop;
{
  const editor = w.ABNMapScene.pinNote;
  editor.init();
  const host = map.get("#map-scene-pin-note");
  let saved;
  editor.show({
    mode: "edit", isNew: false, name: "Capilla", maxName: 80, body: "", iconGroups: [],
    showName: false, shown: true, revealMeters: 10, save: values => { saved = values; },
  }, "c");
  const [name, reveal] = host.querySelectorAll('[role="switch"]');
  const states = () => [name, reveal].map(node => node.getAttribute("aria-checked"));
  const range = host.querySelector(".map-scene__pin-range");
  const meters = range.querySelector("input");
  const setMeters = text => {
    meters.value = text;
    meters.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  assert(!range.hidden);
  assert.equal(meters.value, "10");
  setMeters("0");
  host.querySelector(".atlas-modal-footer .btn--default").click();
  assert(!saved);
  setMeters("-1");
  meters.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true }));
  assert(!meters.checkValidity() && !saved);
  setMeters("");
  host.querySelector(".atlas-modal-footer .btn--default").click();
  assert.equal(saved.revealMeters, null);
  setMeters("1,5");
  assert.deepEqual(states(), ["false", "true"]);
  name.click();
  assert.deepEqual(states(), ["true", "true"]);
  name.click();
  reveal.dispatchEvent(new w.KeyboardEvent("keydown", { key: " ", bubbles: true }));
  assert.deepEqual(states(), ["false", "false"]);
  assert(range.hidden);
  name.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  assert.deepEqual(states(), ["true", "false"]);
  host.querySelector(".atlas-modal-footer .btn--default").click();
  assert.deepEqual([saved.showName, saved.shown, saved.revealMeters], [true, false, 1.5]);
  editor.show(null);
  console.log("OK: los interruptores del POI reflejan y guardan cada cambio de forma independiente");
}
const grid = { size: 70, offsetX: 0, offsetY: 0, alpha: 0.67 };
const view = new Proxy(
  {
    then: undefined,
    selectedTokens: [],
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
load(w, "features/shared/tags.js");
load(w, "features/map-scene/library.js");
load(w, "features/active-encounter/active-encounter-turns.js");
load(w, "features/active-encounter/encounter-powers.js");
load(w, "features/character-sheets/modules/movement.js");
load(w, "features/character-sheets/disciplineRepository.js");
load(w, "features/character-sheets/modules/dice-system.js");
load(w, "features/map-scene/participants.js");
load(w, "features/map-scene/combat-actions.js");
{
  const originalRpc = w.supabase.rpc;
  w.supabase.rpc = async (name, args) => {
    assert.equal(name, "follower_powers");
    assert.equal(args.p_encounter_id, "e");
    return { data: { npc: ["power_fly"] } };
  };
  let controlled = new Set(), turnToken;
  const tokens = {
    npc: { id: "npc", resource: { kind: "npc", entityId: "private" } },
    "arm-token": { id: "arm-token", resource: { kind: "archetype", health: 4, maxHealth: 4 } },
  };
  const participants = w.ABNMapScene.participants.watch({
    encounterId: "e",
    scene: {
      role: "player", ownsSheet: id => id === "sheet", controlsToken: t => controlled.has(t.id),
      setControl(ids, active) { controlled = new Set(ids); turnToken = active; return true; },
    },
    view: { store: { getState: () => ({ tokens }), subscribe: noop } },
  }, noop);
  const instances = [{ ...own, mapTokenId: "hero" }, ghoul, summon, extra];
  for (const [activeInstanceId, expected] of [
    ["arm", "arm-token"], ["pc", "hero"], ["bonus", "hero"], ["unknown", undefined], [null, null],
  ]) {
    participants.syncControl({ instances, activeInstanceId });
    assert.equal(turnToken, expected);
  }
  participants.syncControl(null);
  assert.equal(turnToken, undefined);
  participants.syncControl({ instances, activeInstanceId: "arm" });
  await tick();
  const delegated = participants.get(ghoul);
  assert.equal(delegated.profile, null);
  assert.equal(delegated.delegatedPowers[0], w.AEEncounterPowers.getPowerById("power_fly"));
  assert.equal(participants.get(summon).profile.remaining, 4);
  participants.syncControl({ instances: [own, { ...ghoul, followsId: null }, summon] });
  assert(!participants.get(ghoul).canRead);
  assert(!participants.get(summon).canRead);
  participants.stop();
  w.supabase.rpc = originalRpc;
}
const details = w.ABNMapScene.participants.describe({}, {}, {
  "destreza-value": 3, tempDestreza: 1, "astucia-value": 2,
  "magullado-value": 1, "malherido-value": 2,
  disciplines: [{id:27,level:2},{id:29,level:1}],
});
assert.equal(details.dex, 4);
assert.equal(details.remaining, 5);
assert.equal(details.speeds[0].speed, 3);
assert.equal(details.powers.join(","), "Ofuscación,Manto de la Noche");
const guard = w.ABNMapScene.participants.describe({resource: {
  kind: "archetype", health: 4, maxHealth: 6,
  groups: [{ fields: [{name:"Destreza",value:2},{name:"Astucia",value:3},{name:"Vuelo",value:1}] }],
}}, {});
assert.equal(guard.powers[0], "Volar");
assert.equal(guard.remaining, 4);
assert.equal(guard.dex + guard.wits, 5);
const order = {round:1,activeInstanceId:"bonus",instances:[
  {...extra,extraActionRound:1,health:7,initiative:6},
  {...own,health:7,initiative:0},
  {id:"hidden",visible:false,health:7,initiative:12},
]};
assert(w.AEEncounterTurns.nextTurn(order));
assert.equal(order.activeInstanceId,"hidden");
assert(w.AEEncounterTurns.nextTurn(order));
assert.equal(order.activeInstanceId,"pc");
assert.equal(order.round,2);
assert.equal(order.instances.length,2);
const group = { round: 3, activeInstanceId:"pc", instances:[
  {id:"other",initiative:0,health:5},
  {id:"pc",initiative:9,health:7},
  {id:"10",name:"Tentáculo 10",followsId:"pc",isSummon:true,health:4},
  {id:"1",name:"Tentáculo 1",followsId:"pc",isSummon:true,health:0},
  {id:"2",name:"Tentáculo 2",followsId:"pc",isSummon:true,health:4},
  {id:"ghoul",followsId:"pc",initiative:30,health:4},
  {id:"extra",isExtraAction:true,extraActionSourceInstanceId:"pc",extraActionRound:3,initiative:50,health:7},
]};
for (const id of ["2","10","ghoul","other","extra","pc"]) {
  assert(w.AEEncounterTurns.nextTurn(group));
  assert.equal(group.activeInstanceId,id);
}
assert.equal(group.round,4);
load(w, "features/map-scene/shrouds.js");
{
  const spell = id => ({ night_shroud: 3, shroud_light: { id, x: 120, y: 180 } });
  const caster = { ...own, name: "Selene", mapTokenId: "hero", effects: spell("mine") };
  const other = { id: "npc", name: "Otro", mapTokenId: "npc", effects: spell("other") };
  const tokens = { hero: { id: "hero", x: 12, y: 89 }, npc: { id: "npc" } };
  let lights, active = caster.id;
  const view = { store: { getState: () => ({ tokens }) },
    setShrouds: shown => { lights = shown; }, followLight: () => noop,
    lightPosition: (x, y) => ({ x, y }) };
  const scene = { role: "player", controlsToken: t => t.id === "hero" };
  const shrouds = w.ABNMapScene.bindShrouds({
    opening: { view, scene, encounterId: "e" }, panel: map.get("#map-turns"), notify: noop,
    gm: () => false, preview: () => false, roster: () => [caster, other, extra, ghoul], activeId: () => active,
  });
  shrouds.render();
  const grip = map.get(".map-shroud__grip");
  assert.equal(w.document.querySelectorAll(".map-shroud__grip").length, 1);
  assert.equal(lights.length, 2);
  assert(lights[0].exempt && !lights[1].exempt);
  assert.equal(grip.getAttribute("aria-disabled"), "false");
  grip.hasPointerCapture = () => false;
  grip.setPointerCapture = noop;
  const pointer = (type, x, target = grip, id = 10, buttons = 1) => {
    target.dispatchEvent(new w.PointerEvent(type, { bubbles: true, cancelable: true, button: 0,
      pointerId: id, pointerType: "mouse", buttons, clientX: x, clientY: type === "pointerdown" ? 0 : 180 }));
  };
  pointer("pointerdown", 0);
  pointer("pointermove", 80);
  assert.equal(lights[0].x, 80);
  active = ghoul.id;
  shrouds.render();
  assert.equal(grip.getAttribute("aria-disabled"), "true");
  assert.equal(lights[0].x, 120);
  active = extra.id;
  tokens.hero.x += 500;
  shrouds.render();
  assert.equal(grip.getAttribute("aria-disabled"), "false");
  assert.equal(lights[0].x, 120);

  const originalRpc = w.supabase.rpc;
  const requests = [];
  w.supabase.rpc = (name, args) => new Promise(resolve => requests.push({ name, args, resolve }));
  function dragTo(x) {
    pointer("pointerdown", 0);
    pointer("pointermove", x);
  }
  function receive(x) {
    caster.effects.shroud_light.x = x;
    shrouds.render();
  }
  dragTo(200);
  pointer("pointerup", 200);
  assert.equal(requests[0].name, "move_map_shroud");
  assert.equal(requests[0].args.p_light_id, "mine");
  dragTo(300);
  pointer("pointerup", 300);
  assert.equal(requests.length, 1);
  requests[0].resolve({});
  await tick();
  assert.equal(requests[1].args.p_x, 300);
  assert.equal(lights[0].x, 300);
  requests[1].resolve({});
  await tick();
  shrouds.render(); // La iniciativa aún tiene el centro original.
  assert.equal(lights[0].x, 300);
  receive(200 + 1e-10);
  assert.equal(lights[0].x, 300);
  dragTo(400);
  receive(300); // La confirmación anterior no interrumpe este arrastre.
  assert.equal(lights[0].x, 400);
  pointer("pointerup", 400);
  receive(400);
  receive(450); // El narrador la movió después de la confirmación.
  requests[2].resolve({});
  await tick();
  assert.equal(lights[0].x, 450);
  dragTo(500);
  pointer("pointerup", 500);
  requests[3].resolve({ error: { code: "42501" } });
  await tick();
  assert.equal(lights[0].x, 450);

  // El navegador deriva el gesto al canvas al perder la captura del botón.
  const canvas = w.document.createElement("canvas");
  w.document.body.append(canvas);
  dragTo(520);
  pointer("lostpointercapture", 520);
  assert.equal(lights[0].x, 520);
  pointer("pointerup", 999, canvas, 11);
  assert.equal(requests.length, 4);
  pointer("pointermove", 530, canvas);
  assert.equal(lights[0].x, 530);
  pointer("pointerup", 550, canvas);
  pointer("pointerup", 551, canvas);
  assert.equal(requests.length, 5);
  assert.equal(requests[4].args.p_x, 550);
  requests[4].resolve({});
  await tick();
  dragTo(620);
  pointer("pointercancel", 620, canvas);
  pointer("pointerup", 630, canvas);
  assert.equal(requests.length, 5);
  assert.equal(lights[0].x, 550);
  dragTo(660);
  pointer("lostpointercapture", 660);
  pointer("pointermove", 950, canvas, 10, 0);
  assert.equal(requests[5].args.p_x, 660);
  requests[5].resolve({});
  await tick();
  grip.setPointerCapture = () => { throw new w.DOMException("Sin captura", "NotFoundError"); };
  pointer("pointerdown", 0);
  pointer("pointerup", 700, canvas);
  assert.equal(requests[6].args.p_x, 700);
  requests[6].resolve({});
  await tick();
  dragTo(710);
  active = ghoul.id;
  shrouds.render();
  pointer("pointerup", 720, canvas);
  assert.equal(requests.length, 7);
  assert.equal(lights[0].x, 700);
  canvas.remove();
  w.supabase.rpc = originalRpc;
  caster.effects = {};
  shrouds.render();
  assert.equal(lights.length, 1);
  assert(!map.get(".map-shroud"));
  shrouds.stop();
  assert.equal(lights.length, 0);
  console.log("OK: Mantos superpuestos, pérdida de captura, arrastres consecutivos, confirmaciones tardías y cambio de turno");
}
load(w, "features/map-scene/token-magic.js");
load(w, "features/map-scene/turn-movement.js");
load(w, "features/map-scene/exploration.js");
load(w, "features/map-scene/discovery.js");
{
  const originalRpc = w.supabase.rpc;
  const calls = [];
  const scene = { role: "narrator" };
  const view = { selectedTokens: [], refreshPermissions: noop };
  const actor = (id, leader, canRead = true) => ({
    id, name: id, canRead, token: { id: "t-" + id }, profile: { combatRange: { max: 20, free: 10 } },
    explore: { key: "r1", round: 1, step: 0, meters: 0, leader, done: false },
  });
  const hero = actor("Selene", "Selene"), follower = actor("Ghoul", "Selene"), peer = actor("Bruno", "Bruno", false);
  const rows = [hero, follower, peer];
  const snapshot = { exploreId: "r1", instances: rows };
  const ex = w.ABNMapScene.exploration.bind({
    opening: { view, scene }, panel: map.get("#map-turns"), gm: () => scene.role === "narrator",
    preview: () => false, movement: { render: noop }, notify: noop, apply: noop,
  });
  w.supabase.rpc = async (name, args) => { calls.push([name, args]); return {}; };
  ex.render(snapshot, rows);
  assert(map.get(".explore-footer").hidden);
  assert.equal(ex.check(follower), null);
  scene.role = "player";
  ex.render(snapshot, rows);
  assert(ex.canMove(hero.token) && ex.canMove(follower.token));
  assert(!ex.canMove(peer.token));
  assert(ex.canAct(hero.token.id));
  ex.render({ ...snapshot, explorePaused: true }, rows);
  assert(!ex.canMove(hero.token) && !ex.canMove(follower.token) && !ex.canAct(hero.token.id));
  assert(ex.check(hero).disabled && map.get(".explore-footer").hidden);
  ex.render(snapshot, rows);
  hero.explore.used = true;
  assert(!ex.canAct(hero.token.id) && ex.canMove(hero.token));
  hero.explore.exhausted = true;
  assert(!ex.canMove(hero.token) && ex.canMove(follower.token));
  ex.pick(follower.token.id);
  map.get(".explore-footer .btn--primary").click();
  await tick();
  assert.equal(calls[0][0], "map_explore");
  assert.equal(calls[0][1].p_op, "finish");
  assert.equal(calls[0][1].p_token_id, hero.token.id);
  hero.explore.done = true;
  ex.render(snapshot, rows);
  assert(!ex.canAct(follower.token.id) && !ex.canMove(follower.token));
  assert(map.get(".explore-footer .btn--primary").disabled);
  scene.role = "narrator";
  assert(ex.canMove(follower.token));
  ex.check(hero).click();
  await tick();
  assert.equal(calls[1][1].p_op, "reopen");
  scene.role = "player";
  ex.render({ combatReady: true }, []);
  assert(!ex.canMove(hero.token));
  assert(map.get(".explore-footer").hidden);
  ex.stop();
  w.supabase.rpc = originalRpc;
  console.log("OK: exploración, selección del seguidor, puertas, cierre de grupo y reapertura del narrador");
}
{
  const { status } = w.ABNMapScene.turnMovement;
  const range = w.ABNSheetMovement.combatRange;
  const healthy = range(4, -1);
  assert.equal(status(16, healthy), "free");
  assert.equal(status(16.01, healthy), "used");
  assert.equal(status(32, healthy), "used");
  assert.equal(status(32.01, healthy), "over");
  assert.equal(status(8, range(4, 2)), "free");
  assert.equal(status(9, range(4, 2)), "used");
  assert.equal(status(1, range(4, 3)), "used");
  assert.equal(status(8, range(4, 3)), "over");
  assert.equal(details.combatRange.max, 3);
  assert.equal(status(2, range(4, 5)), "over");
  assert.equal(status(1, range(4, 6)), "over");
}
{
  // Al volver a seleccionar a Selene se descuentan los tramos confirmados una sola vez.
  const originalRpc = w.supabase.rpc;
  w.supabase.rpc = async () => ({ data: { meters: 14, revision: 1, undo: true } });
  const token = { id: "selene", x: 14, y: 0, size: 1 };
  let area;
  const movement = w.ABNMapScene.turnMovement.bind({
    opening: {
      scene: {
        scene: { status: "in_game" },
        async dropToken(id, x, y, args) {
          token.x = x;
          return { meters: 14 + args.p_meters, revision: 2, undo: true };
        },
      },
      view: {
        store: { getState: () => ({ tokens: { selene: token } }) },
        followArea(position) { area = position; return noop; },
        travelLeg: ([origin], end) => ({ origin, before: 0, meters: Math.abs(end.x - origin.x) }),
      },
    },
    panel: map.get("#map-turns"), notify: noop, gm: () => false, preview: () => false,
  });
  const profile = { combatRange: w.ABNSheetMovement.combatRange(3, -1) };
  movement.render({ moveTurnId: "selene-6" }, { token, canRead: true, profile }, { isPC: true });
  await tick();
  movement.pick(token.id);
  assert.equal(area.diameter / 2, 15);
  assert.equal(area.x, 14);
  movement.drag(token.id, 29, 0);
  assert.equal(map.get(".travel-bar").dataset.level, "used");
  movement.drag(token.id, 30, 0);
  assert.equal(map.get(".travel-bar").dataset.level, "over");
  movement.drag(token.id, 26, 0);
  assert.equal(map.get(".travel-bar").dataset.level, "used");
  assert.equal(map.get(".travel-count").textContent, "26 / 29 m");
  assert(movement.drop(token.id, 26, 0));
  assert.equal(area.diameter / 2, 3);
  await tick();
  movement.pick(token.id);
  assert.equal(area.diameter / 2, 3);
  assert.equal(area.x, 26);
  assert.equal(map.get(".travel-count").textContent, "26 / 29 m");
  movement.stop();
  w.supabase.rpc = originalRpc;
}
{
  // Un PNJ delegado puede moverse, sin exponer los avisos a quien lo maneja.
  const token = { id: "guard", x: 0, y: 0 };
  const moves = [];
  const movement = w.ABNMapScene.turnMovement.bind({
    opening: {
      scene: {
        scene: {status:"in_game"},
        dropToken: async (...args) => { moves.push(args); return null; },
      },
      view: {
        store: { getState: () => ({ tokens: { guard: token } }) },
        travelLeg: path => ({ origin: path[0], before: 0, meters: 40 }),
      },
    },
    panel: map.get("#map-turns"), notify: noop, gm: () => false, preview: () => false,
  });
  movement.render({moveTurnId:"test"}, {token, canRead:true, profile:guard}, {isPC:false});
  movement.pick(token.id);
  movement.place(50, 50, 10);
  movement.drag(token.id, 200, 100);
  assert(map.get(".travel-area").hidden && map.get(".travel-bar").hidden && map.get(".travel-warning").hidden);
  assert(movement.drop(token.id, 200, 100));
  await tick();
  assert.equal(moves[0][3].p_meters, 40);
  assert.equal(moves[0][3].p_notice, null);
  movement.stop();
}
{
  const spell = w.AEEncounterPowers.getPowerById("power_quietus_silence_sphere");
  const profile = w.ABNMapScene.participants.describe({}, { stats: { Quietus: 1 } });
  assert.equal(profile.availablePowers[0], spell);
  const grid = { size: 50, metersPerCell: 1 };
  const tokens = { hero: { id: "hero" }, bruno: { id: "bruno" }, guard: { id: "guard" } };
  const rows = Object.values(tokens).map(token => ({ id: token.id, token, effects: {} }));
  rows.push({ ...rows[0], id: "bonus", isExtraAction: true });
  let active = "bruno";
  const marks = new Map();
  const view = {
    store: { getState: () => ({ grid, tokens }) },
    setShrouds: noop,
    followToken(id, place, range) {
      marks.set(id, { place, range });
      return () => marks.delete(id);
    },
  };
  const magic = w.ABNMapScene.tokenMagic.bind({
    opening: { view, scene: { role: "player", controlsToken: token => token.id === "hero" } },
    panel: map.get("#map-turns"), notify: noop, gm: () => false, preview: () => false,
    participants: { get: row => ({ canRead: true, token: row.token, profile }) },
    roster: () => rows, activeId: () => active,
  });
  const action = () => magic.entries("hero").find(e => e.label === "Poderes").children()[0];
  const count = () => w.document.querySelectorAll(".map-silence-badge:not([hidden])").length;
  assert(action().disabled);
  active = "hero";
  assert.equal(action().detail, "Radio 6 m");
  assert(!action().disabled);
  rows[0].effects.silence_sphere = true;
  magic.render(rows);
  assert.equal(marks.get("hero").range, 300);
  assert.equal(w.document.querySelectorAll(".is-silent").length, 1);
  marks.get("hero").place(100, 90, 20, 1, 10);
  marks.get("bruno").place(400, 100, 20, 1);
  marks.get("guard").place(401, 100, 20, 1);
  assert.equal(count(), 2, "El centro justo a 6 m queda dentro incluso durante el vuelo");
  marks.get("hero").place(0, 0, 0, 1);
  assert.equal(count(), 0, "Una fuente oculta no delata su ubicación");
  marks.get("hero").place(200, 200, 40, 2);
  marks.get("bruno").place(800, 200, 40, 2);
  marks.get("guard").place(802, 200, 40, 2);
  assert.equal(count(), 2);
  rows[2].effects.silence_sphere = true;
  magic.render(rows);
  marks.get("guard").place(1300, 200, 40, 2);
  assert.equal(count(), 3, "Una sola marca para Bruno en la intersección");
  marks.get("hero").place(100, 200, 40, 2);
  assert.equal(count(), 3, "La segunda esfera todavía cubre a Bruno");
  rows[2].effects.silence_sphere = false;
  magic.render(rows);
  assert.equal(count(), 1);
  grid.metersPerCell = 2;
  magic.render(rows);
  assert.equal(marks.get("hero").range, 150);
  rows[0].effects.silence_sphere = false;
  magic.render(rows);
  assert.equal(marks.size, 0);
  assert(!map.get(".map-silence-badge"));
  magic.stop();
  console.log("OK: Extinción, turnos, vuelo, visibilidad, escala y superposición de esferas");
}
load(w, "features/map-scene/player-preview.js");
{
  const originalRpc = w.supabase.rpc;
  const pending = [], masks = [];
  w.supabase.rpc = (name, args) => new Promise(resolve => pending.push({ name, args, resolve }));
  const roster = [
    { id: "a", mapTokenId: "sa", characterSheetId: "selene", name: "Selene", isPC: true },
    { id: "b", mapTokenId: "br", characterSheetId: "bruno", name: "Bruno", isPC: true },
    { id: "g", mapTokenId: "gh", followsId: "a" },
    { id: "h", mapTokenId: "hide", characterSheetId: "hidden", visible: false, isPC: true },
  ];
  const tokens = Object.fromEntries(roster.map(r => [r.mapTokenId, {
    id: r.mapTokenId, characterSheetId: r.characterSheetId, name: r.name, hidden: r.visible === false,
  }]));
  const preview = w.ABNMapScene.bindPlayerPreview({
    scene: { scene: { id: "scene" } }, view: { selectedTokens: ["br"], refreshPermissions: noop,
      store: { getState: () => ({ tokens }) }, setPreviewMemory: m => masks.push(m) },
    updateTurns: () => preview.sync(roster),
  }, noop, noop);
  const selector = map.get("#map-preview-player");
  preview.sync(roster);
  preview.set(true);
  assert.equal(selector.value, "bruno");
  assert.equal(selector.options.length, 2);
  assert(preview.controls(tokens.br) && !preview.controls(tokens.gh));
  selector.value = "selene";
  selector.onchange();
  assert(preview.controls(tokens.sa) && preview.controls(tokens.gh) && !preview.controls(tokens.br));
  assert.equal(pending[1].args.p_sheet_id, "selene");
  pending[1].resolve({ data: { sheets: ["selene"], mask: "A" } });
  pending[0].resolve({ data: { sheets: ["bruno"], mask: "B" } });
  await tick();
  assert.equal(masks.at(-1), "A");
  roster[2].followsId = "b";
  preview.sync(roster);
  assert(!preview.controls(tokens.gh));
  preview.refresh();
  preview.set(false);
  pending[2].resolve({ data: { sheets: ["selene"], mask: "late" } });
  await tick();
  assert.equal(masks.at(-1), null);
  assert(map.get("#map-preview").hidden);
  preview.stop();
  w.supabase.rpc = originalRpc;
  console.log("OK: vista del PJ seleccionado, cambio de seguidor, memorias y respuestas tardías");
}
load(w, "features/map-scene/pings.js");
{
  const host = map.get("#map-scene-canvas");
  const canvas = host.appendChild(w.document.createElement("canvas"));
  const sent = [], tracked = new Set();
  const session = {
    scene: { role:"narrator", scene:{ status:"in_game" }, sendPing: p => sent.push(p) },
    canPing: () => true,
    view: {
      tool:"measure", pingPosition: (x,y) => x > 0 ? { x:x * 2, y:y * 2 } : null,
      followArea(p, place) {
        tracked.add(p);
        place(p.x,p.y);
        return () => tracked.delete(p);
      },
    },
  };
  const markers = w.ABNMapScene.bindPings(session, { pingName: () => "Narrador" }, (tag, className, text="") =>
    Object.assign(w.document.createElement(tag), { className, textContent:text }));
  const signal = (x=15) => canvas.dispatchEvent(new w.MouseEvent("dblclick", { bubbles:true, clientX:x, clientY:20 }));
  signal();
  session.view.tool="move";
  signal(-1);
  session.canPing = () => false;
  signal();
  assert.equal(sent.length,0);
  session.canPing = () => true;
  signal();
  signal();
  assert.equal(sent.length,1);
  assert.deepEqual({...sent[0]}, { x:30, y:40, hue:44, name:"Narrador" });
  markers.show(null);
  markers.show({ ...sent[0], x:Infinity });
  markers.show({ ...sent[0], hue:"red" });
  assert.equal(tracked.size,1);
  markers.show({ ...sent[0], name:"<em>Selene</em>", hue:184 });
  assert.equal(tracked.size,2);
  assert(!map.get(".map-ping-name em"));
  assert.equal(sent.length,1);
  markers.stop();
  assert.equal(tracked.size,0);
  assert(!map.get(".map-ping"));
  canvas.remove();
  console.log("OK: ping local, coordenadas, herramientas, recepción, límite y limpieza");
}
load(w, "features/map-scene/encounter.js");
load(w, "features/map-scene/index.js");
await w.ABNMapScene.init();
await tick();
assert(!closed);
const library = map.get("#map-library");
const openLibrary = () => w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "a", bubbles: true }));
library.showModal = () => { library.open = true; };
library.close = () => { library.open = false; };
openLibrary();
assert(!library.open);
assert.equal(map.get('#map-scene-grid-opacity [role="slider"]'), null);
assert.equal(map.get("#map-scene-edit").disabled, true);
{
  const buttons = map.get("#map-scene-tools");
  assert(!map.get("#map-scene-toolbar").classList.contains("hidden"));
  assert.deepEqual(Array.from(buttons.querySelectorAll("button"), b => b.textContent),
    ["Mover","Regla","Centrar en mi personaje","Ver mapa completo"]);
  assert(map.get("#map-scene-end").parentElement.classList.contains("hidden"));
  assert(!map.get("#map-scene-side button"));
  const chosen = [], options = [];
  view.setTool = tool => chosen.push(tool);
  view.setMeasureTool = option => options.push(option);
  const key = key => w.document.body.dispatchEvent(new w.KeyboardEvent("keydown", { key, bubbles:true }));
  buttons.querySelector('[data-toolbar-item="measure"] button').click();
  assert.equal(chosen.at(-1),"measure");
  assert(!map.get("#map-scene-subbar button"));
  for (const code of ["k", "b", "p", "d", "w", "f"]) key(code);
  assert.deepEqual(chosen,["measure"]);
  assert.deepEqual(options,[]);
  key("m");
  key("m");
  key("Escape");
  assert.deepEqual(chosen,["measure","move","measure","move"]);
  console.log("OK: barra de jugador, regla temporal y atajos del narrador bloqueados");
}
assert.equal(map.get("#map-scene-title").textContent, "Nuevo");
assert.equal(map.get("#map-turns-list").children.length, 1);
assert(map.get("#map-turns-controls").hidden);
assert(!map.get("#map-turns-select").hidden);
assert(map.get("#map-turns-explore").disabled && map.get("#map-turns-combat").disabled);
assert.equal(map.get("#map-turns-combat").getAttribute("aria-pressed"),"true");
assert(!map.get(".turn-score").matches("input"));
assert.equal(map.get("#map-turns-list [aria-current]").textContent, "13Selene");
assert.equal(map.get("#map-turns-round").textContent, "Ronda 2");
const turnsOpen = () => map.get("#map-turns-toggle").getAttribute("aria-expanded") === "true";
const visibleTurns = () => Array.from(map.get("#map-turns-list").children).filter(li => !li.hidden).map(li => li.dataset.id);
const foldTurns = () => map.get("#map-turns-toggle").click();
assert(turnsOpen());
foldTurns();
assert.deepEqual(visibleTurns(), ["v"]);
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
assert(!turnsOpen());
assert.deepEqual(visibleTurns(), ["v"]);
foldTurns();
assert.deepEqual(visibleTurns(), ["j","v"]);
assert.equal(map.get("#mesa-back").getAttribute("href"), "#chronicle?id=c");
active = false;
await map.change();
await sheet.change();
assert.equal(bridge.state.connected, false);
assert.equal(snapshots.at(-1), null);
assert(closed);
assert.equal(player.get(".cd-mesa-card"), null);
assert(map.get("#map-scene-canvas").classList.contains("hidden"));
assert.equal(map.channels.size, 0);
assert.equal(map.get("#map-turns").hidden, true);
let tokens = {
  h: { id: "h", name: "Guardia Norte", resource: { kind: "archetype", stats: { Resistencia: 3, Fortaleza: 2, Ofuscación: 1 }, health: 7 }, hidden: true, color: 0x65c9f2 },
  v: { id: "v", name: "Selene", imageUrl: "selene.png", color: 0x000000, characterSheetId: "pc" },
  copy: { id: "copy", name: "Selene", characterSheetId: "pc" },
};
let syncTokens;
const roster = {
  getState: () => ({ tokens, grid: { size: 60, metersPerCell: 1 }, putToken(t) {
    const prev = tokens;
    tokens = { ...tokens, [t.id]: t };
    syncTokens({ tokens }, { tokens: prev });
  } }),
  subscribe: (callback) => { syncTokens = callback; },
};
const following = new Set(), centered = [], changes = [];
let selectionChanged, flyingTokens;
const opening = {
  encounterId: "e",
  view: {
    store: roster,
    setShrouds: noop,
    setFlyingTokens(ids) { flyingTokens = [...ids]; },
    selectedTokens: [],
    onSelectionChange(fn) {
      selectionChanged = fn;
      return () => { selectionChanged = null; };
    },
    centerToken(id) { centered.push(id); return true; },
    followArea() { return noop; },
    followToken(id, place) {
      const mark = { id, place };
      following.add(mark);
      place(40, 90, 20);
      return () => following.delete(mark);
    },
  },
  scene: {
    role: "narrator",
    scene: { name: "Nuevo", status: "in_game" },
    updateTokens(ids, patch) { changes.push([ids[0], patch.hidden]); },
  },
};
const stop = w.ABNMapScene.bindEncounter(opening, noop);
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
assert(!map.get("#map-turns-controls").hidden);
assert.equal(map.get("#map-turns-list").querySelectorAll("input").length, 2);
const avatar = (id) => map.get(`#map-turns-list [data-id="${id}"] .turn-avatar`);
const magic = opening.tokenActions("h");
assert.equal(magic.map(e => e.label).join(","), "Estados,Poderes,Al ser descubierto");
assert.equal(magic[0].children().map(e => e.label).join(","), "Volando,Cegado,Escondido,Derribado");
assert.equal(magic[1].children().map(e => e.label).join(","), "Ofuscación");
assert.equal(magic[0].children().find(e => e.label === "Escondido").checked, false);
assert.equal(opening.tokenActions("v").length, 1);
assert.equal(opening.tokenActions("inexistente").length, 0);
assert.equal(avatar("h").dataset.initial, "GN");
assert.equal(avatar("h").style.getPropertyValue("--token-color"), "#65c9f2");
assert.equal(avatar("v").style.getPropertyValue("--token-color"), "#000000");
assert(avatar("v").querySelector("img"));
assert(!avatar("v").querySelector(".turn-hidden"));
for (const id of ["h","x"]) assert(avatar(id).querySelector('.turn-hidden [data-atlas-icon="eye-off"]'));
const row = (id) => map.get(`#map-turns-list [data-id="${id}"]`);
const turnOrder = () => Array.from(map.get("#map-turns-list").children, li => li.dataset.id);
assert.deepEqual(turnOrder(), ["h", "v", "x"]);
const pointer = (id, type) => row(id).dispatchEvent(new w.Event(type));
assert.equal(map.get(".turn-marker").hidden, false);
assert.equal(map.get(".turn-marker").style.width, "40px");
assert.deepEqual([...following].map(m => m.id), ["v"]);
pointer("x", "pointerenter");
assert.deepEqual([...following].map(m => m.id), ["v", "h"]);
assert(!map.get(".turn-spotlight").hidden);
[...following][1].place(0, 0, 0);
assert(map.get(".turn-spotlight").hidden);
pointer("x", "pointerleave");
assert.equal(following.size, 1);
row("x").querySelector(".turn-person").click();
assert.deepEqual(centered, ["h"]);
assert(!map.get(".turn-actions"));
row("h").querySelector(".turn-toggle").click();
const showButton = row("h").querySelector(".turn-actions button");
assert.equal(showButton.getAttribute("aria-label"), "Mostrar");
const selectTokens = (...ids) => {
  opening.view.selectedTokens = ids;
  selectionChanged();
};
const selectedRows = () => turnOrder().filter(id => row(id).classList.contains("turn-selected"));
selectTokens("h");
assert.deepEqual(selectedRows(), ["h", "x"]);
assert.equal(row("v").getAttribute("aria-current"), "step");
selectTokens("h", "v");
assert(!map.get(".travel-area").hidden);
assert(map.get(".travel-bar").hidden);
assert.deepEqual(selectedRows(), ["h", "v", "x"]);
assert.equal(row("h").querySelector(".turn-actions button"), showButton);
assert.deepEqual([...following].map(m => m.id), ["v"]);
showButton.click();
assert.deepEqual(changes, [["h", false]]);
opening.turnsPreview(true);
assert(map.get(".travel-area").hidden);
assert.equal(opening.tokenActions("h").length, 0);
assert(!row("h") && !row("x") && !map.get(".turn-toggle"));
assert.deepEqual(selectedRows(), []);
row("v").querySelector(".turn-person").click();
assert.deepEqual(centered, ["h", "v"]);
opening.turnsPreview(false);
assert.deepEqual(selectedRows(), ["h", "v", "x"]);
selectTokens("copy");
assert.deepEqual(selectedRows(), ["v"]);
selectTokens();
assert.deepEqual(selectedRows(), []);
const originalRoster = tokens;
const guardCopy = { ...tokens.h, name: "Guardia 1" };
const copies = w.ABNMapScene.numberCopies([guardCopy, guardCopy, tokens.v], {
  ...tokens, h: guardCopy, g: { ...guardCopy, name: "Guardia 2", hidden: true },
});
assert.equal(copies.map(t => t.name).join(","), "Guardia 3,Guardia 4,Selene");
tokens = { ...tokens, h: { ...guardCopy, name: "Guardia 12" } };
syncTokens({ tokens }, { tokens: originalRoster });
assert.equal(avatar("h").querySelector(".token-serial").textContent, "12");
assert.equal(avatar("x").querySelector(".token-serial").textContent, "12");
assert(!avatar("v").querySelector(".token-serial"));
assert.equal(map.get(".map-traits .token-serial").textContent, "12");
assert.equal(w.document.querySelectorAll(".map-traits .token-serial").length,1);
opening.turnsPreview(true);
assert(!map.get(".map-traits .token-serial"));
opening.turnsPreview(false);
const numberedRoster = tokens;
tokens = originalRoster;
syncTokens({ tokens }, { tokens: numberedRoster });
assert(!map.get(".map-traits .token-serial"));
const before = tokens;
tokens = { ...tokens, h: { ...tokens.h, color: 0x00ccff } };
syncTokens({ tokens }, { tokens: before });
assert.equal(avatar("h").style.getPropertyValue("--token-color"), "#00ccff");
assert.equal(avatar("x").style.getPropertyValue("--token-color"), "#00ccff");
const visibleTokens = { ...tokens, h: { ...tokens.h, hidden: false } };
map.channels.get("map-turns:e").notify({ new: { data: { instances: [{ id: "h", name: "Guardia Norte", visible: true }] } } });
const hiddenTokens = tokens;
tokens = visibleTokens;
syncTokens({ tokens }, { tokens: hiddenTokens });
assert(!avatar("h").querySelector(".turn-hidden"));
assert.equal(avatar("h").style.getPropertyValue("--token-color"), "#00ccff");
assert.equal(following.size, 0);
row("h").querySelector(".turn-toggle").click();
const tokenActions = (id) => Array.from(row(id).querySelectorAll(".turn-action-row button"));
assert(tokenActions("h").every(b => !b.textContent && b.querySelector("[data-atlas-icon]")));
assert.deepEqual(tokenActions("h").map(b => b.getAttribute("aria-label")), ["Ocultar", "Resistir", "Aplicar daño", "Curar", "Tirar iniciativa"]);
const actionsOf = (name) => [...row("h").querySelectorAll(".turn-actions button")].find(b => (b.getAttribute("aria-label") || b.textContent) === name);
const resistanceRolls = [], resistanceNotices = [];
w.ABNRollNotifications = { notify(roll) { resistanceRolls.push(roll); } };
w.ABNNotifications = {controller:{pushNotification(n) { resistanceNotices.push(n); }}};
w.ABNSheetDiceSystem.configure({getDiceValues: async n => Array(n).fill(8)});
actionsOf("Resistir").click();
actionsOf("Solo Fortaleza · 2d10").click();
await tick();
assert.equal(resistanceRolls[0].result,"2 Éxitos");
assert.equal(resistanceNotices.length,1);
actionsOf("Resistir").click();
actionsOf("Resistencia + Fortaleza · 5d10").click();
await tick();
assert.equal(resistanceRolls[1].totalPool,5);
assert.equal(tokens.h.resource.health,7);
assert(actionsOf("Curar").disabled);
const originalRpc = w.supabase.rpc;
w.supabase.rpc = async (rpc, args) => {
  assert.equal(rpc,"change_map_health");
  assert.equal(args.p_token_id,"h");
  assert.equal(args.p_type,2);
  const data = [...args.p_expected];
  data[1] += args.p_delta;
  return { data };
};
actionsOf("Aplicar daño").click();
actionsOf("Aplicar").click();
await tick();
assert.equal(tokens.h.resource.health,6);
assert.equal(row("h").querySelectorAll(".turn-health .filled").length,6);
actionsOf("Curar").click();
row("h").querySelector(".turn-quantity .btn--primary").click();
await tick();
assert.equal(tokens.h.resource.health,7);
w.supabase.rpc = originalRpc;
console.log("OK: Fortaleza, resistencia, daño manual y curación independientes");
row("h").querySelector(".turn-actions button").click();
assert.deepEqual(changes.at(-1), ["h", true]);
const combat = {
  round: 1, activeInstanceId: "v",
  instances: [{ id:"v", name:"Selene", initiative:14 }, { id:"h", name:"Guardia", initiative:5 }],
};
const publishCombat = () => map.channels.get("map-turns:e").notify({ new: { data: combat } });
publishCombat();
assert.deepEqual(turnOrder(), ["v", "h"]);
combat.instances[0].mapTokenId="v";
combat.instances[1].mapTokenId="h";
combat.instances[0].isPC=true;
combat.instances[0].characterSheetId="pc";
{
  const menuLabels = id => opening.tokenActions(id).map(e=>e.label);
  const swords = () => opening.tokenActions("h").find(e=>e.icon==="swords");
  const originalRpc = w.supabase.rpc;
  let lastAction;
  w.supabase.rpc = async (rpc,args) => {
    if (rpc !== "change_map_initiative") return originalRpc(rpc,args);
    lastAction = args;
    return { data:combat };
  };
  delete combat.instances[1].initiative;
  combat.instances[1].conditions={flying:true};
  publishCombat();
  assert.deepEqual(turnOrder(),["v"]);
  assert(flyingTokens.includes("h"));
  assert(!menuLabels("v").includes("Remover"));
  assert(!menuLabels("h").includes("Seguir en iniciativa"));
  assert.equal(swords().label,"Agregar");
  assert.deepEqual(Array.from(swords().children,c=>c.label),["Tirar iniciativa","Al final"]);
  await swords().children[1].onClick();
  assert.equal(lastAction.p_action,"include");
  assert.equal(lastAction.p_value,0);
  await swords().children[0].onClick();
  assert(lastAction.p_value>=1);
  combat.activeInstanceId=null;
  publishCombat();
  await swords().onClick();
  assert.equal(lastAction.p_value,null);
  combat.instances[1].inInitiative=true;
  publishCombat();
  assert.deepEqual(turnOrder(),["v","h"]);
  assert(menuLabels("h").includes("Seguir en iniciativa"));
  combat.activeInstanceId="h";
  combat.instances[1].initiative=3;
  publishCombat();
  assert.equal(swords().label,"Remover");
  await swords().onClick();
  assert.equal(lastAction.p_action,"exclude");
  assert.equal(lastAction.p_previous.nextId,"v");
  assert.equal(lastAction.p_previous.round,2);
  w.supabase.rpc=originalRpc;
}
delete combat.instances[0].isPC;
delete combat.instances[0].characterSheetId;
delete combat.instances[1].conditions;
combat.activeInstanceId="v";
combat.instances[1].initiative=24;
combat.instances[1].followsId="v";
publishCombat();
assert.deepEqual(turnOrder(),["v","h"]);
assert(!row("h").querySelector(".turn-score"));
assert.equal(row("h").querySelector(".turn-branch").title,"Sigue a Selene");
const followerMenu=opening.tokenActions("h").find(item=>item.label==="Seguir en iniciativa");
assert.equal(followerMenu.children.find(c=>c.label==="Selene").checked,true);
assert(!opening.tokenActions("h").some(e=>e.replacesRemove));
assert(!opening.tokenActions("v").some(item=>item.label==="Seguir en iniciativa"));
combat.instances[0].conditions = { flying: true };
combat.instances[0].visible = false;
publishCombat();
assert.deepEqual(flyingTokens, ["v"]);
assert(map.get(".turn-marker").classList.contains("has-badges"));
assert.deepEqual(turnOrder(), ["v", "h"]);
assert.equal(row("v").getAttribute("aria-current"), "step");
opening.turnsPreview(true);
assert.equal(opening.tokenActions("h").length, 0);
assert.deepEqual(turnOrder(), ["h"]);
assert.equal(row("h").querySelector(".turn-branch-loose").title,"Seguidor");
assert.deepEqual(flyingTokens, []);
assert.equal(map.get("#map-turns-round").textContent, "Ronda 1");
assert(!map.get("#map-turns-list [aria-current]"));
if (turnsOpen()) foldTurns();
assert.deepEqual(visibleTurns(), []);
assert(map.get("#map-turns-list").hidden);
assert(map.get(".turn-marker").hidden);
opening.turnsPreview(false);
assert.deepEqual(flyingTokens, ["v"]);
combat.instances[0].conditions.flying = false;
combat.instances[0].visible = true;
combat.instances[1].visible = false;
publishCombat();
assert.deepEqual(turnOrder(), ["v", "h"]);
assert.deepEqual(flyingTokens, []);
assert(!map.get(".turn-marker").classList.contains("has-badges"));
const prevRpc = w.supabase.rpc;
let advanced;
w.supabase.rpc = async (rpc, args) => {
  if (rpc === "map_turn_travel") return prevRpc(rpc, args);
  assert.equal(rpc, "change_map_initiative");
  assert.equal(args.p_action, "advance");
  advanced = args.p_target;
  return { data: { ...combat, activeInstanceId: advanced } };
};
row("v").querySelector(".turn-toggle").click();
assert.deepEqual(tokenActions("v").map(b => b.getAttribute("aria-label")), ["Ocultar"]);
const nextTurnButton = map.get("#map-turns-controls #map-turns-next");
assert.equal(nextTurnButton.getAttribute("aria-label"), "Siguiente turno");
nextTurnButton.click();
await tick();
assert.equal(advanced, "h");
assert(!turnsOpen());
assert.deepEqual(visibleTurns(), ["h"]);
assert(!map.get("#map-turns-list").hidden);
assert(row("h").querySelector(".turn-hidden"));
row("h").querySelector(".turn-person").click();
assert.equal(centered.at(-1),"h");
assert(!turnsOpen());
foldTurns();
assert.deepEqual(visibleTurns(), ["v","h"]);
foldTurns();
delete combat.instances[1].followsId;
combat.instances[1].initiative=5;
assert.deepEqual([...following].map(m => m.id), ["h"]);
w.supabase.rpc = prevRpc;
const sentBefore = resistanceNotices.length;
row("h").querySelector(".turn-toggle").click();
actionsOf("Resistir").click();
actionsOf("Solo Fortaleza · 2d10").click();
await tick();
assert.equal(resistanceRolls.length, 3);
assert.equal(resistanceNotices.length, sentBefore);
combat.instances.push({ id:"extra", isExtraAction:true, extraActionSourceInstanceId:"v", initiative:1 });
combat.activeInstanceId = "extra";
publishCombat();
assert.equal(row("extra").getAttribute("aria-current"), "step");
assert.deepEqual(visibleTurns(), ["extra"]);
assert(!row("extra").querySelector(".turn-toggle"));
assert(!nextTurnButton.disabled);
pointer("v", "pointerenter");
assert(!map.get(".turn-spotlight").hidden);
pointer("v", "pointerleave");
assert(map.get(".turn-spotlight").hidden);
// El turno eliminado deja un lugar entre los brazos 1 y 3 hasta que avance el narrador.
const arms = [1,2,3].map(i=>({ id:"arm"+i, mapTokenId:"arm"+i, name:"Tentáculo "+i, followsId:"v", isSummon:true }));
for (const arm of arms) roster.getState().putToken({
  id:arm.id, name:arm.name, resource:{kind:"archetype",summonType:"tentacle",summonedBy:"v",health:4,maxHealth:4},
});
combat.instances.push(arms[0], arms[2]);
combat.dismissedTurn = arms[1];
combat.activeInstanceId = arms[1].id;
publishCombat();
assert(!turnOrder().includes("arm2"));
assert.deepEqual(visibleTurns(), []);
assert(map.get("#map-turns-round").textContent.includes("Invocación retirada"));
const removeArm = opening.tokenActions("arm1").find(item=>item.label==="Retirar invocación");
assert(removeArm.destructive && removeArm.replacesRemove);
const requests = [];
w.supabase.rpc = async (name,args) => {
  if (name === "map_turn_travel") return prevRpc(name,args);
  requests.push([name,args]);
  return { data:combat };
};
await removeArm.onClick();
assert.equal(requests[0][0],"change_map_trait");
assert.equal(requests[0][1].p_key,"dismiss_summon");
assert.equal(requests[0][1].p_token_id,"arm1");
nextTurnButton.click();
await tick();
assert.equal(requests[1][1].p_target,"arm3");
w.supabase.rpc = prevRpc;
{
  const rpc = [];
  let state = { exploreId: "cycle", exploreRound: 1, instances: [{ id: "v", name: "Selene", isPC: true,
    mapTokenId: "v", visible: true, explore: { leader: "v", key: "cycle", round: 1 } }] };
  const publish = () => map.channels.get("map-turns:e").notify({ new: { data: state } });
  w.supabase.rpc = async (method,args) => {
    if (method === "map_explore") return { data:{ free:10, max:20 } };
    if (method !== "map_discovery") return prevRpc(method,args);
    rpc.push(args.p_op);
    if (args.p_op === "ack") {
      const slot = args.p_kind + ":" + args.p_target;
      assert.equal(state.discoveries[slot].key, args.p_key);
      state = { ...state, discoveries: { ...state.discoveries, [slot]: { ...state.discoveries[slot], ack:true } } };
    } else {
      state = { ...state, explorePaused: args.p_op === "pause" };
    }
    return { data: state };
  };
  publish();
  const pause = map.get("#map-turns-pause");
  if (turnsOpen()) foldTurns();
  assert(map.get("#map-turns-list").hidden);
  assert(!pause.hidden);
  pause.click();
  await tick();
  assert(!turnsOpen());
  assert(map.get(".explore-alert").hidden);
  const exploreMode = map.get("#map-turns-explore"), combatMode = map.get("#map-turns-combat");
  assert.equal(map.get("#map-turns-mode").textContent, "En pausa");
  assert.equal(map.get("#map-turns").dataset.mode, "explore");
  assert.equal(exploreMode.getAttribute("aria-pressed"), "true");
  assert.equal(combatMode.getAttribute("aria-pressed"), "false");
  exploreMode.click();
  assert(!turnsOpen());
  assert.equal(pause.title, "Continuar exploración");
  pause.click();
  await tick();
  assert.deepEqual(rpc, ["pause","resume"]);
  const pinMenu = opening.discovery.menu("pin","chapel")[0];
  assert.equal(pinMenu.label,"Al ver este POI");
  assert.equal(pinMenu.children[2].label,"Avisar y pausar");
  state = { ...state, explorePaused: true, discoveries: {
    "npc:h": { kind:"npc", id:"h", mode:"pause", firedBy:"v", key:"k" },
  }};
  publish();
  assert(map.get(".explore-alert-row").textContent.includes("Selene descubrió a"));
  map.get(".explore-alert-row button").click();
  assert.equal(centered.at(-1),"h");
  opening.turnsPreview(true);
  assert(map.get(".explore-alert").hidden && !map.get(".explore-alert").textContent);
  assert.equal(map.get("#map-turns-mode").textContent, "En pausa");
  assert.equal(map.get("#map-turns").dataset.mode, "explore");
  assert(!map.get("#map-turns-select").hidden);
  assert(exploreMode.disabled && combatMode.disabled);
  assert.equal(exploreMode.getAttribute("aria-pressed"), "true");
  combatMode.click();
  assert(pause.hidden && !opening.discovery.menu("pin","chapel").length);
  opening.discovery.checkSight(() => true);
  assert.equal(rpc.length,2);
  opening.turnsPreview(false);
  assert(!exploreMode.disabled && !combatMode.disabled);
  const decisions = () => [...map.get(".explore-alert-actions").querySelectorAll("button")];
  assert.deepEqual(decisions().map(b => b.textContent), ["Dejar en pausa","Pasar a combate","Continuar"]);
  decisions()[0].click();
  await tick();
  publish();
  assert.deepEqual(rpc, ["pause","resume","ack"]);
  assert(state.explorePaused && map.get(".explore-alert").hidden);
  assert.equal(pause.title, "Continuar exploración");
  assert(!map.get("#map-turns-select").hidden);
  pause.click();
  await tick();
  assert(!state.explorePaused && map.get(".explore-alert").hidden);
  assert(map.get("#map-turns-mode").hidden);
  assert.equal(exploreMode.getAttribute("aria-pressed"), "true");
  state = { ...state, discoveries: {
    "npc:h": { kind:"npc", id:"h", mode:"notify", firedBy:"v", key:"next" },
  }};
  publish();
  decisions()[0].click();
  await tick();
  assert.deepEqual(rpc.slice(-2), ["pause","ack"]);
  assert(state.explorePaused && map.get(".explore-alert").hidden);
  const actions = [];
  w.supabase.rpc = async (name, args) => {
    if (name === "map_explore") return { data:{ free:10, max:20 } };
    assert.equal(name, "change_map_initiative");
    actions.push(args.p_action);
    return { data:args.p_action === "prepare" ? { combatReady:true, instances:[] } : snapshotForReset };
  };
  const snapshotForReset = { ...state, explorePaused:false };
  const confirm = w.confirm;
  w.confirm = () => false;
  combatMode.click();
  assert(combatMode.disabled && exploreMode.disabled);
  await tick();
  assert.equal(combatMode.getAttribute("aria-pressed"), "true");
  assert.equal(map.get("#map-turns").dataset.mode, "combat");
  assert(!turnsOpen());
  combatMode.click();
  exploreMode.click();
  await tick();
  assert.deepEqual(actions, ["prepare"]);
  w.confirm = () => true;
  exploreMode.click();
  await tick();
  assert.deepEqual(actions, ["prepare","reset"]);
  assert.equal(map.get("#map-turns").dataset.mode, "explore");
  assert.equal(exploreMode.getAttribute("aria-pressed"), "true");
  w.confirm = confirm;
  w.supabase.rpc = prevRpc;
}
stop();
assert.equal(following.size, 0);
assert.equal(selectionChanged, null);
assert(!map.get(".turn-marker") && !map.get(".turn-spotlight"));
console.log("OK: foco y cámara locales, aro activo, Celeridad, controles y vista de jugador");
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
const batches = [];
const previews = [];
const updates = [];
view.previewGridOpacity = (value) => previews.push(value);
w.ABNMapEngine.openScene = async () => ({
  role: "narrator",
  scene: { chronicleId: "c", status: "in_game", name: "Nuevo" },
  async addTokens(tokens) { batches.push(tokens); },
  async updateScene(patch) {
    updates.push({ ...patch });
    grid.alpha = patch.gridOpacity / 100;
  },
  close: noop,
});
w.location.hash = "#map-scene?id=s";
await w.ABNMapScene.init();
assert(!map.get("#map-scene-end").parentElement.classList.contains("hidden"));
assert(map.get('#map-scene-tools [data-toolbar-item="lighting"]'));
const poiTool = map.get('#map-scene-tools [data-toolbar-item="pin"]');
assert.equal(poiTool.querySelectorAll("button").length, 1);
assert.equal(poiTool.querySelector("button").textContent, "POI");
assert(map.get("#map-scene-side button"));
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

// Probar el selector sobre los controladores reales, sin escribir en una crónica.
map.get("#mesa-panel").hidePopover = noop;
w.structuredClone = structuredClone;
w.abnGetSession = async () => ({ data: { session: { user: { id: "n" } } } });
view.freeTokenSpots = (count) => Array.from({ length: count }, (_, i) => ({ x: i * 70, y: 0 }));
view.store.getState = () => ({ grid, lighting: {}, tokens: { a: { characterSheetId: "p1", name: "Selene" } } });
const silhouette = { version: 1, aspect: 2.5, rings: [[{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.1 }, { x: 0.9, y: 0.9 }]] };
const resources = {
  chronicle_characters: [{ character: { id: "p1", name: "Selene" } }, { character: { id: "p2", name: "Mora" } }],
  chronicle_entities: [{ id: "n1", kind: "npc", name: "Roberto", tags: ["Comisaría"] },
    { id: "o1", kind: "object", name: "Llave" }],
  encounter_design_assets: [{ id: "car", name: "Auto", image_path: "auto.png", silhouette, tags: ["Vehículo"] }],
  templates: [{ id: "t1", name: "Policía", data: { maxHealth: 6, groups: [{ fields: [] }] } }],
};
w.Image = class {
  constructor() { assert.fail("Una silueta ya guardada no debe volver a analizarse"); }
};
w.supabase.storage = { from: (bucket) => ({ getPublicUrl: (path) => ({ data: { publicUrl: bucket + "/" + path } }) }) };
w.supabase.from = (table) => ({
  select() { return this; }, eq() { return this; }, in() { return this; },
  is() { return this; }, or() { return this; }, abortSignal() { return { data: resources[table] }; },
});
openLibrary();
await tick();
assert(library.open);
assert.equal(map.get(".library-card:disabled .library-name").textContent, "Selene");
const search = (q) => {
  const input = map.get(".library-search input");
  input.value = q;
  input.dispatchEvent(new w.Event("input"));
};
for (const q of ["mora", "comisaria", "llave", "policia"]) {
  search(q);
  assert.equal(library.querySelectorAll(".library-card").length, 1);
  map.get(".library-card").click();
}
map.get('.library-pick [aria-label="Sumar Policía"]').click();
map.get('.app-tab[data-kind="decor"]').click();
search("vehiculo");
map.get(".library-card").click();
map.get('.library-pick [aria-label="Sumar Auto"]').click();
assert.equal(map.get(".library-count").textContent, "7");
map.get(".library-selection input").checked = true;
map.get(".library-add").click();
await tick();
assert(!library.open);
assert.equal(batches.length, 1);
const [pc, npc, object, one, two, car, other] = batches[0];
assert.equal(car.imageUrl, "encounter-assets/auto.png");
assert.equal(JSON.stringify(car.resource), JSON.stringify({ kind: "decor", assetId: "car", width: 1, aspect: 2.5, contours: silhouette.rings }));
assert.notEqual(car.resource, other.resource);
assert.equal(pc.characterSheetId, "p2");
assert.equal(npc.resource.entityId, "n1");
assert.equal(object.resource.entityId, "o1");
assert.equal(one.name, "Policía 1");
assert.equal(two.name, "Policía 2");
assert.notEqual(one.resource.groups, two.resource.groups);
assert.equal(one.resource.health, 6);
assert(batches[0].every((t) => t.hidden));
openLibrary();
await tick();
assert.equal(map.get(".library-count").textContent, "0");
assert(!map.get(".library-selection input").checked);
library.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
assert(!library.open);
// La cama ocupa media imagen de alto, con márgenes transparentes. El ancho
// de la textura completa en casillas cambia con la grilla, su lado visible no.
const bed = {
  id: "bed", name: "Cama", image_path: "cama.png", length_meters: 2,
  silhouette: { version: 1, aspect: 0.5, rings: [[
    { x: 0.1, y: 0.25 }, { x: 0.9, y: 0.25 }, { x: 0.9, y: 0.75 }, { x: 0.1, y: 0.75 },
  ]] },
};
resources.encounter_design_assets.push(bed);
resources.encounter_design_assets[0].length_meters = 4;
for (const metersPerCell of [1, 1.5, 0.5]) {
  grid.metersPerCell = metersPerCell;
  openLibrary();
  await tick();
  map.get('.app-tab[data-kind="decor"]').click();
  search("cama");
  assert.match(map.get(".library-summary").textContent, /2 m/);
  map.get(".library-card").click();
  map.get('.library-pick [aria-label="Sumar Cama"]').click();
  search("auto");
  map.get(".library-card").click();
  map.get(".library-add").click();
  await tick();
  const [firstBed, secondBed, sizedCar] = batches.at(-1);
  assert.equal(firstBed.resource.width, secondBed.resource.width);
  assert.equal(firstBed.resource.width / firstBed.resource.aspect * 0.5 * metersPerCell, 2);
  assert.equal(sizedCar.resource.width * 0.8 * metersPerCell, 4);
  assert.equal(car.resource.width, 1);
}
console.log("OK: lado mayor de decorados, márgenes, distintas grillas y copias independientes");
console.log("OK: biblioteca, rol, búsqueda por etiqueta, selección múltiple, arquetipos, decorados y ocultos");
console.log(
  "OK: visibilidad de la grilla, Mesa, jugador, legado, enlace embebido, hoja, cierre del mapa, reapertura, canales y enlace inaccesible",
);
for (const ctx of [gm, map, sheet, player]) ctx.w.close();


// Un píxel de sombra con alfa 1 también debe conservarse al quitar márgenes.
const editor = world(read("fragments/resource-manager.html")).w;
load(editor, "features/resource-manager/decor-crop.js");
const dialog = editor.document.querySelector("#modal-decor");
const picture = dialog.querySelector(".ct-crop-image img");
picture.decode = async () => {};
Object.defineProperties(picture, { naturalWidth: { value: 6 }, naturalHeight: { value: 4 } });
const rgba = new Uint8ClampedArray(6 * 4 * 4);
rgba[(6 + 1) * 4 + 3] = 1;
rgba[(12 + 4) * 4 + 3] = 255;
editor.HTMLCanvasElement.prototype.getContext = () => ({ drawImage: noop, getImageData: () => ({ data: rgba }) });
let changed;
const crop = editor.ABNDecorCrop.create(dialog, (value) => { changed = value; });
const lengthHint = dialog.querySelector("#decor-length-hint").textContent;
await crop.load("decor.png");
assert.equal(dialog.querySelector("#decor-length-hint").textContent, lengthHint);
const dimensions = () => dialog.querySelector(".ct-crop-size").textContent;
assert.equal(dimensions(), "6 × 4 px");
dialog.querySelector('[data-crop="trim"]').click();
assert.equal(dimensions(), "4 × 2 px");
assert(changed);
dialog.querySelector('[data-edge="e"]').dispatchEvent(new editor.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
assert.equal(dimensions(), "3 × 2 px");
dialog.querySelector('[data-crop="reset"]').click();
assert.equal(dimensions(), "6 × 4 px");
assert(!changed);
crop.clear();
assert(picture.parentElement.hidden);
console.log("OK: secciones del narrador, ajuste de transparencia, edición y restablecimiento del recorte");

// Un autoguardado con salud anterior no puede borrar el daño de la mesa.
{
  const client = new JSDOM('<input class="inputHealth" id="magullado-value" value="0">', {
    runScripts: "outside-only", url: "http://localhost/",
  });
  const win = client.window;
  const field = win.document.querySelector("input");
  const writes = [];
  let listener, pending;
  const db = {
    channel() { return this; },
    on(event, config, callback) { listener = callback; return this; },
    subscribe() { return this; },
    from() { pending = null; return this; },
    update(patch) { pending = patch.data; return this; },
    eq(key, value) { if (key !== "id") assert.equal(value, "updated"); return this; },
    is(key, value) { assert.equal(key, "data->>mapHealthRevision"); assert.equal(value, null); return this; },
    select() { return this; },
    async maybeSingle() {
      if (!pending) return { data: { h0: "updated", h1: "2" } };
      writes.push(pending);
      return { data: pending.mapHealthRevision ? { id: "pc" } : null };
    },
  };
  load(win,"features/character-sheets/modules/persistence.js");
  const persistence = win.ABNSheetPersistence;
  let updates=0;
  win.ABNSheetHealthBlood = { updateHealthSquares() { updates++; }, updateDamagePenalty: noop };
  persistence.configure({
    supabaseClient: db, getCurrentSheetId: () => "pc",
    getCharacterData: () => JSON.stringify({nombre:"Selene", "magullado-value":field.value}),
  });
  persistence.watchHealth("pc", {});
  await persistence.flushPendingSave();
  assert.equal(field.value,"2");
  await persistence.flushPendingSave();
  assert.equal(writes[1].mapHealthRevision,"updated");
  assert.equal(writes[1]["magullado-value"],"2");
  listener({new:{data:writes[1]}});
  assert.equal(updates,1);
  win.close();
  console.log("OK: el autoguardado desactualizado recupera la salud y no duplica cambios");
}
