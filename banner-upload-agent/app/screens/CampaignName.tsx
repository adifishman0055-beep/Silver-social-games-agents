'use client';

import { useState } from 'react';
import { getElectronAPI } from '../ipc/client';
import { useWizardStore } from '../state/wizardStore';

export function CampaignName() {
  const [busy, setBusy] = useState(false);
  const { folderPath, campaignName, setCampaignName, setRunId, setStep, setError } = useWizardStore();

  async function handleContinue() {
    if (!folderPath || !campaignName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const run = await getElectronAPI().createRun(folderPath, campaignName.trim());
      setRunId(run.id);
      setStep('create-monday-item');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Step 2 — Campaign / product name</h1>
        <p className="mt-1 text-sm text-muted">
          This becomes the monday item name. The board itself generates the base asset name.
        </p>
      </div>

      <input
        value={campaignName}
        onChange={(e) => setCampaignName(e.target.value)}
        placeholder="e.g. Summer Slots Relaunch"
        className="w-full rounded-lg border border-border bg-panel px-3 py-2 text-sm outline-none focus:border-accent"
      />

      <button
        onClick={handleContinue}
        disabled={busy || !campaignName.trim()}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-30"
      >
        {busy ? 'Creating run…' : 'Continue'}
      </button>
    </div>
  );
}
