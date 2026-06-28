'use client';

import { useState } from 'react';
import { getElectronAPI } from '../ipc/client';
import { useWizardStore } from '../state/wizardStore';

export function ReadBaseName() {
  const [busy, setBusy] = useState(false);
  const { runId, baseName, setBaseName, setStep, setError } = useWizardStore();

  async function handleRead() {
    if (!runId) return;
    setBusy(true);
    setError(null);
    try {
      const run = await getElectronAPI().readBaseName(runId);
      setBaseName(run.baseName);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Step 4 — Generated base name (simulated)</h1>
        <p className="mt-1 text-sm text-muted">
          In Phase 2 this polls monday's MONDAY_ASSET_NAME_COLUMN until the board automation
          generates it. For now it's a deterministic simulated value.
        </p>
      </div>

      {!baseName ? (
        <button
          onClick={handleRead}
          disabled={busy}
          className="rounded-lg border border-border bg-panel px-4 py-2 text-sm font-medium hover:border-accent disabled:opacity-50"
        >
          {busy ? 'Reading…' : 'Read generated base name (simulated)'}
        </button>
      ) : (
        <div className="rounded-lg border border-border bg-panel p-3 font-mono text-sm text-accent">
          {baseName}
        </div>
      )}

      <button
        onClick={() => setStep('scan')}
        disabled={!baseName}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
      >
        Continue
      </button>
    </div>
  );
}
