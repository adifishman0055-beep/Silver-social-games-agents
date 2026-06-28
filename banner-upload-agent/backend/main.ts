import path from 'node:path';
import { app, BrowserWindow } from 'electron';
import { openDatabase } from './db';
import { AuditService } from './services/audit.service';
import { RunOrchestrator } from './orchestrator/runOrchestrator';
import { registerIpcHandlers } from './ipc/handlers';
import { loadConfig } from './services/config.service';

// Compiled output lives at dist/backend/main.js, so the project root is two
// levels up from __dirname.
const PROJECT_ROOT = path.join(__dirname, '..', '..');
const isDev = !app.isPackaged;

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1200,
    height: 840,
    backgroundColor: '#0b0d10',
    title: 'Silver Social Games — Banner Upload Agent',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:3000');
  } else {
    win.loadFile(path.join(PROJECT_ROOT, 'out', 'index.html'));
  }
}

app.whenReady().then(() => {
  loadConfig(PROJECT_ROOT);

  const db = openDatabase(PROJECT_ROOT);
  const audit = new AuditService(db, path.join(PROJECT_ROOT, 'logs'));
  const orchestrator = new RunOrchestrator(db, audit, PROJECT_ROOT);

  registerIpcHandlers(orchestrator);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
