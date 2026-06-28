import { z } from 'zod';

/**
 * Shared types/schemas used by both the renderer (app/) and the Electron
 * main process (backend/). The renderer never talks to the filesystem or
 * network directly — every IPC payload crossing the preload bridge is
 * validated against one of these schemas on the backend side.
 */

export const AppMode = z.enum(['DRY_RUN', 'LIVE']);
export type AppMode = z.infer<typeof AppMode>;

export const FileKind = z.enum(['image', 'psd', 'source']);
export type FileKind = z.infer<typeof FileKind>;

export const Destination = z.enum(['monday', 'sharepoint']);
export type Destination = z.infer<typeof Destination>;

export const RunState = z.enum([
  'SELECT_FOLDER',
  'SCAN_INPUT',
  'ENTER_CAMPAIGN',
  'CREATE_MONDAY_ITEM',
  'READ_GENERATED_NAME',
  'DUPLICATE_FILES',
  'RENAME_COPIES',
  'BUILD_PLAN',
  'AWAIT_APPROVAL',
  'EXECUTING',
  'VERIFIED',
  'FAILED',
  'DONE',
]);
export type RunState = z.infer<typeof RunState>;

export const ScannedFile = z.object({
  kind: FileKind,
  originalPath: z.string(),
  originalName: z.string(),
  extension: z.string(),
  bytes: z.number().nonnegative(),
  isDirectory: z.boolean(),
});
export type ScannedFile = z.infer<typeof ScannedFile>;

export const ScanResult = z.object({
  folderPath: z.string(),
  images: z.array(ScannedFile),
  psds: z.array(ScannedFile),
  sourceFolders: z.array(ScannedFile),
  unrecognized: z.array(ScannedFile),
});
export type ScanResult = z.infer<typeof ScanResult>;

export const PlannedFile = z.object({
  kind: FileKind,
  originalPath: z.string(),
  originalName: z.string(),
  newName: z.string(),
  copyPath: z.string(),
  destination: Destination,
  bytes: z.number().nonnegative(),
});
export type PlannedFile = z.infer<typeof PlannedFile>;

export const UploadPlan = z.object({
  runId: z.string(),
  baseName: z.string(),
  campaignName: z.string(),
  mondayItemId: z.string(),
  mondayItemUrl: z.string(),
  files: z.array(PlannedFile),
  createdAt: z.string(),
});
export type UploadPlan = z.infer<typeof UploadPlan>;

export const ApprovalRequired = 'I approve this upload' as const;

export const ApprovalRequest = z.object({
  runId: z.string(),
  phrase: z.string(),
  planHash: z.string(),
});
export type ApprovalRequest = z.infer<typeof ApprovalRequest>;

export const FileResult = z.object({
  originalName: z.string(),
  newName: z.string(),
  destination: Destination,
  simulated: z.literal(true),
  remoteUrl: z.string(),
  status: z.enum(['simulated-success', 'simulated-failure']),
});
export type FileResult = z.infer<typeof FileResult>;

export const RunReport = z.object({
  runId: z.string(),
  mode: AppMode,
  campaignName: z.string(),
  baseName: z.string(),
  mondayItemUrl: z.string(),
  sharepointFolderUrl: z.string(),
  files: z.array(FileResult),
  success: z.boolean(),
  errors: z.array(z.string()),
  generatedAt: z.string(),
});
export type RunReport = z.infer<typeof RunReport>;

// ---------------------------------------------------------------------------
// IPC request payloads (renderer -> main). Every handler validates its
// input against the matching schema before touching any service.
// ---------------------------------------------------------------------------

export const CreateRunRequest = z.object({
  folderPath: z.string().min(1),
  campaignName: z.string().min(1),
});
export type CreateRunRequest = z.infer<typeof CreateRunRequest>;

export const RunIdRequest = z.object({ runId: z.string().min(1) });
export type RunIdRequest = z.infer<typeof RunIdRequest>;

export const IpcChannels = {
  pickFolder: 'banner:pickFolder',
  createRun: 'banner:createRun',
  createMondayItem: 'banner:createMondayItem',
  readBaseName: 'banner:readBaseName',
  scanFolder: 'banner:scanFolder',
  buildPlan: 'banner:buildPlan',
  approve: 'banner:approve',
  execute: 'banner:execute',
  getReport: 'banner:getReport',
  getRunState: 'banner:getRunState',
} as const;
