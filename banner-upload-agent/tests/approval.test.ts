import { describe, expect, it } from 'vitest';
import {
  checkApprovalPhrase,
  checkApprovalMatchesPlan,
  hashPlan,
  ApprovalPhraseMismatchError,
  ApprovalPlanMismatchError,
} from '../backend/safety/approval';
import type { UploadPlan } from '../shared/types';

const plan: UploadPlan = {
  runId: 'run-1',
  baseName: 'BASE_NAME',
  campaignName: 'Test Campaign',
  mondayItemId: 'SIM-1',
  mondayItemUrl: 'https://example.com/item',
  files: [],
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('checkApprovalPhrase', () => {
  it('accepts the exact required phrase', () => {
    expect(() => checkApprovalPhrase('I approve this upload')).not.toThrow();
  });

  it('rejects anything else', () => {
    expect(() => checkApprovalPhrase('i approve this upload')).toThrow(ApprovalPhraseMismatchError);
    expect(() => checkApprovalPhrase('approved')).toThrow(ApprovalPhraseMismatchError);
  });
});

describe('checkApprovalMatchesPlan', () => {
  it('passes when the hash matches the current plan', () => {
    const hash = hashPlan(plan);
    expect(() => checkApprovalMatchesPlan(hash, plan)).not.toThrow();
  });

  it('throws if the plan changed after approval', () => {
    const staleHash = hashPlan(plan);
    const changedPlan = { ...plan, baseName: 'DIFFERENT' };
    expect(() => checkApprovalMatchesPlan(staleHash, changedPlan)).toThrow(ApprovalPlanMismatchError);
  });
});
