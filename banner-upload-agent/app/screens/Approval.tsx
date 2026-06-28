'use client';

import { useState } from 'react';
import { getElectronAPI } from '../ipc/client';
import { useWizardStore } from '../state/wizardStore';
import { PreviewTable } from '../components/PreviewTable';
import { ApprovalRequired } from '../../shared/types';

export function Approval() {
  const [phrase, setPhrase] = useState('');
  const [busy, setBusy] = useState(false);
  const { runId, plan, planHash, setApproved, setStep, setError } = useWizardStore();

  async function handleApprove() {
    if (!runId || !plan || !planHash) return;
    setBusy(true);
    setError(null);
    try {
      await getElectronAPI().approve(runId, phrase, planHash);
      setApproved(true);
      setStep('progress');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (!plan) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Step 7 — Approval</h1>
        <p className="mt-1 text-sm text-muted">
          Review the full plan below. Nothing is duplicated, renamed, or uploaded until you type
          the exact approval phrase and continue. This run will execute in DRY RUN — no real
          upload happens.
        </p>
      </div>

      <PreviewTable files={plan.files} />

      <div className="space-y-2">
        <label className="block text-sm text-muted">
          Type exactly: <span className="font-mono text-accent">{ApprovalRequired}</span>
        </label>
        <input
          value={phrase}
          onChange={(e) => setPhrase(e.target.value)}
          className="w-full rounded-lg border border-border bg-panel px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>

      <button
        onClick={handleApprove}
        disabled={busy || phrase.trim() !== ApprovalRequired}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
      >
        {busy ? 'Approving…' : 'Approve and continue (dry run)'}
      </button>
    </div>
  );
}
