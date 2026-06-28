import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

export function openDatabase(projectRoot: string): Database.Database {
  const logsDir = path.join(projectRoot, 'logs');
  fs.mkdirSync(logsDir, { recursive: true });

  const dbPath = path.join(logsDir, 'banner-agent.sqlite');
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  // Read schema.sql from the source tree (not the compiled dist/ output) so
  // the build step doesn't need a separate asset-copy task.
  const schemaPath = path.join(projectRoot, 'backend', 'db', 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);

  return db;
}
