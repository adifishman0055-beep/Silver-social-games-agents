import { createHash } from 'node:crypto';

/**
 * Phase 0/1 simulated monday.com service. No network calls, no API token
 * read, nothing on board 5027542832 is touched. This module exists only to
 * produce plausible, deterministic stand-ins so the rest of the pipeline
 * (naming, preview, approval, report) can be built and tested end-to-end
 * before Phase 2 wires up the real GraphQL client.
 *
 * Phase 2 will replace the bodies of these functions with real
 * `create_item` / column-read GraphQL calls against MONDAY_BOARD_ID,
 * gated behind LIVE_ENABLED (see backend/safety/mode.ts).
 */

const BOARD_ID = '5027542832';

function slugify(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export interface SimulatedMondayItem {
  itemId: string;
  itemUrl: string;
}

export function simulateCreateMondayItem(campaignName: string, runId: string): SimulatedMondayItem {
  const shortId = createHash('sha1').update(runId).digest('hex').slice(0, 8);
  const itemId = `SIM-${shortId}`;
  return {
    itemId,
    itemUrl: `https://silversocialgames.monday.com/boards/${BOARD_ID}/pulses/SIMULATED-${shortId}`,
  };
}

/**
 * Stands in for polling MONDAY_ASSET_NAME_COLUMN until the board's
 * automation generates the real base name. The simulated value is
 * deterministic (same campaign name + run -> same base name) so dry-run
 * reports are reproducible.
 */
export function simulateGeneratedBaseName(campaignName: string, runId: string): string {
  const shortId = createHash('sha1').update(runId).digest('hex').slice(0, 6).toUpperCase();
  const slug = slugify(campaignName) || 'CAMPAIGN';
  return `${slug}_${shortId}`;
}

export interface SimulatedMondayUpload {
  newName: string;
  remoteUrl: string;
}

export function simulateUploadImageToMonday(itemId: string, newName: string): SimulatedMondayUpload {
  return {
    newName,
    remoteUrl: `https://silversocialgames.monday.com/boards/${BOARD_ID}/files/simulated/${itemId}/${encodeURIComponent(newName)}`,
  };
}
