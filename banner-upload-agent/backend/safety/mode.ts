/**
 * Phase 0/1 hard gate. LIVE mode is not implemented yet — there is no real
 * monday or SharePoint write path in this codebase. This constant exists so
 * the orchestrator can refuse LIVE requests with a clear error instead of
 * silently falling through to a dry run.
 *
 * Flipping this to true is NOT sufficient on its own to enable live writes
 * in a future phase — it is one of several gates (see approval.ts and the
 * service-level write whitelist described in docs/ARCHITECTURE.md).
 */
export const LIVE_ENABLED = false;

export class LiveModeDisabledError extends Error {
  constructor() {
    super(
      'LIVE mode is disabled in this build (Phase 0/1). Only DRY_RUN is supported.',
    );
    this.name = 'LiveModeDisabledError';
  }
}

export function assertDryRunOnly(mode: 'DRY_RUN' | 'LIVE'): void {
  if (mode === 'LIVE' && !LIVE_ENABLED) {
    throw new LiveModeDisabledError();
  }
}
