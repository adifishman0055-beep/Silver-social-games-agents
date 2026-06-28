# Silver Social Games — Banner Upload Agent
## System Architecture & Implementation Blueprint

> Originating design document from the planning phase (Opus), adapted to
> match what was actually implemented in Phase 0/1. Decisions locked
> during planning: **Electron desktop app**, **base name generated on
> monday board `5027542832` and read back into the app**, **app-only
> Microsoft Graph client credentials**.

### 1. Architecture overview

A single **Electron desktop app**. One process tree, no public server.

```
Renderer (Next.js/React, app/)        Main process (Node/TS, backend/)
 - 8-screen wizard                     - IPC handlers (backend/ipc)
 - shows previews, progress, report <-> - Orchestrator (backend/orchestrator)
 - never touches fs/network directly   - Services: fs, monday, graph,
                                          naming, verify, audit, config
                                        - SQLite (better-sqlite3)
```

The renderer has zero direct filesystem/network access — `contextBridge`
in `backend/preload.ts` exposes only a fixed set of methods, each mapped
to exactly one IPC channel handled in `backend/ipc/handlers.ts`. This is
the primary safety boundary.

### 2. Tech stack (as implemented)

| Layer | Choice |
|---|---|
| Shell | Electron |
| UI | Next.js (static export) + React + TypeScript, Tailwind dark theme |
| Backend | Node.js + TypeScript (Electron main process) |
| monday | GraphQL v2 — **not yet implemented**, only `simulate*` functions exist |
| SharePoint | Microsoft Graph, app-only (MSAL `ConfidentialClientApplication`) — **not yet implemented**, only `simulate*` functions exist |
| DB / logs | SQLite (`better-sqlite3`) + JSONL mirror |
| Secrets | `.env`, loaded only in the main process |
| Validation | `zod` on every IPC payload |
| Tests | `vitest` |

### 3. Project structure

```
banner-upload-agent/            (-> /Silver social work/Work agent upload/ on Mac)
├── app/                        # Next.js renderer
│   ├── screens/                # 8 wizard screens
│   ├── components/             # Header (logo), PreviewTable, ProgressLog, ModeBadge
│   ├── state/wizardStore.ts    # zustand wizard state
│   ├── ipc/client.ts           # typed wrapper over window.electronAPI
│   └── lib/planHash.ts         # client-side mirror of approval plan hash
├── backend/
│   ├── main.ts / preload.ts
│   ├── ipc/handlers.ts
│   ├── orchestrator/runOrchestrator.ts
│   ├── services/{fs,naming,monday,graph,verify,audit,config}.service.ts
│   ├── safety/{paths,mode,approval}.ts
│   └── db/{schema.sql,index.ts}
├── shared/types.ts             # zod schemas shared by app & backend
├── working_copies/<runId>/     # duplicated + renamed files ONLY
├── logs/                       # JSONL audit log + SQLite db
├── assets/company_logo/        # logo.svg (placeholder — replace with real asset)
├── docs/ARCHITECTURE.md        # this file
├── tests/                      # vitest
├── .env.example
├── CLAUDE.md
└── README.md
```

### 4. Workflow state machine

```
SELECT_FOLDER -> SCAN_INPUT -> ENTER_CAMPAIGN -> CREATE_MONDAY_ITEM
  -> READ_GENERATED_NAME -> DUPLICATE_FILES -> RENAME_COPIES
  -> BUILD_PLAN (preview) -> AWAIT_APPROVAL
  -> EXECUTING (DRY_RUN: simulate everything) -> VERIFIED/DONE or FAILED
```

Implemented in `backend/orchestrator/runOrchestrator.ts`. In this build
every run's `mode` is forced to `DRY_RUN`; `execute()` calls
`assertDryRunOnly()` which throws if mode is ever `LIVE` (it can't be,
since nothing sets it, but the guard exists for when Phase 2/3 add a real
mode switch).

### 5. Safety architecture

1. **Capability isolation** — preload only exposes: `pickFolder`,
   `createRun`, `createMondayItem`, `readBaseName`, `scanFolder`,
   `buildPlan`, `approve`, `execute`, `getReport`, `getRunState`.
2. **Path allowlist guard** (`backend/safety/paths.ts`) — every fs call
   resolves the real path and checks it's inside an allowed root (the
   selected folder, read-only; `working_copies/<runId>/`, write-only).
   Also hard-denies common macOS system roots as a second check.
3. **No-clobber writes only** — `copyFileNoClobber`/`copyDirNoClobber` in
   `backend/services/fs.service.ts` use `fs.constants.COPYFILE_EXCL` and
   throw `FileAlreadyExistsError` if the destination exists. There is no
   delete/move/rename-original primitive anywhere in the codebase.
4. **Cloud write whitelist** — not yet relevant (no live calls exist), but
   the design constraint for Phase 2/3: monday calls scoped to the run's
   own created item id; Graph calls scoped to creating new files/folders
   under Banners with `conflictBehavior=fail`.
