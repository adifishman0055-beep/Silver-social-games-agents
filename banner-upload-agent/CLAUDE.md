# CLAUDE.md — Silver Social Games Banner Upload Agent

Instructions for any Claude session working in this project.

## What this project is

A local Electron + Next.js dashboard automating the banner upload workflow:
local Mac folder -> monday.com (board `5027542832`) -> SharePoint. Full
design is in `docs/ARCHITECTURE.md`. Current implementation phase is
**0 + 1: scaffolding + DRY RUN only** — read `README.md` "Current phase"
before assuming any integration is live.

## Non-negotiable safety rules

These apply at every phase, not just Phase 1:

- **Never** delete, move, overwrite, or rename an original/source file.
  The only filesystem write primitives that exist are `createDir` and a
  no-clobber copy (`copyFileNoClobber` / `copyDirNoClobber` in
  `backend/services/fs.service.ts`). Do not add `unlink`, `rename` (on
  originals), `rm`, or `move` anywhere in this codebase.
- **Never** scan more than the project root and the one user-selected
  folder for the active run. No recursive whole-Mac scans. Every fs call
  must pass through `backend/safety/paths.ts#assertPathAllowed`.
- **Never** write outside the project root (or, on Mac, outside
  `/Silver social work/Work agent upload/`) except into the user-selected
  input folder (read-only) or `working_copies/<runId>/` (write-only,
  no-clobber).
- **Renderer (`app/`) must never touch fs or network directly.** Every
  privileged action goes through `backend/preload.ts` ->
  `backend/ipc/handlers.ts` -> a service. Don't add `nodeIntegration: true`
  or a generic `ipcRenderer.invoke(channel, ...)` passthrough — each
  exposed method must map to exactly one whitelisted channel.
- **DRY_RUN is the default and, in this build, the only working mode.**
  `backend/safety/mode.ts#LIVE_ENABLED` is `false`. Do not flip it without
  the user explicitly asking for Phase 2/3 work, and even then it's one of
  several required gates (see approval hash-matching in
  `backend/safety/approval.ts`).
- **Approval gate:** any future live-upload code path must require the
  exact phrase `I approve this upload` AND a plan hash that matches the
  plan currently shown to the user (`hashPlan`/`checkApprovalMatchesPlan`).
  If the plan changes after approval, the approval is void.
- **Cloud write whitelist (future phases):** monday calls may only ever
  target the item created by the current run (never another item, never
  board/column/structure/permissions). SharePoint calls may only create
  new files/folders with `conflictBehavior=fail` — never update, delete,
  or replace existing SharePoint content.
- **No destructive error recovery.** On any failure, stop forward progress
  and surface the error. There is nothing to "roll back" because nothing
  destructive was ever done.

## Project layout

- `app/` — Next.js renderer (UI only, no fs/net access)
- `backend/` — Electron main process: IPC handlers, orchestrator, services,
  safety guards, SQLite db
- `shared/` — zod schemas/types used by both sides
- `working_copies/` — run-scoped duplicated/renamed files only
- `logs/` — JSONL audit log + SQLite db
- `docs/ARCHITECTURE.md` — full design, phased plan, open decisions

## Before adding monday/SharePoint live calls (Phase 2/3)

Don't implement live writes without first re-reading `docs/ARCHITECTURE.md`
§15 (open technical requirements) — several monday column ids and the
Graph permission model are still unconfirmed against board `5027542832`
and the real SharePoint site. If asked to "go live," confirm those details
with the user rather than guessing column ids or permission scopes.

## Testing expectations

Any change to `backend/services/fs.service.ts`, `backend/safety/`, or
`backend/services/naming.service.ts` should keep `npm test` green —
those tests are the regression guard for the no-overwrite and
path-allowlist guarantees above.
