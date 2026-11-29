# Almagro by Night — Project Context

## CRITICAL: Map Coordinate System — NO GRID IN LOGIC

The map uses **continuous coordinates** where **1 unit = 1.5 meters**. The visual grid is ONLY a rendering aid for the narrator — it must **NEVER** be used in game logic.

**Rules:**
- **NEVER** snap coordinates to integers or grid intersections in game logic
- **NEVER** use cell keys like `"x,y"` for spatial lookups in new code
- **NEVER** use `Math.round`/`Math.floor` to quantize positions
- Walls, doors, rooms can have any coordinates (e.g., a wall from 2.3 to 7.5 is valid)
- Snap ONLY to existing **wall endpoints** (for connecting walls together)
- All game measurements are in **meters** → convert via `METERS_PER_UNIT = 1.5`
- Minimum door/window width: 1.5 meters (1 unit)
- The `drawGrid()` function in rendering is the ONLY acceptable grid usage

## Overview

Vampire: The Masquerade tabletop RPG campaign management tool. Vanilla JS SPA with Supabase backend. No build step, no framework — pure HTML/CSS/JS with CDN dependencies.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla JavaScript, HTML5, CSS3 |
| Routing | Hash-based SPA (`router.js`) |
| Backend | Supabase (PostgreSQL + Auth + RLS) |
| Maps | MapLibre GL 2.4.0 |
| Icons | Lucide Icons |
| Build | None (static files, GitHub Pages) |

## Supabase Connection

- **Project URL**: `https://queitmvjucbjoeodsgqk.supabase.co`
- **Client config**: `/js/supabase.js`
- **Auth**: Supabase Auth with email/password forms in `auth.js` (no credentials stored in code — users enter their own at runtime)

## Project Structure

```
index.html              ← SPA shell with sidebar nav
js/
  supabase.js           ← Supabase client init (5 lines)
  auth.js               ← Login/signup (224 lines)
  router.js             ← Hash-based routing (269 lines)
  app.js                ← App init, SingleGameStore (479 lines)
  chronicles.js         ← Chronicle CRUD + invite system (297 lines)
  game.js               ← Territorial influence game (1304 lines)
  detail.zone.js        ← Zone detail panel (861 lines)
  combat-tracker.js     ← Encounter list & management (703 lines)
  active-encounter.js   ← Live combat UI (2292 lines)
  tactical-map.js       ← MapLibre map rendering (646 lines)
  actions-ui.js         ← Action selection modal (446 lines)
  ghoul.js              ← Ghoul management (356 lines)
  temporal-codex.js     ← Temporal records (177 lines)
  shared-picker.js      ← Reusable picker component (91 lines)
  features/active-character-sheet/ ← Embedded character sheet host feature
    encounter-bridge.js   ← Realtime encounter sync (parent frame)
    encounter-bar.js      ← Encounter status bar UI (parent frame)
  features/active-encounter/      ← Live encounter (narrator + player)
    active-encounter-turns.js ← Turn/round/initiative logic
  template-definitions.js    ← Template utils (43 lines)
features/character-sheets/   ← Character sheet app (runs in iframe)
  modules/
    encounter-blood-tracker.js ← Blood-per-turn enforcement (iframe)
    health-blood.js       ← Blood system with consume hooks
    disciplines.js        ← Disciplines + Celerity activation
fragments/              ← 14 HTML view templates loaded by router
css/                    ← 10 CSS files (styles.css has global vars)
knowledge_base/         ← VtM disciplines & rules docs
encounter_bridge.sql    ← SQL migration: unique index + RPCs
docs/
  PROJECT_RULES.md      ← Code style guidelines
  ENCOUNTERS_RULES.md   ← Encounter domain rules + bridge
  encounter-bridge.md   ← Bridge technical architecture
  plans/                ← Development plans with dates
```

## Database Schema (Supabase)

### Core Tables

