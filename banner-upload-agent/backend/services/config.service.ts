import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

export interface AppConfig {
  mondayBoardId: string;
  appMode: 'DRY_RUN' | 'LIVE';
}

/**
 * Loads .env (main process only — never sent to the renderer). Missing
 * monday/Graph credentials are fine in Phase 0/1 since nothing reads them
 * yet; this just locks in the shape for later phases and forces APP_MODE
 * to DRY_RUN regardless of what's in the file (see safety/mode.ts for the
 * hard code-level gate).
 */
export function loadConfig(projectRoot: string): AppConfig {
  const envPath = path.join(projectRoot, '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }

  return {
    mondayBoardId: process.env.MONDAY_BOARD_ID ?? '5027542832',
    appMode: 'DRY_RUN',
  };
}
