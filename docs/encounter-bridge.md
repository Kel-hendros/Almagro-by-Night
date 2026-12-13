# Encounter–Sheet Bridge Architecture

The bridge enables **bidirectional communication** between the active character sheet page (parent window) and the character sheet running inside an iframe, synchronizing encounter state in real time.

## File Map

| File | Runs in | Purpose |
|------|---------|---------|
| `features/active-character-sheet/encounter-bridge.js` | Parent | Connects to Supabase, subscribes to encounter changes, posts state to iframe |
| `features/active-character-sheet/encounter-bar.js` | Parent | Renders a slim status bar (round, turn) above the iframe |
| `features/active-character-sheet/controller.js` | Parent | Orchestrates bridge + bar lifecycle (init / destroy) |
| `features/character-sheets/modules/encounter-blood-tracker.js` | Iframe | Enforces blood-per-turn limit, shows indicator in blood card |
| `features/character-sheets/modules/health-blood.js` | Iframe | Blood consumption hooks (`beforeConsume` / `afterConsume`) |
| `features/character-sheets/modules/disciplines.js` | Iframe | Celerity activation → bypass + RPC notification |
| `features/active-encounter/active-encounter-turns.js` | Narrator | `nextTurn()` cleans up expired extra-action instances on round advance |
| `encounter_bridge.sql` | Database | Partial unique index + RPCs (`get_active_encounter_for_chronicle`, `add_encounter_extra_actions`) |

## Data Flow

```
┌──────────────────────────────────────────────────┐
│  Parent (active-character-sheet page)            │
│                                                  │
│  encounter-bridge.js                             │
│    ├─ connect() → RPC get_active_encounter…      │
│    ├─ subscribes to postgres_changes on encounter│
│    ├─ emits CustomEvents on window               │
│    └─ postMessage → iframe (abn-encounter-state) │
│                                                  │
│  encounter-bar.js                                │
│    └─ listens to CustomEvents → updates bar UI   │
└──────────────┬───────────────────────────────────┘
               │ postMessage (parent → iframe)
               │ type: "abn-encounter-state"
               ▼
┌──────────────────────────────────────────────────┐
│  Iframe (character-sheets/index.html)            │
│                                                  │
│  encounter-blood-tracker.js                      │
│    ├─ listens for abn-encounter-state messages   │
│    ├─ tracks bloodSpent per regular turn         │
│    ├─ hooks into health-blood beforeConsume/after │
│    └─ shows indicator in .blood-card             │
│                                                  │
│  disciplines.js (Celerity handler)               │
│    ├─ sets celeridadBypass before blood spending  │
│    └─ posts abn-celeridad-activate → parent      │
└──────────────┬───────────────────────────────────┘
               │ postMessage (iframe → parent)
               │ type: "abn-celeridad-activate"
               ▼
┌──────────────────────────────────────────────────┐
│  encounter-bridge.js (handleFrameMessage)        │
│    └─ calls RPC add_encounter_extra_actions      │
│       → inserts Celerity extra-action instances  │
│       → encounter update triggers realtime       │
└──────────────────────────────────────────────────┘
```

## Custom Events (on `window`, parent frame)

| Event | Fired when | `event.detail` |
|-------|-----------|----------------|
| `abn-encounter-connected` | First encounter data arrives | snapshot |
| `abn-encounter-updated` | Any encounter data change | snapshot |
| `abn-encounter-turn-changed` | `activeInstanceId` changes | snapshot |
| `abn-encounter-round-changed` | Round number increments | snapshot |
| `abn-encounter-disconnected` | Encounter ends or goes offline | `{}` |

**Snapshot shape:**
```js
{
  encounterId, encounterName, round, activeInstanceId,
  myInstance, isMyTurn, instances, connected
}
```

## postMessage Protocol

### Parent → Iframe: `abn-encounter-state`
```js
{
  type: "abn-encounter-state",
  connected: boolean,
  encounterId: string | null,
  sheetId: string | null,
  round: number,
  isMyTurn: boolean,
  normalTurnId: string | null,
  activeInstanceId: string | null,
}
```
Sent on: connect, every encounter update, iframe `load` event.