**players**
- `id` uuid PK
- `user_id` uuid (references auth.users)
- `is_admin` boolean

**chronicles** (groups campaigns together)
- `id` uuid PK
- `name` text
- `description` text
- `status` text ('active' | 'archived')
- `invite_code` text unique (8 chars, generated)
- `creator_id` uuid → players(id)
- `created_at` timestamptz

**chronicle_participants**
- `chronicle_id` uuid → chronicles(id)
- `player_id` uuid → players(id)
- `role` text ('narrator' | 'player')
- PK: (chronicle_id, player_id)

**character_sheets**
- `id` uuid PK
- `user_id` uuid (owner)
- `chronicle_id` uuid → chronicles(id) (nullable)
- `data` jsonb (full character sheet data)
- Has rituals data in `data.rituals` array

**games** (territorial influence games)
- `id` uuid PK
- `name` text
- `creator_id` uuid → players(id)
- `chronicle_id` uuid → chronicles(id) (nullable)

**game_participants**
- `game_id` uuid → games(id)
- `player_id` uuid → players(id)

**encounters**
- `id` uuid PK
- `name` text
- `status` text ('wip' | 'ready' | 'in_game' | 'archived')
- `chronicle_id` uuid → chronicles(id) (nullable)
- `data` jsonb (tokens, instances, map config, grid)

**zones** — fixed zone data for territorial game
**zone_influence** — faction influence per zone
**actions_log** — action history for influence game

### Key RPCs

- `generate_invite_code()` → text (8-char alphanumeric)
- `join_chronicle_by_code(p_code text)` → jsonb (joins player to chronicle)
- `is_current_user_admin()` → boolean
- `move_encounter_token(encounter_id, token_id, x, y)` → boolean (player token movement with ownership check)

### RLS Policies

- **Chronicles**: participants can SELECT; any authenticated can INSERT; only creator can UPDATE/DELETE
- **Chronicle participants**: participants see each other; insert via RPC; narrator can DELETE
- **Encounters**: admin sees all, non-admin sees only `in_game`; admin-only INSERT/UPDATE/DELETE
- All tables have RLS enabled

## SQL Migration Files (Not yet applied — run manually in Supabase SQL Editor)

1. **`chronicles.sql`** — Chronicles system: tables, FKs, RLS, RPCs, data migration from existing game
2. **`encounters_multiplayer.sql`** — Status normalization, RLS, `move_encounter_token` RPC
3. **`delete_avatar_trigger.sql`** — Avatar cleanup trigger

**IMPORTANT**: These SQL migrations may or may not have been applied yet. Check the database state before re-running them. The chronicles migration includes a data migration block that creates a chronicle from the first existing game.

## Application Architecture

### Routing
Hash-based: `#welcome`, `#chronicles`, `#chronicle`, `#games`, `#game`, `#character-sheets`, `#active-character-sheet`, `#combat-tracker`, `#active-encounter`, `#tools`

### State Management
- `SingleGameStore` in `app.js` — loads/caches current game data
- `localStorage.currentChronicleId` — persists selected chronicle across sessions
- No global state library — each module manages its own state

### Data Flow
```
Auth (Supabase) → Chronicle selection → Game/Character/Encounter → Active gameplay → Save to Supabase
```

### Encounter Data Model (in `encounters.data` jsonb)
```json
{
  "instances": [{ "id": "...", "name": "...", "isPC": true/false, "characterSheetId": "...", "faction": "...", "stats": {...} }],
  "tokens": [{ "id": "...", "instanceId": "...", "x": 0, "y": 0 }],
  "grid": { "cols": 20, "rows": 20, "cellSize": 40 },
  "mapConfig": { "url": "...", "bounds": [...] }
}
```

### Encounter States
- `wip` — being designed by narrator
- `ready` — narrator finished setup, not yet live
- `in_game` — live, players can see and move tokens
- `archived` — game over

