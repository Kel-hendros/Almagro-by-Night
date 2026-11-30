# Banda de sonido v3 — Auditoría 1 y ronda de correcciones

Audit of `feature/banda-de-sonido` vs `main` at commit `abf361d` (auditor on Fable, read-only).
Verdict: **BLOCK** (no BLOCKER, 2 MAJOR). This file records the findings and the decisions for
fix round 1. Plan: `docs/plans/2026-11-29-banda-de-sonido.md`.

## Decisions for fix round 1 (approved by the user)

- **M1 → sandboxed iframe.** Strudel and all score code run inside an iframe with
  `sandbox="allow-scripts"` (no `allow-same-origin`) and `allow="autoplay"`. The page talks to it
  with `postMessage`. No score code is ever evaluated in the main page.
- **Upload validation:** when a score is loaded or edited, it is test-evaluated inside the sandbox;
  if it errors or does not end in a pattern, reject with
  "Archivo no válido. Debe ser código Strudel." (plus the error detail).
- **"Silencio"** removes only the music for everyone (`target_player_id is null`); personal music stays.
- Fix M2 and MINOR 1–8, 11, 12, 14. MINOR 13 becomes a documented limitation. MINOR 9, 10, 15–18,
  20, 21 are accepted as they are (17: fix the wording of the manual test in the plan).

### Sandbox feasibility test (done in the main session, local server, embedded Chromium)

An iframe built with `srcdoc`, `sandbox="allow-scripts"`, `allow="autoplay"`, loading
`https://unpkg.com/@strudel/web@1.3.0`:
- `initStrudel({ prebake: () => samples('github:tidalcycles/dirt-samples') })` works; origin is `"null"`.
- All five example scores produce audio signal (RMS measured on
  `getSuperdoughAudioController().output.destinationGain` through an AnalyserNode; `silence` gives 0).
  Samples (bd/sd/hh) load from the opaque origin.
- From inside: `localStorage`, `document.cookie`, `parent.localStorage`, `parent.supabase`,
  `parent.document`, `top.location.href` all throw `SecurityError`.
- NOT proven: the user-gesture requirement. That browser started the AudioContext without any
  click. Real Chrome and Safari must be tested by hand (see requirements below).

### Sandbox requirements

- One iframe, created lazily on first join (never to stop). Hidden via a CSS class.
  Prefer a static file (e.g. `features/soundtrack/sandbox.html` + its script) over `srcdoc`.
- The engine logic that touches Strudel (per-layer evaluation, tempo capture, offsets, one-shots,
  stack, fades, master volume) moves inside the sandbox. `engine.js` in the page becomes a thin
  client with the same API the controller already uses, backed by request/response messages.
- Message hygiene: the page only accepts messages whose `event.source` is the sandbox's
  `contentWindow`; the sandbox only accepts messages from `window.parent`. Treat everything coming
  back from the sandbox as untrusted data (it runs score code): validate shapes, never use it as
  HTML, never eval it.
- Audio unlock: the Join click must reach the sandbox. Send the "resume" message synchronously
  inside the click handler; if the context is still `suspended` afterwards, the sandbox reports it
  and the popover shows "Tocá de nuevo para activar el audio". If needed, show a tiny visible
  button inside the iframe as fallback (Safari).
- Wait for Strudel's own init/prebake to finish before reporting ready; if the first rebuild
  fails because Strudel is not ready, retry (auditor's "init race" note).
- Sandbox load failure (CDN blocked) and errors are reported to the page and shown as before.
- A score can still make network requests from the sandbox; it has nothing of the user's to send.
  Document this in "Limitaciones conocidas".

## MAJOR

### M1. Score code runs as unsandboxed JavaScript in every listener's session
`features/soundtrack/engine.js:259-261`. A score is arbitrary JS executed in the main page of
each listener, with access to `window.supabase` and the auth token. Any user can create a
chronicle, invite a victim and play a malicious score. **Fix: sandbox (above).**

### M2. A chronicle created or un-archived after login never gets a band until reload
`features/soundtrack/controller.js:541-559, 625-641`; `features/chronicles/service.js:146-173`;
`features/soundtrack/narrator-panel.js:180, 206`; `features/chronicle-detail/service.js:570`.
`state.bands` is only refreshed on `abn-chronicles-changed` (dispatched solely by
`joinChronicleByCode`) or on a realtime row for an unknown chronicle. **Fix:** dispatch the event
from `createChronicle` and from the status update, and expose `controller.refreshChronicles()`
that the panel calls on mount when `getBandView(chronicleId)` is null.

## MINOR

1. `_fresh` never consumed (`controller.js:154-163, 463-467`; `engine.js:320`): after a global
   pause/resume or a personal→general switch the layer restarts from its beginning and drifts from
   late joiners. Clear it once applied.
2. RPC result can resurrect a replaced layer (`controller.js:769-772`). Track recently deleted
   ids or rely on realtime only.
3. Panel freezes while a slider keeps focus (`narrator-panel.js:122-125, 159-164`). Block
   re-render only during an active drag, or re-render everything but the focused row.
4. Scores list stale for a second narrator (`narrator-panel.js:60-63, 82-92`). Refresh
   (throttled) when a layer's `score_id` is unknown.
5. Global pause does not cut one-shots in flight (`engine.js:363`, `controller.js:171`).
6. Broken one-shots are only marked while they last (`engine.js:486-492`).
7. Master gain can stay at 0 if a rebuild throws after the fade-out (`engine.js:382-406`).
   try/finally with `applyVolume`.
8. Stale band after losing access (`controller.js:492-499`): band-row DELETE ignored; a removed
   player keeps the band until reload.
9. Presence ref-count across re-login (`controller.js:260-270`). *Accepted.*
10. `seenOnce` grows without bound (`controller.js:49`). *Accepted.*
11. Null dereference when the repo modal closes mid-request (`scores-repo.js:58-65, 397-400`).
12. File limit 102 400 bytes vs code limit 100 000 characters: make them agree.
13. Presence channel is public and matched on payload `playerId`: a player can appear as another
    player and anyone with the chronicle id can read listener names/volumes. *Document as a
    known limitation in the plan.*
14. Re-running `sql/chronicle_messages.sql` or `sql/system_notifications.sql` drops the
    `soundtrack` notification type. Add `'soundtrack'` to those two files.
15. `soundtrack_layers_update` lets narrators update any column. *Accepted.*
16. `chronicle_scores.tags` has no size limit. *Accepted.*
17. Manual test 2: an RLS-denied `update` returns 0 rows, no error. Fix the wording in the plan.
18. `rgba(0,0,0,0.4)` box-shadows in `css/soundtrack.css:79, 450`. *Accepted (project-wide habit).*
19. "Silencio" deletes personal music too (`service.js:111-120`). **Limit to general music.**
20. Sidebar item sits above "Cerrar sesión" while the notice says "abajo de todo". *Accepted.*
21. Commit trailers: `ae86789`, `d120055` say Opus 5.5; merge `48521be` has none. *Accepted.*

## Not verifiable from code (manual test)

Strudel 1.3.0 internals used by the engine; audio behaviour (fade, one-shot clipping, per-layer
tempo); Supabase Realtime under RLS, DELETE payloads, `SUBSCRIBED` on reconnect; `loop` as a
column name inside plpgsql bodies.