### Iframe → Parent: `abn-celeridad-activate`
```js
{
  type: "abn-celeridad-activate",
  encounterId: string,
  sheetId: string,
  count: number,     // 0 = deactivate, 1-5 = extra actions
}
```

## Database Objects (`encounter_bridge.sql`)

### Partial unique index
```sql
idx_encounters_one_active_per_chronicle
  ON encounters (chronicle_id)
  WHERE status = 'in_game' AND chronicle_id IS NOT NULL
```
Enforces at most **one active encounter per chronicle**.

### `get_active_encounter_for_chronicle(p_chronicle_id uuid)` → jsonb
Lightweight RPC returning `{ id, name, status, round, activeInstanceId, instances }` or `null`. Called once on bridge connect, then realtime takes over.

### `add_encounter_extra_actions(p_encounter_id, p_character_sheet_id, p_action_type, p_count)` → boolean
- Locks the encounter row (`FOR UPDATE`)
- Validates ownership (player must own the sheet, unless admin)
- Removes existing extra actions for this sheet + current round (idempotent)
- `count = 0` → deactivation only (removes extras, adds nothing)
- `count > 0` → creates N instances with `isExtraAction: true`, placed after lowest initiative
- Extra action fields: `isExtraAction`, `extraActionType`, `extraActionRound`, `extraActionSourceInstanceId`

## Blood-Per-Turn Enforcement

The blood tracker hooks into `health-blood.js` via `setConsumeHooks()`:
- **`beforeConsume(points)`** — returns `false` to block if `bloodSpent + points > limit`
- **`afterConsume(points)`** — increments `bloodSpent`
- **Celerity bypass** — `disciplines.js` sets `setCeleridadBypass(true)` before spending blood for Celerity, then `false` after. Both hooks skip tracking during bypass.
- **Reset** — Each PC receives a new `normalTurnId` on their regular turn. A round change, a follower's turn or a Celerity action leaves it intact. The sheet restores the saved spend for the same encounter and turn, even across reloads. `isMyTurn` includes extra actions and controls the turn indicator.

Blood-per-turn limits by generation: Gen 10+ = 1, 9 = 2, 8 = 3, 7 = 4, 6 = 6, 5 = 8, 4 = 10, ≤3 = 99.

## Lifecycle

### Startup (navigating to `#active-character-sheet`)
1. `controller.initPage()` → `encounterBar.bind()` → `encounterBridge.connect()`
2. Bridge resolves `sheetId` + `chronicleId`, calls `get_active_encounter_for_chronicle`
3. If active encounter found → `applyEncounterData()` → events + postMessage
4. If no encounter → polls every 15s until one appears
5. Inside iframe, `encounter-blood-tracker.init()` listens for messages and hooks blood consumption

### Teardown (navigating away)
1. `router.js` detects route change → calls `controller.destroyPage()`
2. `destroyPage()` → `encounterBar.destroy()` + `encounterBridge.destroy()`
3. Bridge: clears poll, unsubscribes realtime, removes message/load listeners, resets state

### Iframe reload
The bridge binds the iframe's `load` event. When the iframe finishes loading, `handleFrameLoad()` re-sends the current encounter state so the blood tracker picks it up.

## Extra Action Cleanup

When `nextTurn()` in `active-encounter-turns.js` detects a round wrap, it filters out expired extra-action instances where `extraActionRound < newRound`. This prevents Celerity ghosts from piling up across rounds.

## Roll Feed (Live Dice Notifications on Map)

When a character rolls dice during an active encounter, the result is broadcast to all connected clients and displayed as a floating notification on the tactical map.

### Data Flow

