import fs from 'node:fs';
import path from 'node:path';
import type Database from 'better-sqlite3';

export interface AuditEntry {
  runId: string;
  type: string;
  simulated: boolean;
  requestSummary: string;
  resultSummary: string;
  error?: string;
}

/**
 * Every planned and executed action is appended to a JSONL file (one line
 * per action, easy to tail/diff) and mirrored into the `actions` SQLite
 * table for querying. This is additive-only: nothing here ever deletes or
 * rewrites a previous log line or row.
 */
export class AuditService {
  constructor(
    private readonly db: Database.Database,
    private readonly logsDir: string,
  ) {}

  log(entry: AuditEntry): void {
    const createdAt = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO actions (run_id, type, simulated, request_summary, result_summary, error, created_at)
         VALUES (@runId, @type, @simulated, @requestSummary, @resultSummary, @error, @createdAt)`,
      )
      .run({
        runId: entry.runId,
        type: entry.type,
        simulated: entry.simulated ? 1 : 0,
        requestSummary: entry.requestSummary,
        resultSummary: entry.resultSummary,
        error: entry.error ?? null,
        createdAt,
      });

    const line = JSON.stringify({ ...entry, createdAt }) + '\n';
    const logFile = path.join(this.logsDir, `${entry.runId}.jsonl`);
    fs.appendFileSync(logFile, line, 'utf8');
  }
}
