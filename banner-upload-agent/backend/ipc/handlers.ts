import { ipcMain, dialog } from 'electron';
import {
  ApprovalRequest,
  CreateRunRequest,
  IpcChannels,
  RunIdRequest,
} from '../../shared/types';
import type { RunOrchestrator } from '../orchestrator/runOrchestrator';

/**
 * The renderer never imports fs/net/db directly — every privileged action
 * goes through one of these handlers, each validating its payload with
 * zod before calling into the orchestrator/services. This is the
 * capability boundary described in docs/ARCHITECTURE.md §5.
 */
export function registerIpcHandlers(orchestrator: RunOrchestrator): void {
  ipcMain.handle(IpcChannels.pickFolder, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Select the campaign folder to upload',
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true as const };
    }
    return { canceled: false as const, folderPath: result.filePaths[0] };
  });

  ipcMain.handle(IpcChannels.createRun, async (_event, payload: unknown) => {
    const { folderPath, campaignName } = CreateRunRequest.parse(payload);
    return orchestrator.createRun(folderPath, campaignName);
  });

  ipcMain.handle(IpcChannels.createMondayItem, async (_event, payload: unknown) => {
    const { runId } = RunIdRequest.parse(payload);
    return orchestrator.createMondayItem(runId);
  });

  ipcMain.handle(IpcChannels.readBaseName, async (_event, payload: unknown) => {
    const { runId } = RunIdRequest.parse(payload);
    return orchestrator.readBaseName(runId);
  });

  ipcMain.handle(IpcChannels.scanFolder, async (_event, payload: unknown) => {
    const { runId } = RunIdRequest.parse(payload);
    return orchestrator.scan(runId);
  });

  ipcMain.handle(IpcChannels.buildPlan, async (_event, payload: unknown) => {
    const { runId } = RunIdRequest.parse(payload);
    return orchestrator.buildPlan(runId);
  });

  ipcMain.handle(IpcChannels.approve, async (_event, payload: unknown) => {
    const { runId, phrase, planHash } = ApprovalRequest.parse(payload);
    orchestrator.approve(runId, phrase, planHash);
    return { approved: true };
  });

  ipcMain.handle(IpcChannels.execute, async (_event, payload: unknown) => {
    const { runId } = RunIdRequest.parse(payload);
    return orchestrator.execute(runId);
  });

  ipcMain.handle(IpcChannels.getReport, async (_event, payload: unknown) => {
    const { runId } = RunIdRequest.parse(payload);
    return orchestrator.getReport(runId);
  });

  ipcMain.handle(IpcChannels.getRunState, async (_event, payload: unknown) => {
    const { runId } = RunIdRequest.parse(payload);
    return orchestrator.getState(runId);
  });
}