```
┌──────────────────────────────────────────────────┐
│  Iframe (character-sheets)                       │
│                                                  │
│  dice-system.js                                  │
│    └─ broadcastRollToParent()                    │
│       → postMessage("abn-dice-roll-result")      │
└──────────────┬───────────────────────────────────┘
               │ postMessage (iframe → parent)
               ▼
┌──────────────────────────────────────────────────┐
│  Parent (encounter-bridge.js)                    │
│    └─ handleFrameMessage()                       │
│       → broadcastDiceRoll() via Supabase         │
│         Realtime broadcast channel               │
│         "encounter-rolls-{encounterId}"          │
│       → enriches payload with sheetId            │
└──────────────┬───────────────────────────────────┘
               │ Supabase Realtime broadcast
               │ (no DB writes — ephemeral pub/sub)
               ▼
┌──────────────────────────────────────────────────┐
│  roll-feed.js (in every VTT instance)            │
│    ├─ Standalone VTT (narrator)                  │
│    └─ Embedded VTT (persiana iframe)             │
│       → subscribes to same broadcast channel     │
│       → renders floating notification            │
│       → auto-dismiss after 15s or click X        │
│       → if rollType="initiative" & callback:     │
│            calls onInitiativeRoll(roll)           │
│                        │                         │
└────────────────────────┼─────────────────────────┘
                         │ callback (initiative only)
                         ▼
┌──────────────────────────────────────────────────┐
│  active-encounter.js                             │
│    └─ applyBroadcastInitiative(roll)             │
│       → matches instance by sheetId or name      │
│       → updates inst.initiative                  │
│       → render() + saveEncounter()               │
└──────────────────────────────────────────────────┘
```

### postMessage: `abn-dice-roll-result`

Sent from `dice-system.js` (iframe) to parent after every dice roll or initiative roll.

**Dice roll:**
```js
{
  type: "abn-dice-roll-result",
  id: string,              // crypto.randomUUID()
  timestamp: number,       // Date.now()
  rollType: "dice",
  characterName: string,
  avatarUrl: string | null,
  rollName: string,        // from saved roll context, or ""
  pool1: string,           // e.g. "Fuerza"
  pool1Size: number,
  pool2: string,           // e.g. "Atletismo"
  pool2Size: number,
  modifier: number,
  totalPool: number,
  difficulty: number,
  rolls: number[],         // sorted d10 results descending
  result: string,          // "3 Éxitos", "Fallo", "Fracaso"
  status: string,          // "success" | "fail" | "botch"
  damagePenalty: number,
  damagePenaltyApplied: boolean,
  willpower: boolean,
  specialty: boolean,
  potencia: boolean,
  potenciaLevel: number,
}
```

**Initiative roll:**
```js
{
  type: "abn-dice-roll-result",
  id: string,
  timestamp: number,
  rollType: "initiative",
  characterName: string,
  avatarUrl: string | null,
  total: number,
  breakdown: string,       // "d10: 7  +  Destreza: 3  +  Astucia: 4"
  status: "success",
}
```

### Broadcast Payload Enrichment

`encounter-bridge.js` enriches the roll payload before broadcasting:

```js
payload: Object.assign({}, data, { sheetId: state.sheetId })
```

This injects the `sheetId` (character sheet UUID) into every broadcast. The iframe does not send `sheetId` — the bridge owns it and adds it at broadcast time. This allows the VTT to match initiative rolls to encounter instances without coupling the iframe to encounter internals.

### Broadcast Channel

- Name: `encounter-rolls-{encounterId}`
- Type: Supabase Realtime **broadcast** (not postgres_changes)
- Event: `dice-roll`
- No data is persisted to the database — purely ephemeral.

### Roll Feed UI (`roll-feed.js`)

- Module: `features/active-encounter/roll-feed.js`
- Loaded in the active-encounter script chain via `index.js`
- Creates a floating container (`.ae-roll-feed`) inside `#ae-map-container`
- Positioned `top: 60px; right: 12px` on the map area
- Each notification shows: character portrait (left), name + pool + modifiers + result (right)
- Click "Ver detalle" to expand: shows individual dice, difficulty, pool breakdown
- Auto-dismisses after 15 seconds; click X to dismiss immediately
- Max 10 visible notifications, oldest removed when exceeded

