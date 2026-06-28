'use client';

import { useState } from 'react';
import { getElectronAPI } from '../ipc/client';
import { useWizardStore } from '../state/wizardStore';
import { ProgressLog } from '../components/ProgressLog';

export function Progress() {
  const [busy, setBusy] = useState(false);
  const { runId, report, setReport, setStep, setError } = useWizardStore();

  async function handleExecute() {
    if (!runId) return;
    setBusy(true);
    setError(null);
    try {
      const result = await getElectronAPI().execute(runId);
      setReport(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Step 8 — Dry-run execution</h1>
        <p className="mt-1 text-sm text-muted">
          Duplicates originals into working_copies/, renames the copies, and simulates the monday
          + SharePoint uploads. Originals are never touched.
        </p>
      </div>

      {!report ? (
        <button
          onClick={handleExecute}
          disabled={busy}
          className="rounded-lg border border-border bg-panel px-4 py-2 text-sm font-medium hover:border-accent disabled:opacity-50"
        >
          {busy ? 'Running dry run…' : 'Run dry run'}
        </button>
      ) : (
        <ProgressLog files={report.files} />
      )}

      <button
        onClick={() => setStep('report')}
        disabled={!report}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
      >
        View final report
      </button>
    </div>
  );
}
