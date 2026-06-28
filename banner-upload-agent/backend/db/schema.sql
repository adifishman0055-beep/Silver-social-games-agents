-- Silver Social Games Banner Upload Agent — SQLite schema
-- Additive-only: rows are inserted/updated for the run they belong to.
-- Nothing in this app deletes rows from these tables at runtime.

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('DRY_RUN', 'LIVE')),
  folder_path TEXT NOT NULL,
  campaign_name TEXT NOT NULL,
  base_name TEXT,
  monday_item_id TEXT,
  monday_item_url TEXT,
  sharepoint_folder_url TEXT,
  state TEXT NOT NULL,
  plan_hash TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(id),
  kind TEXT NOT NULL CHECK (kind IN ('image', 'psd', 'source')),
  original_path TEXT NOT NULL,
  copy_path TEXT,
  new_name TEXT NOT NULL,
  destination TEXT NOT NULL CHECK (destination IN ('monday', 'sharepoint')),
  upload_status TEXT NOT NULL DEFAULT 'pending',
  remote_url TEXT,
  bytes INTEGER NOT NULL DEFAULT 0,
  checksum TEXT
);

CREATE TABLE IF NOT EXISTS approvals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(id),
  phrase TEXT NOT NULL,
  plan_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  type TEXT NOT NULL,
  simulated INTEGER NOT NULL DEFAULT 1,
  request_summary TEXT,
  result_summary TEXT,
  error TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_files_run_id ON files(run_id);
CREATE INDEX IF NOT EXISTS idx_approvals_run_id ON approvals(run_id);
CREATE INDEX IF NOT EXISTS idx_actions_run_id ON actions(run_id);