5. **Dry-run guard** (`backend/safety/mode.ts`) — `LIVE_ENABLED = false`;
   `assertDryRunOnly()` throws `LiveModeDisabledError` if ever called with
   `mode === 'LIVE'`.
6. **Approval gate** (`backend/safety/approval.ts`) — `checkApprovalPhrase`
   requires the exact string `I approve this upload`;
   `checkApprovalMatchesPlan` hashes the plan (sha256 of sorted-key JSON)
   and voids approval if the plan changed since.
7. **Audit log** (`backend/services/audit.service.ts`) — every action is
   appended to `logs/<runId>.jsonl` and the SQLite `actions` table.

### 6. Naming engine (`backend/services/naming.service.ts`)

- Images: sorted alphabetically (case-insensitive) by original filename,
  numbered `BASE_NAME_01.ext`, `BASE_NAME_02.ext`, … Destination: `monday`.
- PSD: single PSD -> `BASE_NAME.psd`. Multiple PSDs (edge case) ->
  `BASE_NAME_01.psd`, `BASE_NAME_02.psd`, … so they never collide.
  Destination: `sharepoint`.
- Source folder: single -> `BASE_NAME_SOURCE`. Multiple (edge case) ->
  `BASE_NAME_SOURCE_01`, … Destination: `sharepoint`.

### 7. monday & SharePoint — current status: fully simulated

`backend/services/monday.service.ts` and `backend/services/graph.service.ts`
contain only `simulate*` functions:

- `simulateCreateMondayItem` — deterministic fake item id/url derived from
  the run id (sha1-based), no network call.
- `simulateGeneratedBaseName` — deterministic fake base name derived from
  campaign name + run id. **Phase 2 replaces this** with actually polling
  `MONDAY_ASSET_NAME_COLUMN` on board `5027542832` until the board's
  automation populates it.
- `simulateUploadImageToMonday` / `simulateCreateBannersSubfolder` /
  `simulateUploadToSharePoint` — fake URLs, no network calls.

`.env.example` lists the eventual real variables
(`MONDAY_API_TOKEN`, `MONDAY_BOARD_ID=5027542832`, `MONDAY_GROUP_ID`,
column ids, `MICROSOFT_TENANT_ID`/`CLIENT_ID`/`CLIENT_SECRET`,
`SHAREPOINT_SITE_ID`/`DRIVE_ID`/`BANNERS_FOLDER_ID`) but none of them are
read in Phase 0/1 — `config.service.ts` loads `.env` only to lock in the
shape and forces `appMode: 'DRY_RUN'` unconditionally.

### 8. Dashboard — 8 screens (`app/screens/`)

1. `SelectFolder.tsx` — native folder dialog via `pickFolder` IPC.
2. `CampaignName.tsx` — campaign name input, creates the run.
3. `CreateMondayItem.tsx` — simulated item creation.
4. `ReadBaseName.tsx` — simulated base-name read-back.
5. `Scan.tsx` — scans the selected folder (top level only).
6. `Preview.tsx` — builds and shows the naming/destination plan.
7. `Approval.tsx` — full plan + exact-phrase approval input.
8. `Progress.tsx` + `Report.tsx` — dry-run execution log and final report
   (simulated monday link, simulated SharePoint link, per-file status,
   errors).

### 9. Data model (SQLite, `backend/db/schema.sql`)

`runs`, `files`, `approvals`, `actions` — matches the original design.
All inserts are additive; `runs` rows are updated in place (by id) as a
run progresses through states, never deleted.

### 10. Open technical requirements (unconfirmed against the real board/site)

Carried over from planning — **do not guess these when implementing
Phase 2/3**, confirm with the user:

1. Exact `MONDAY_ASSET_NAME_COLUMN` id/type on board `5027542832` and the
   automation that populates it (determines realistic poll delay).
2. Exact monday status label text/index for "Uploaded"/"Done".
3. The monday column that should hold the SharePoint link
   (`MONDAY_SHAREPOINT_LINK_COLUMN` — added to `.env.example`, not in the
   original column list).
4. Confirm `Sites.Selected` Graph permission is workable for the Marketing
   site and who can grant admin consent.
5. SharePoint sub-foldering convention under Banners (one folder per
   `BASE_NAME` — confirm naming, whether a date/campaign prefix is wanted).
6. File-type routing edge cases (gif/webp -> monday only, same as
   png/jpg — confirmed current assumption).
7. Whether approval-phrase matching should be case-sensitive (current:
   yes, exact match after trim).

### 11. Phased plan

- **Phase 0 — Skeleton** ✅ done (this implementation).
- **Phase 1 — DRY RUN end-to-end** ✅ done (this implementation): full
  8-screen flow, safety guards, simulated monday/Graph, audit log, tests.
- **Phase 2 — monday LIVE**: real `create_item`, real column read-back
  polling, real image upload, real link/status writes — gated behind
  `LIVE_ENABLED` and the approval/plan-hash check.
- **Phase 3 — SharePoint LIVE**: real MSAL app-only auth, real chunked
  upload, real sharing links.
- **Phase 4 — Hardening**: resume/retry, `.app` packaging, e2e dry-run
  test, runbook.
