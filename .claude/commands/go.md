---
description: Implement the agreed plan with Sonnet (implementer), then audit the whole branch once with Fable (auditor). No automated tests — the user verifies by hand.
---
Run the DEVELOPMENT WORKFLOW from the project's `CLAUDE.md` for the plan we agreed on, starting at step 2: save the
plan to `docs/plans/<feature>.md`, hand it to `implementer` for the whole request, then run `auditor` once on the whole
branch diff against its base. Follow the workflow exactly, including the reporting and fix-round rules. Do not run or
fake tests and do not add a verifier step — the user tests the app by hand.
