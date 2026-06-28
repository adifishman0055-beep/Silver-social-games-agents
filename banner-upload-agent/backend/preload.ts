import { contextBridge, ipcRenderer } from 'electron';
import { IpcChannels } from '../shared/types';

/**
 * The only surface the renderer ever sees. There is intentionally no
 * generic "invoke(channel, ...)" passthrough here — each exposed method
 * maps to exactly one whitelisted channel, so the renderer cannot reach
 * any IPC channel that isn't explicitly listed below.
 */
contextBridge.exposeInMainWorld('electronAPI', {
  pickFolder: () => ipcRenderer.invoke(IpcChannels.pickFolder),
  createRun: (folderPath: string, campaignName: string) =>
    ipcRenderer.invoke(IpcChannels.createRun, { folderPath, campaignName }),
  createMondayItem: (runId: string) => ipcRenderer.invoke(IpcChannels.createMondayItem, { runId }),
  readBaseName: (runId: string) => ipcRenderer.invoke(IpcChannels.readBaseName, { runId }),
  scanFolder: (runId: string) => ipcRenderer.invoke(IpcChannels.scanFolder, { runId }),
  buildPlan: (runId: string) => ipcRenderer.invoke(IpcChannels.buildPlan, { runId }),
  approve: (runId: string, phrase: string, planHash: string) =>
    ipcRenderer.invoke(IpcChannels.approve, { runId, phrase, planHash }),
  execute: (runId: string) => ipcRenderer.invoke(IpcChannels.execute, { runId }),
  getReport: (runId: string) => ipcRenderer.invoke(IpcChannels.getReport, { runId }),
  getRunState: (runId: string) => ipcRenderer.invoke(IpcChannels.getRunState, { runId }),
});
