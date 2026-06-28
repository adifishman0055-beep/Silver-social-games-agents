# Silver Social Games — Banner Upload Agent

A local Electron + Next.js dashboard that automates the banner upload
workflow between a local Mac folder, monday.com, and SharePoint.

**Current phase: 0 + 1 — scaffolding and DRY RUN only.**

- No connection to monday.com.
- No connection to Microsoft Graph / SharePoint.
- No real uploads, no real cloud writes.
- `monday.service.ts` and `graph.service.ts` only contain `simulate*`
  functions — there is no live-call code path in this build at all.
- LIVE mode is hard-disabled in code (`backend/safety/mode.ts`,
  `LIVE_ENABLED = false`) regardless of any config value.

See `docs/ARCHITECTURE.md` for the full design and the phased plan, and
`CLAUDE.md` for the safety rules this codebase must keep obeying.

## Project root

This folder is meant to live at:

```
/Silver social work/Work agent upload/
```

on your Mac. It was developed at `banner-upload-agent/` in this repo
because the remote dev container has no access to that absolute path —
move/rename the folder once you copy it to your Mac.

## Setup

```bash
cd "banner-upload-agent"
npm install
cp .env.example .env   # values are unused in Phase 0/1, but the shape is locked in
```

## Running it

Two processes, two terminals:

```bash
# Terminal 1 — Next.js dev server (the renderer UI)
npm run dev:next

# Terminal 2 — Electron shell (loads http://localhost:3000 in dev)
npm run dev:electron
```

`dev:electron` compiles the Electron main/preload TypeScript
(`npm run build:backend`) before launching, so re-run it after editing
anything under `backend/`.

## Testing

```bash
npm run typecheck
npm test
```

Tests cover the naming engine (deterministic numbering, PSD/source
naming), the filesystem safety guard (no-clobber copy, path allowlist),
and the approval phrase/plan-hash logic — the parts of the system where a
bug could mean an unsafe write.

## App flow (Phase 1)

1. Select folder (native macOS dialog — only this folder is ever scanned)
2. Enter campaign/product name
3. Create monday item — **simulated**
4. Read generated base name — **simulated**
5. Scan folder (top level only: images / PSD / source folders)
6. Preview: original name -> new name -> destination (monday or SharePoint)
7. Approval — must type exactly `I approve this upload`
8. Run dry run — duplicates + renames files into `working_copies/<runId>/`
   only; originals are never touched; uploads are simulated
9. Final report — simulated monday link, simulated SharePoint link, per-file
   status, error log if any

## What's still dry-run only

Everything. There is no Phase 2/3 code in this build:

- monday: no GraphQL client, no API token is ever read, no item/board is
  ever touched.
- SharePoint: no MSAL client, no Graph calls, no file ever leaves this Mac.
- The only real filesystem writes are: creating `working_copies/<runId>/`
  and copying (never moving) files into it with no-clobber semantics.

## What needs approval before Phase 2 (monday live)

See `docs/ARCHITECTURE.md` §15 for the full list. The short version:

1. The exact monday column ids on board `5027542832` for the generated
   base name, the SharePoint-link column, and the status labels.
2. Confirmation that polling `MONDAY_ASSET_NAME_COLUMN` (vs. some other
   read pattern) is the right way to get the generated name back.
3. Sign-off on least-privilege Graph permissions (`Sites.Selected` scoped
   to the Marketing site) and who grants admin consent.
4. Confirmation of the image-numbering order (currently: case-insensitive
   alphabetical by original filename) and the approval-phrase matching
   rule (currently: case-sensitive, exact).
