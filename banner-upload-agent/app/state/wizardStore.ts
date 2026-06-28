import { create } from 'zustand';
import type { RunReport, ScanResult, UploadPlan } from '../../shared/types';

export type Step =
  | 'select-folder'
  | 'campaign-name'
  | 'create-monday-item'
  | 'read-base-name'
  | 'scan'
  | 'preview'
  | 'approval'
  | 'progress'
  | 'report';

interface WizardState {
  step: Step;
  runId: string | null;
  folderPath: string | null;
  campaignName: string;
  mondayItemId: string | null;
  mondayItemUrl: string | null;
  baseName: string | null;
  scan: ScanResult | null;
  plan: UploadPlan | null;
  planHash: string | null;
  approved: boolean;
  report: RunReport | null;
  error: string | null;

  setStep: (step: Step) => void;
  setFolder: (folderPath: string) => void;
  setCampaignName: (name: string) => void;
  setRunId: (runId: string) => void;
  setMondayItem: (itemId: string, itemUrl: string) => void;
  setBaseName: (baseName: string) => void;
  setScan: (scan: ScanResult) => void;
  setPlan: (plan: UploadPlan, planHash: string) => void;
  setApproved: (approved: boolean) => void;
  setReport: (report: RunReport) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  step: 'select-folder' as Step,
  runId: null,
  folderPath: null,
  campaignName: '',
  mondayItemId: null,
  mondayItemUrl: null,
  baseName: null,
  scan: null,
  plan: null,
  planHash: null,
  approved: false,
  report: null,
  error: null,
};

export const useWizardStore = create<WizardState>((set) => ({
  ...initialState,
  setStep: (step) => set({ step, error: null }),
  setFolder: (folderPath) => set({ folderPath }),
  setCampaignName: (campaignName) => set({ campaignName }),
  setRunId: (runId) => set({ runId }),
  setMondayItem: (mondayItemId, mondayItemUrl) => set({ mondayItemId, mondayItemUrl }),
  setBaseName: (baseName) => set({ baseName }),
  setScan: (scan) => set({ scan }),
  setPlan: (plan, planHash) => set({ plan, planHash }),
  setApproved: (approved) => set({ approved }),
  setReport: (report) => set({ report }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}));
