'use client';

import { useState } from 'react';
import { getElectronAPI } from '../ipc/client';
import { useWizardStore } from '../state/wizardStore';

export function SelectFolder() {
  const [busy, setBusy] = useState(false);
  const { folderPath, setFolder, setStep, setError } = useWizardStore();

  async function handlePick() {
    setBusy(true);
    setError(null);
    try {
      const result = await getElectronAPI().pickFolder();
      if (!result.canceled) {
        setFolder(result.folderPath);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Step 1 — Select the campaign folder</h1>
        <p className="mt-1 text-sm text-muted">
          Only this single folder will be scanned. Nothing else on this Mac is read or touched.
        </p>
      </div>

      <button
        onClick={handlePick}
        disabled={busy}
        className="rounded-lg border border-border bg-panel px-4 py-2 text-sm font-medium hover:border-accent disabled:opacity-50"
      >
        {busy ? 'Opening dialog…' : 'Choose folder…'}
      </button>

      {folderPath && (
        <div className="rounded-lg border border-border bg-panel p-3 font-mono text-xs text-muted">
          {folderPath}
        </div>
      )}

      <button
        onClick={() => setStep('campaign-name')}
        disabled={!folderPath}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
      >
        Continue
      </button>
    </div>
  );
}
