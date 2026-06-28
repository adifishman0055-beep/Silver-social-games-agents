'use client';

import { Header } from './components/Header';
import { useWizardStore } from './state/wizardStore';
import { SelectFolder } from './screens/SelectFolder';
import { CampaignName } from './screens/CampaignName';
import { CreateMondayItem } from './screens/CreateMondayItem';
import { ReadBaseName } from './screens/ReadBaseName';
import { Scan } from './screens/Scan';
import { Preview } from './screens/Preview';
import { Approval } from './screens/Approval';
import { Progress } from './screens/Progress';
import { Report } from './screens/Report';

export default function Page() {
  const { step, runId, error } = useWizardStore();

  return (
    <div className="flex min-h-screen flex-col">
      <Header runId={runId} />
      <main className="flex-1 px-6">
        {error && (
          <div className="mx-auto mt-6 max-w-3xl rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            {error}
          </div>
        )}
        {step === 'select-folder' && <SelectFolder />}
        {step === 'campaign-name' && <CampaignName />}
        {step === 'create-monday-item' && <CreateMondayItem />}
        {step === 'read-base-name' && <ReadBaseName />}
        {step === 'scan' && <Scan />}
        {step === 'preview' && <Preview />}
        {step === 'approval' && <Approval />}
        {step === 'progress' && <Progress />}
        {step === 'report' && <Report />}
      </main>
    </div>
  );
}
