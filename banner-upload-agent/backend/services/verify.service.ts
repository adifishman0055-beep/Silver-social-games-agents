/**
 * Phase 0/1 stub. In LIVE mode (not implemented yet) this would re-query
 * monday and Graph to confirm uploaded assets actually exist before status
 * is set to Done. In DRY_RUN there is nothing remote to verify — every
 * "result" is a simulated string, so verification trivially passes and is
 * labeled as such in the report.
 */
export interface VerifyResult {
  verified: true;
  simulated: true;
  note: string;
}

export function verifyDryRun(): VerifyResult {
  return {
    verified: true,
    simulated: true,
    note: 'No real uploads were made (DRY_RUN). Verification is a no-op in this mode.',
  };
}
