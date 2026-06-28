import type { RunReport, RunState, ScanResult, UploadPlan } from '../../shared/types';

/**
 * Typed wrapper around the preload bridge. The renderer never imports
 * fs/net/db — this is the only way it talks to the backend.
 */
export interface ElectronAPI {
  pickFolder(): Promise<{ canceled: true } | { canceled: false; folderPath: string }>;
  createRun(folderPath: string, campaignName: string): Promise<{ id: string }>;
  createMondayItem(runId: string): Promise<{ mondayItemId: string; mondayItemUrl: string }>;
  readBaseName(runId: string): Promise<{ baseName: string }>;
  scanFolder(runId: string): Promise<ScanResult>;
  buildPlan(runId: string): Promise<UploadPlan>;
  approve(runId: string, phrase: string, planHash: string): Promise<{ approved: boolean }>;
  execute(runId: string): Promise<RunReport>;
  getReport(runId: string): Promise<RunReport>;
  getRunState(runId: string): Promise<RunState>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export function getElectronAPI(): ElectronAPI {
  if (typeof window === 'undefined' || !window.electronAPI) {
    throw new Error(
      'electronAPI is not available. This dashboard must run inside the Electron shell, not a plain browser tab.',
    );
  }
  return window.electronAPI;
}
