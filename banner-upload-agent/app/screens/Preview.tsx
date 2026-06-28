'use client';

import { useState } from 'react';
import { getElectronAPI } from '../ipc/client';
import { useWizardStore } from '../state/wizardStore';
import { PreviewTable } from '../components/PreviewTable';
import { hashPlanClient } from '../lib/planHash';

export function Preview() {
  const [busy, setBusy] = useState(false);
  const { runId, plan, setPlan, setStep, setError } = useWizardStore();

  async function handleBuildPlan() {
    if (!runId) return;
    setBusy(true);
    setError(null);
    try {
      const result = await getElectronAPI().buildPlan(runId);
      // planHash is computed client-side from the same plan object so the
      // approval screen can show/send a hash that matches what the backend
      // will recompute (backend is the source of truth either way).
      const planHash = await hashPlanClient(result);
      setPlan(result, planHash);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Step 6 — Preview</h1>
        <p className="mt-1 text-sm text-muted">
          Original files, their future renamed copies, and where each would be uploaded. Nothing
          is duplicated or renamed yet.
        </p>
      </div>

      {!plan ? (
        <button
          onClick={handleBuildPlan}
          disabled={busy}
          className="rounded-lg border border-border bg-panel px-4 py-2 text-sm font-medium hover:border-accent disabled:opacity-50"
        >
          {busy ? 'Building plan…' : 'Build preview plan'}
        </button>
      ) : (
        <PreviewTable files={plan.files} />
      )}

      <button
        onClick={() => setStep('approval')}
        disabled={!plan}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
      >
        Continue to approval
      </button>
    </div>
  );
}
