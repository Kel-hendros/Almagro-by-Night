# Banda de sonido v3 — Auditoría 2 y ronda de correcciones 2

Re-audit of `feature/banda-de-sonido` vs `main` at commit `3195b6c` (auditor, read-only).
Verdict: **BLOCK** (1 new MAJOR). All findings of audit 1 are fixed, documented or
unchanged-as-accepted. Plan: `docs/plans/2026-11-29-banda-de-sonido.md`.
Audit 1: `docs/plans/2026-11-29-banda-de-sonido-auditoria-1.md`.

## Decisions for fix round 2 (approved by the user)

- Fix N1–N6 below.
- Rebuild the narrator UI as **design D** (floating footer bar + per-player audio in the
  existing roster). Spec at the end of this file.
- Unchanged decisions: upload validation stays blocking when Strudel cannot load.

## New findings

### N1. MAJOR — `sandbox.html` runs arbitrary code on the app's origin when not embedded by the app
`features/soundtrack/sandbox.js:603-622` (listener), `:273` (`Function(...)`). Isolation comes
only from the `sandbox` attribute `engine.js` puts on its iframe. The file is a public static
page; any site can embed it without `sandbox` and post `{abn:"soundtrack", op:"validate", code}`;
the code then runs with the app's real origin (and can open and script the app in a popup).
**Fix:** `sandbox.js` must refuse to work unless isolated — first lines of the IIFE:
`if (global.origin !== "null" || global.parent === global) return;` (use `self.origin`, not
`location.origin`), before registering the listener and before posting `hello`. Add a manual
test: opening `sandbox.html` directly, or framing it without `sandbox`, does nothing.

### N2. MINOR — the sandbox is never reset, so a hostile score outlives its band
`engine.js:152-162`; `controller.js` `selectBand`, `pause`, `teardown`. A score can leave
listeners/timers/AudioContexts behind, read later scores of another chronicle, keep sounding
after leaving, and forge `validate` answers (ids `m1`, `m2`, …) and status events.
**Fix:** `destroyFrame()` on disconnect and when the selected band changes chronicle; random
per-request ids instead of a counter.

### N3. MINOR — a score that never finishes blocks the audio queue until reload
`sandbox.js:245-285, 460-464`. `evalScore` awaits with no timeout. **Fix:** race the evaluation
against ~5 s and treat a timeout as a score error (restoring the `setcps` overrides). Also fix
the plan's "Limitaciones conocidas": a `while(true)` can freeze the whole tab in browsers that
do not put sandboxed iframes in another process (Safari, Firefox), not only the audio engine.

### N4. MINOR — logout during `connect()` leaks one interval
`controller.js:943-947`. **Fix:** after each await in `connect()`, bail out if the player
changed or the connection was torn down.

### N5. MINOR — an unknown score can stay "(partitura borrada)"
`narrator-panel.js:366-375, 85-88`. Ids are marked as asked even when the refresh is dropped by
the 2 s throttle. **Fix:** mark only when the fetch starts, or schedule a trailing fetch.

### N6. MINOR — untrusted keys on plain objects
`engine.js:113-118, 146`. `pending[msg.id]` with a forged id like `"constructor"`;
`onceErrors` grows without limit. **Fix:** `Object.create(null)` / own-property checks; cap
`onceErrors`.

## Needs the user's manual test (unchanged)

Real audio; Join click unlocking audio in Chrome and Safari; fallback button stacking; Strudel
from an opaque origin on GitHub Pages; Realtime DELETE payloads, RLS and the SQL.

## Design D — narrator UI

Visual reference (static mockups; their inline styles and hex colours are mock-only — implement
with CSS classes and theme variables, amber = `--color-warning`):
- closed: `/private/tmp/claude-501/-Users-gabrielhenriquez-Library-Mobile-Documents-com-apple-CloudDocs-Development-Projects-Almagro-by-Night/569df764-0f69-49d0-900e-1b50a36232f4/scratchpad/design/project/BarClosed.dc.html`
- open: `/private/tmp/claude-501/-Users-gabrielhenriquez-Library-Mobile-Documents-com-apple-CloudDocs-Development-Projects-Almagro-by-Night/569df764-0f69-49d0-900e-1b50a36232f4/scratchpad/design/project/BarOpen.dc.html`

### Floating bar (replaces the panel in the left column of Sesión Activa)

- Only on Sesión Activa, for narrators. Fixed at the bottom, centred, detached from the edges
  (rounded, shadow), above the page content — the same idea as the encounter bar at the top.
  Remove `#as-soundtrack-panel` from the left column.
- **No band live:** compact bar with "Lanzar banda de sonido" and "Partituras".
- **Closed (band live):** global pause/play; name of the music for everyone (or "Sin música");
  one chip per loop sounding for everyone (effects: square corners; yeites: rounded, amber);
  "n de m escuchando"; "Escuchar yo" toggle (same as Join in the sidebar, mirrored state);
  chevron to open.
- **Open:** the bar grows upward into a panel and the page behind is dimmed. Closes with the
  chevron, a click on the dimmed area, or Escape. Content, top to bottom:
  1. Three columns: **Playlist** (rows; the one sounding for everyone highlighted; a row
     sounding only for a player shows "solo {jugador}" in amber), **Efectos** (pads, square
     corners, each with its loop button) and **Yeites** (pads, rounded, each with its loop
     button). A pad looping for everyone looks "on".
  2. **Mezcla** strip: one volume slider per thing sounding for everyone, with stop.
  3. The bar itself, which when open also shows "Silencio", "Partituras" and "Terminar banda".
- Click / right-click / "⋯" behaviours are unchanged (click = for everyone; right-click or "⋯" =
  send to a player; effects and yeites: once or loop).
- Errors per layer and per one-shot keep showing on the row/pad that failed.

### Per-player audio lives in the existing roster ("Personajes")

- No separate players list. Each roster card gets an **audio line** under its current content:
  a dot (green = listening, red = not joined) and what that player hears:
  the music for everyone ("{nombre}"), or, in amber, "Música distinta: {nombre}" plus personal
  loops ("+ {yeite} en loop"); "Sin audio: no se unió" when not joined.
- When a player hears something different, the card gets an amber border and a
  "Volver a la de todos" button.
- Clicking the audio line expands that player's personal layers, each with volume and stop
  (this is where personal volumes live).
- No "send sound" button on the cards: sending to a player still starts from the "⋯" /
  right-click of a music row or pad.
- The roster is rendered by `features/active-session/view.js` `renderRoster` (it replaces
  `innerHTML`): the audio line must survive roster re-renders and update live (decorate after
  each render and on soundtrack state changes; cards need the player id). Participants with
  role player that have no card in the roster get a minimal card with just name + audio line.
- Players only appear here; nothing about the roster changes for players (Sesión Activa is
  narrator-only).

### Out of scope for this round

The player's sidebar control stays as it is.
