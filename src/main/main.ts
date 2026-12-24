// Electron main process for NEXUS AI.
import { app, BrowserWindow, ipcMain, safeStorage, shell, dialog } from 'electron';
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';

let mainWindow: BrowserWindow | null = null;
const credentialsPath = () => path.join(app.getPath('userData'), 'credentials.enc');

async function storeCredential(provider: string, value: string) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('OS credential encryption is unavailable.');
  const current = await readCredentials();
  current[provider] = value;
  await fs.mkdir(path.dirname(credentialsPath()), { recursive: true });
  await fs.writeFile(credentialsPath(), safeStorage.encryptString(JSON.stringify(current)), { mode: 0o600 });
}

async function readCredentials(): Promise<Record<string, string>> {
  try {
    if (!safeStorage.isEncryptionAvailable()) return {};
    const encrypted = await fs.readFile(credentialsPath());
    return JSON.parse(safeStorage.decryptString(encrypted)) as Record<string, string>;
  } catch { return {}; }
}

function run(command: string, args: string[], cwd?: string): Promise<{stdout:string;stderr:string;code:number|null}> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true, shell: false });
    let stdout = '', stderr = '';
    child.stdout?.on('data', d => stdout += d.toString());
    child.stderr?.on('data', d => stderr += d.toString());
    child.once('error', reject);
    child.once('close', code => resolve({stdout, stderr, code}));
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({ width: 1440, height: 920, minWidth: 1100, minHeight: 700,
    webPreferences: { preload: path.join(__dirname, '../preload/preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  if (!app.isPackaged) await mainWindow.loadURL('http://127.0.0.1:5173');
  else await mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}

app.whenReady().then(async () => {
  ipcMain.handle('nexus:platform', () => process.platform);
  ipcMain.handle('nexus:credential:save', async (_e, provider: string, value: string) => {
    if (!['claude','openai'].includes(provider) || typeof value !== 'string' || value.length > 4096) throw new Error('Invalid credential request.');
    await storeCredential(provider, value);
    return true;
  });
  ipcMain.handle('nexus:credential:status', async () => {
    const values = await readCredentials();
    return { claude: !!values.claude, openai: !!values.openai };
  });
  ipcMain.handle('nexus:workspace:choose', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
    return result.canceled ? null : result.filePaths[0];
  });
  ipcMain.handle('nexus:antigravity:login', async () => {
    const result = await run('agy', ['login']);
    return { success: result.code === 0, output: result.stdout + result.stderr };
  });
  ipcMain.handle('nexus:antigravity:status', async () => {
    const result = await run('agy', ['login','--status']).catch(() => ({code:1,stdout:'',stderr:'Antigravity CLI not found'}));
    return { connected: result.code === 0, output: result.stdout + result.stderr };
  });
  ipcMain.handle('nexus:antigravity:run', async (_e, workspace: string, prompt: string) => {
    if (!path.isAbsolute(workspace) || typeof prompt !== 'string' || prompt.length > 20000) throw new Error('Invalid task request.');
    const stat = await fs.stat(workspace);
    if (!stat.isDirectory()) throw new Error('Workspace must be a directory.');
    return run('agy', ['-p', '--sandbox', prompt], workspace);
  });
  ipcMain.handle('nexus:open:external', async (_e, url: string) => {
    const parsed = new URL(url);
    if (!['https:'].includes(parsed.protocol)) throw new Error('Only HTTPS URLs are allowed.');
    await shell.openExternal(parsed.toString());
  });
  await createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) void createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