### Roll Feed API

```js
AERollFeed.create(encounterId, options?)
AERollFeed.destroy()
```

**Options:**
- `onInitiativeRoll(roll)` — Optional callback invoked when an initiative roll arrives (`rollType === "initiative"`). The callback receives `{ sheetId, characterName, total }`. This allows the encounter controller to apply the result to the initiative bar without coupling roll-feed to encounter data.

**Usage in active-encounter.js:**
```js
AERollFeed.create(state.encounterId, {
  onInitiativeRoll: applyBroadcastInitiative,
});
```

### Initiative Roll → Encounter Integration

When `roll-feed.js` receives a broadcast with `rollType === "initiative"`, it:
1. Renders the notification (always).
2. Calls `onInitiativeRoll({ sheetId, characterName, total })` if the callback was provided.

`active-encounter.js` handles the callback in `applyBroadcastInitiative(roll)`:
1. Finds the matching PC instance by `characterSheetId === roll.sheetId`.
2. Falls back to name match if no `sheetId` (for narrator-side rolls or older clients).
3. If a match is found, sets `inst.initiative = total`, re-renders, and saves.
4. If no match, does nothing (notification still shows).

**Active turn rule:** new instances added to an encounter (via addPC or templates) never steal the active turn based on initiative. Only explicit actions (next turn button, reroll all initiatives) change the active turn holder. `ensureActiveInstance()` only intervenes when the current active is invalid (dead, hidden, or removed).

### Files

| File | Purpose |
|------|---------|
| `features/character-sheets/modules/dice-system.js` | `broadcastRollToParent()` — posts roll data to parent |
| `features/active-character-sheet/encounter-bridge.js` | Receives roll postMessage, enriches with `sheetId`, broadcasts via Supabase |
| `features/active-encounter/roll-feed.js` | Subscribes to broadcast, renders notifications, calls `onInitiativeRoll` for initiative rolls |
| `features/active-encounter/active-encounter.js` | Provides `applyBroadcastInitiative` callback to apply initiative to encounter instances |
| `features/active-encounter/active-encounter.css` | Roll feed styles (`.ae-roll-feed`, `.ae-roll-notif`) |

## Embed Mode (Persiana) Layout

When the VTT loads inside the persiana iframe (`embed=true`), special CSS rules apply:

- The encounter bar (`.acs-encounter-bar`) in the parent frame overlays the top of the iframe with `z-index: 60`.
- Inside the iframe, `html.embed-mode` is set by the router.
- The VTT header is hidden; the container uses `height: 100dvh` with `padding-top: 30px` to clear the bar.
- The VTT layout fills `height: 100%` with no border/radius.

**CRITICAL: The `padding-top: 30px` on `.active-encounter-container` in embed mode is pixel-calibrated to align with the encounter bar overlay. Do not change this value without visually testing in the persiana.**

## Extending the Bridge

### Adding a new iframe → parent message type
1. Add a handler in `encounter-bridge.js` `handleFrameMessage()` (check `data.type`)
2. Define the message shape in this document
3. Implement the sender in the relevant iframe module using `global.parent.postMessage()`

### Adding a new parent → iframe notification
1. Add the field to `buildFramePayload()` in `encounter-bridge.js`
2. Handle it in `encounter-blood-tracker.js` `handleMessage()` (or create a new iframe-side module)

### Adding a new encounter event
1. Call `emit("abn-encounter-YOUR-EVENT", snapshot())` at the right point in `applyEncounterData()`
2. Optionally listen in `encounter-bar.js` to update the UI

### Adding another discipline / power that needs encounter interaction
Follow the Celerity pattern:
1. In the iframe discipline module: bypass tracker if needed, do the blood spend, then `postMessage` to parent with a new message type
2. In `encounter-bridge.js`: handle the message type, call appropriate RPC
3. In the RPC: validate, modify encounter data, persist
