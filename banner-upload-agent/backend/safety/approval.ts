import { createHash } from 'node:crypto';
import { ApprovalRequired, type UploadPlan } from '../../shared/types';

export class ApprovalPhraseMismatchError extends Error {
  constructor() {
    super(`Approval phrase must be exactly: "${ApprovalRequired}"`);
    this.name = 'ApprovalPhraseMismatchError';
  }
}

export class ApprovalPlanMismatchError extends Error {
  constructor() {
    super('The plan changed after approval was given. Re-approve the current plan.');
    this.name = 'ApprovalPlanMismatchError';
  }
}

/** Deterministic hash of a plan so an approval can be tied to the exact plan shown to the user. */
export function hashPlan(plan: UploadPlan): string {
  const stable = JSON.stringify(plan, Object.keys(plan).sort());
  return createHash('sha256').update(stable).digest('hex');
}

export function checkApprovalPhrase(phrase: string): void {
  if (phrase.trim() !== ApprovalRequired) {
    throw new ApprovalPhraseMismatchError();
  }
}

export function checkApprovalMatchesPlan(approvalPlanHash: string, currentPlan: UploadPlan): void {
  if (approvalPlanHash !== hashPlan(currentPlan)) {
    throw new ApprovalPlanMismatchError();
  }
}
