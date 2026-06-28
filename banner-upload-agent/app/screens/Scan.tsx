'use client';

import { useState } from 'react';
import { getElectronAPI } from '../ipc/client';
import { useWizardStore } from '../state/wizardStore';

export function Scan() {
  const [busy, setBusy] = useState(false);
  const { runId, scan, setScan, setStep, setError } = useWizardStore();

  async function handleScan() {
    if (!runId) return;
    setBusy(true);
    setError(null);
    try {
      const result = await getElectronAPI().scanFolder(runId);
      setScan(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Step 5 — Scan folder</h1>
        <p className="mt-1 text-sm text-muted">
          Reads only the top level of the folder you selected. No recursive disk scan.
        </p>
      </div>

      {!scan ? (
        <button
          onClick={handleScan}
          disabled={busy}
          className="rounded-lg border border-border bg-panel px-4 py-2 text-sm font-medium hover:border-accent disabled:opacity-50"
        >
          {busy ? 'Scanning…' : 'Scan folder'}
        </button>
      ) : (
        <div className="space-y-1 rounded-lg border border-border bg-panel p-3 text-sm">
          <div>{scan.images.length} image(s)</div>
          <div>{scan.psds.length} PSD(s)</div>
          <div>{scan.sourceFolders.length} source folder(s)</div>
          {scan.unrecognized.length > 0 && (
            <div className="text-muted">{scan.unrecognized.length} unrecognized file(s) (skipped)</div>
          )}
        </div>
      )}

      <button
        onClick={() => setStep('preview')}
        disabled={!scan}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
      >
        Continue
      </button>
    </div>
  );
}
