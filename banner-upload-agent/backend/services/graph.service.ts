/**
 * Phase 0/1 simulated Microsoft Graph / SharePoint service. No auth, no
 * network calls, nothing in the real "Marketing > Banners" library is
 * touched. Phase 3 will replace these bodies with real MSAL app-only auth
 * and Graph upload-session calls, gated behind LIVE_ENABLED.
 */

export interface SimulatedSharePointFolder {
  folderUrl: string;
}

export function simulateCreateBannersSubfolder(baseName: string): SimulatedSharePointFolder {
  return {
    folderUrl: `https://silversocialgames.sharepoint.com/sites/Marketing/Banners/${encodeURIComponent(baseName)}/`,
  };
}

export interface SimulatedSharePointUpload {
  newName: string;
  remoteUrl: string;
}

export function simulateUploadToSharePoint(folderUrl: string, newName: string): SimulatedSharePointUpload {
  return {
    newName,
    remoteUrl: `${folderUrl}${encodeURIComponent(newName)}`,
  };
}