### Influence System
- Zones have influence breakdown: `{ neutral, factionA, factionB }`
- Fill neutral first, discount rival last, cap at goal
- Documented in `influencia_documentacion.md`

## Code Style Rules

1. **No inline styles** — all styling via CSS classes
2. **CSS variables** — use `--color-red-accent`, etc. from `styles.css`
3. **Modular components** — reusable patterns like `shared-picker.js`
4. **Check before edit** — verify if functionality already exists globally
5. **Clean cleanup** — when removing code, remove all references too

## Current Development Status (Feb 2026)

### Recently Completed
- Chronicles system (central hub grouping characters, encounters, games)
- Dock pager (pagination for panels with multiple tabs)
- Ritual CRUD in character sheets
- Attacks system with dice roller
- Specialty support in attacks
- Encounter state management controls (wip → ready → in_game → archived)

### Pending / In Progress
- **Chronicles SQL migration needs to be applied** to Supabase (run `chronicles.sql`)
- **Encounters multiplayer SQL** needs to be applied (`encounters_multiplayer.sql`)
- Connect chronicles JS to real Supabase data (currently the UI is built but may need testing with real data)
- Multiplayer encounter features (players moving their own tokens)

## Key Patterns

### Loading HTML Fragments
```javascript
// Router loads fragment HTML into #main-content
async function loadFragment(name) {
  const res = await fetch(`fragments/${name}.html`);
  document.getElementById('main-content').innerHTML = await res.text();
}
```

### Supabase Queries
```javascript
// Standard pattern used throughout
const { data, error } = await window.supabase
  .from('table_name')
  .select('*')
  .eq('column', value);
```

### Component Init Pattern
```javascript
// Each JS module exports an init function called after fragment loads
window.initChronicles = async function() { /* ... */ };
```

## DEVELOPMENT WORKFLOW

Single source of truth for the model-switching workflow; `/go` only runs it. There is **no automated test suite** here
(vanilla JS, no build step) — the user tests by hand, so there is no verifier step and no test gate. The gate is the
auditor.

Roles:

- **Main session (Opus — you with the user):** discusses the change, writes the plan, coordinates. Does not write
  product code (exception: docs and one-line trivial edits, which still go to the `auditor`).
- **`implementer` (Sonnet subagent):** implements the approved plan and commits on the feature branch. Does the whole
  request before handing back. Does **not** write automated tests.
- **`auditor` (Fable subagent):** audits the whole branch diff against its base once, after the request is implemented
  (and again after each fix round). Read-only. This is the quality gate.

Steps:

1. We discuss the change and agree on a plan. No code in this phase.
2. When the user approves, save the plan to `docs/plans/<feature>.md` and give its absolute path (no `~`) to
   `implementer` and `auditor`, with the feature branch and its base.
3. The `implementer` completes the whole request (every task, each committed on the feature branch).
4. When the whole request is done, call `auditor` once on the whole branch diff against its base, with the plan path.
5. Show the user the implementer's summary (including what to test by hand) and the full audit report. Never summarize
   or omit BLOCKER or MAJOR findings.
6. If the verdict is BLOCK, propose how to proceed. With the user's approval, send the fixes to `implementer`, then run
   `auditor` again, passing it its previous report so it confirms each finding as fixed or not. If the user said
   "autónomo", run up to 3 fix-and-re-audit rounds without asking, then show every report.

Rules:

- Never push or merge without `VERDICT: APPROVE` from the auditor on the final state, and never without the user's
  explicit OK. The user does the manual testing; the auditor's approval is the code gate, not a substitute for it.
- The `implementer` may commit on the feature branch without asking for message approval; the audit is the gate.
  Commits made in the main session are shown to the user before committing.
- Branch from `main` unless told otherwise: `feature/<desc>`, `fix/<desc>`, `refactor/<desc>`, `chore/<desc>`.
- Commits end with `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` and use `git add -A`. Never push unless
  explicitly told.
