'use client';

import { useState } from 'react';
import { getElectronAPI } from '../ipc/client';
import { useWizardStore } from '../state/wizardStore';

export function CreateMondayItem() {
  const [busy, setBusy] = useState(false);
  const { runId, mondayItemUrl, setMondayItem, setStep, setError } = useWizardStore();

  async function handleCreate() {
    if (!runId) return;
    setBusy(true);
    setError(null);
    try {
      const run = await getElectronAPI().createMondayItem(runId);
      setMondayItem(run.mondayItemId, run.mondayItemUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Step 3 — Create monday item (simulated)</h1>
        <p className="mt-1 text-sm text-muted">
          Nothing is written to board 5027542832 yet. This creates a simulated item id/link so the
          rest of the pipeline can be previewed.
        </p>
      </div>

      {!mondayItemUrl ? (
        <button
          onClick={handleCreate}
          disabled={busy}
          className="rounded-lg border border-border bg-panel px-4 py-2 text-sm font-medium hover:border-accent disabled:opacity-50"
        >
          {busy ? 'Simulating…' : 'Create monday item (simulated)'}
        </button>
      ) : (
        <div className="rounded-lg border border-border bg-panel p-3 font-mono text-xs text-muted">
          {mondayItemUrl}
        </div>
      )}

      <button
        onClick={() => setStep('read-base-name')}
        disabled={!mondayItemUrl}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
      >
        Continue
      </button>
    </div>
  );
}
