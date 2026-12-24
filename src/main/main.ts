import { app, BrowserWindow, dialog, ipcMain, safeStorage, shell } from 'electron';
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';

type Provider = 'claude' | 'openai';
type ChatMessage = { role: 'user' | 'assistant'; content: string };
type StoredKeys = Partial<Record<Provider, string>>;
const keyFile = () => path.join(app.getPath('userData'), 'provider-keys.enc');

async function readKeys(): Promise<StoredKeys> {
  try {
    if (!safeStorage.isEncryptionAvailable()) return {};
    return JSON.parse(safeStorage.decryptString(await fs.readFile(keyFile()))) as StoredKeys;
  } catch { return {}; }
}
async function writeKeys(keys: StoredKeys): Promise<void> {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('OS credential encryption is unavailable. No key was saved.');
  await fs.mkdir(path.dirname(keyFile()), { recursive: true });
  await fs.writeFile(keyFile(), safeStorage.encryptString(JSON.stringify(keys)), { mode: 0o600 });
}
function runCli(command: string, args: string[], cwd?: string, timeoutMs = 15000) {
  return new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true, shell: false });
    let stdout = ''; let stderr = '';
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout?.on('data', (chunk: Buffer) => { stdout += chunk.toString(); });
    child.stderr?.on('data', (chunk: Buffer) => { stderr += chunk.toString(); });
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('close', code => { clearTimeout(timer); resolve({ code, stdout, stderr }); });
  });
}
function launchLogin(command: string, args: string[]) {
  return new Promise<{ started: boolean; message: string }>(resolve => {
    const child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: false, shell: false });
    child.once('error', error => resolve({ started: false, message: error.message }));
    child.once('spawn', () => { child.unref(); resolve({ started: true, message: 'Provider login flow opened.' }); });
  });
}
async function cliAvailable(command: string) {
  try { return (await runCli(command, ['--version'], undefined, 5000)).code === 0; }
  catch { return false; }
}
async function cliStatus(command: string, args: string[]) {
  try { return (await runCli(command, args, undefined, 7000)).code === 0; }
  catch { return false; }
}
function validateMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 30) throw new Error('Chat history must contain 1–30 messages.');
  return value.map((entry) => {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid chat message.');
    const item = entry as Record<string, unknown>;
    if (!['user', 'assistant'].includes(String(item.role)) || typeof item.content !== 'string') throw new Error('Invalid chat message.');
    return { role: item.role as ChatMessage['role'], content: item.content.slice(0, 12000) };
  });
}
async function chat(provider: Provider, messages: ChatMessage[]) {
  const key = (await readKeys())[provider];
  if (!key) throw new Error('Connect this provider in Settings first.');
  if (provider === 'claude') {
    const result = await new Anthropic({ apiKey: key }).messages.create({
      model: 'claude-sonnet-4-5', max_tokens: 1800,
      system: 'You are NEXUS AI, a helpful software development assistant. Be clear and practical.',
      messages
    });
    return result.content.filter(part => part.type === 'text').map(part => part.text).join('\n');
  }
  const result = await new OpenAI({ apiKey: key }).responses.create({
    model: 'gpt-4.1',
    instructions: 'You are NEXUS AI, a helpful software development assistant. Be clear and practical.',
    input: messages.map(message => ({ role: message.role, content: message.content }))
  });
  return result.output_text || 'No response returned.';
}
async function runAntigravity(workspace: string, prompt: string) {
  const folder = path.resolve(workspace);
  if (!(await fs.stat(folder)).isDirectory()) throw new Error('Choose a valid project folder.');
  if (!prompt.trim() || prompt.length > 10000) throw new Error('Enter a valid task prompt.');
  const result = await runCli('agy', ['-p', prompt, '--output-format', 'json', '--sandbox', '--print-timeout', '10m'], folder, 11 * 60 * 1000);
  if (result.code !== 0) throw new Error(result.stderr || 'Antigravity task did not complete.');
  try {
    const parsed = JSON.parse(result.stdout) as { status?: string; response?: string; error?: string };
    if (parsed.status && parsed.status !== 'SUCCESS') throw new Error(parsed.error || 'Antigravity task failed.');
    return parsed.response || result.stdout;
  } catch (error) {
    if (error instanceof SyntaxError) return result.stdout;
    throw error;
  }
}
let selectedWorkspace: string | null = null;

async function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1000, minHeight: 700,
    backgroundColor: '#090d18', title: 'NEXUS AI',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  if (app.isPackaged) await win.loadFile(path.join(__dirname, '../../dist/renderer/index.html'));
  else await win.loadURL('http://127.0.0.1:5173');
}

app.whenReady().then(async () => {
  ipcMain.handle('nexus:save-key', async (_event, provider: Provider, key: string) => {
    if (!['claude', 'openai'].includes(provider) || typeof key !== 'string' || key.trim().length < 10 || key.length > 500) throw new Error('Enter a valid API key.');
    const keys = await readKeys(); keys[provider] = key.trim(); await writeKeys(keys); return true;
  });
  ipcMain.handle('nexus:key-status', async () => {
    const keys = await readKeys();
    const [codexInstalled, codexConnected, antigravityInstalled, antigravityConnected] = await Promise.all([
      cliAvailable('codex'), cliStatus('codex', ['login', 'status']),
      cliAvailable('agy'), cliStatus('agy', ['login', '--status'])
    ]);
    return { claude: Boolean(keys.claude), openai: Boolean(keys.openai), codexInstalled, codexConnected, antigravityInstalled, antigravityConnected };
  });
  ipcMain.handle('nexus:login-codex', async () => {
    if (!(await cliAvailable('codex'))) { await shell.openExternal('https://developers.openai.com/codex/cli/'); return { started: false, message: 'Install the official Codex CLI, then try again.' }; }
    return launchLogin('codex', ['login']);
  });
  ipcMain.handle('nexus:login-antigravity', async () => {
    if (!(await cliAvailable('agy'))) { await shell.openExternal('https://antigravity.google/docs/install/'); return { started: false, message: 'Install the official Antigravity CLI, then try again.' }; }
    return launchLogin('agy', ['login']);
  });
  ipcMain.handle('nexus:choose-workspace', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
    if (result.canceled || !result.filePaths[0]) { selectedWorkspace = null; return null; }
    selectedWorkspace = await fs.realpath(result.filePaths[0]);
    return selectedWorkspace;
  });
  ipcMain.handle('nexus:chat', async (_event, provider: Provider, rawMessages: unknown) => {
    if (!['claude', 'openai'].includes(provider)) throw new Error('This provider uses its own official CLI workflow.');
    return chat(provider, validateMessages(rawMessages));
  });
  ipcMain.handle('nexus:antigravity-task', async (_event, workspace: string, prompt: string) => {
    if (typeof workspace !== 'string' || !path.isAbsolute(workspace) || typeof prompt !== 'string') throw new Error('Invalid workspace or prompt.');
    if (!selectedWorkspace || path.resolve(workspace) !== selectedWorkspace) throw new Error('Select this workspace using the folder picker before running an agent task.');
    return runAntigravity(selectedWorkspace, prompt);
  });
  ipcMain.handle('nexus:open-url', async (_event, url: string) => {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') throw new Error('Only HTTPS links can be opened.');
    await shell.openExternal(parsed.toString());
  });
  await createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) void createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
