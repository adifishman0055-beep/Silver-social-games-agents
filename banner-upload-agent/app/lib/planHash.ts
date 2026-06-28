import type { UploadPlan } from '../../shared/types';

/**
 * Mirrors backend/safety/approval.ts#hashPlan exactly (same JSON.stringify
 * with sorted keys, same sha256) so the hash shown on the approval screen
 * matches what the backend recomputes when approve()/execute() are called.
 * Uses Web Crypto since the renderer has no Node `crypto` module access.
 */
export async function hashPlanClient(plan: UploadPlan): Promise<string> {
  const stable = JSON.stringify(plan, Object.keys(plan).sort());
  const bytes = new TextEncoder().encode(stable);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
