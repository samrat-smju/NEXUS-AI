import {
  app, BrowserWindow, dialog, ipcMain, safeStorage, session, shell,
  type IpcMainInvokeEvent
} from 'electron';
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { spawn } from 'cross-spawn';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { isPathInside, isSafeExternalUrl, isTrustedRendererUrl } from './security';

type Provider = 'claude' | 'openai';
type ChatMessage = { role: 'user' | 'assistant'; content: string };
type StoredKeys = Partial<Record<Provider, string>>;
type CliResult = { code: number | null; stdout: string; stderr: string };

const MAX_CLI_OUTPUT = 2 * 1024 * 1024;
const keyFile = () => path.join(app.getPath('userData'), 'provider-keys.enc');
let selectedWorkspace: string | null = null;

async function readKeys(): Promise<StoredKeys> {
  try {
    if (!safeStorage.isEncryptionAvailable()) return {};
    const encrypted = await fs.readFile(keyFile());
    return JSON.parse(safeStorage.decryptString(encrypted)) as StoredKeys;
  } catch {
    return {};
  }
}

async function writeKeys(keys: StoredKeys): Promise<void> {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('OS credential encryption is unavailable. No key was saved.');
  await fs.mkdir(path.dirname(keyFile()), { recursive: true });
  await fs.writeFile(keyFile(), safeStorage.encryptString(JSON.stringify(keys)), { mode: 0o600 });
}

function runCli(command: string, args: string[], cwd?: string, timeoutMs = 15000): Promise<CliResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let totalOutput = 0;
    let timedOut = false;
    let exceededOutputLimit = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    const collect = (target: 'stdout' | 'stderr', chunk: Buffer) => {
      totalOutput += chunk.length;
      if (totalOutput > MAX_CLI_OUTPUT) {
        exceededOutputLimit = true;
        child.kill();
        return;
      }
      if (target === 'stdout') stdout += chunk.toString('utf8');
      else stderr += chunk.toString('utf8');
    };

    child.stdout?.on('data', (chunk: Buffer) => collect('stdout', chunk));
    child.stderr?.on('data', (chunk: Buffer) => collect('stderr', chunk));
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(new Error('Could not launch ' + command + ': ' + error.message));
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      if (timedOut) reject(new Error(command + ' timed out after ' + Math.round(timeoutMs / 1000) + ' seconds.'));
      else if (exceededOutputLimit) reject(new Error(command + ' exceeded the 2 MB output limit.'));
      else resolve({ code, stdout, stderr });
    });
  });
}

function launchLogin(command: string, args: string[]): Promise<{ started: boolean; message: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: false });
    child.once('error', (error) => resolve({ started: false, message: 'Could not launch ' + command + ': ' + error.message }));
    child.once('spawn', () => {
      child.unref();
      resolve({ started: true, message: 'The official provider sign-in flow was opened. Complete it in your browser if prompted.' });
    });
  });
}

async function cliAvailable(command: string): Promise<boolean> {
  try { return (await runCli(command, ['--version'], undefined, 7000)).code === 0; }
  catch { return false; }
}

async function cliStatus(command: string, args: string[]): Promise<boolean> {
  try { return (await runCli(command, args, undefined, 7000)).code === 0; }
  catch { return false; }
}

function validateMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 30) throw new Error('Chat history must contain between 1 and 30 messages.');
  let totalLength = 0;
  return value.map((entry) => {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid chat message.');
    const item = entry as Record<string, unknown>;
    if (!['user', 'assistant'].includes(String(item.role)) || typeof item.content !== 'string') throw new Error('Invalid chat message.');
    if (item.content.length > 12000) throw new Error('A chat message is too long.');
    totalLength += item.content.length;
    if (totalLength > 60000) throw new Error('Chat history exceeds the 60,000 character limit.');
    return { role: item.role as ChatMessage['role'], content: item.content };
  });
}

async function chatWithProvider(provider: Provider, messages: ChatMessage[]): Promise<string> {
  const key = (await readKeys())[provider];
  if (!key) throw new Error('Connect this provider in Settings first.');
  if (provider === 'claude') {
    const result = await new Anthropic({ apiKey: key }).messages.create({
      model: 'claude-sonnet-5-6',
      max_tokens: 8192,
      system: 'You are NEXUS AI, a helpful software development assistant. Be clear and practical.',
      messages
    });
    return result.content.filter((part) => part.type === 'text').map((part) => part.text).join('\n');
  }
  const result = await new OpenAI({ apiKey: key }).responses.create({
    model: 'gpt-6.3-astra',
    instructions: 'You are NEXUS AI, a helpful software development assistant. Be clear and practical.',
    input: messages.map((message) => ({ role: message.role, content: message.content }))
  });
  return result.output_text || 'The provider returned an empty response.';
}

async function getSelectedWorkspace(requestedPath: string): Promise<string> {
  if (!selectedWorkspace || typeof requestedPath !== 'string' || !path.isAbsolute(requestedPath)) {
    throw new Error('Choose a project folder using the NEXUS AI folder picker first.');
  }
  if (path.resolve(requestedPath) !== selectedWorkspace) {
    throw new Error('The task path does not match the folder selected in NEXUS AI.');
  }
  const actual = await fs.realpath(selectedWorkspace);
  if (actual !== selectedWorkspace || !isPathInside(selectedWorkspace, actual)) {
    throw new Error('The selected workspace path changed. Select the folder again.');
  }
  if (!(await fs.stat(actual)).isDirectory()) throw new Error('The selected workspace is no longer a directory.');
  return actual;
}

async function runCodexTask(workspace: string, prompt: string): Promise<string> {
  const folder = await getSelectedWorkspace(workspace);
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 10000) throw new Error('Enter a task between 1 and 10,000 characters.');
  const result = await runCli(
    'codex',
    ['exec', '--sandbox', 'read-only', '--ask-for-approval', 'on-request', prompt],
    folder,
    3 * 60 * 1000
  );
  if (result.code !== 0) throw new Error(result.stderr.trim() || 'Codex did not complete the task.');
  return result.stdout.trim() || result.stderr.trim() || 'Codex returned an empty response.';
}

async function runAntigravityTask(workspace: string, prompt: string): Promise<string> {
  const folder = await getSelectedWorkspace(workspace);
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 10000) throw new Error('Enter a task between 1 and 10,000 characters.');
  const result = await runCli(
    'agy',
    ['-p', prompt, '--output-format', 'json', '--sandbox', '--print-timeout', '10m'],
    folder,
    11 * 60 * 1000
  );
  if (result.code !== 0) throw new Error(result.stderr.trim() || 'Antigravity did not complete the task.');
  try {
    const parsed = JSON.parse(result.stdout) as { status?: string; response?: string; error?: string };
    if (parsed.status && parsed.status !== 'SUCCESS') throw new Error(parsed.error || 'Antigravity reported an unsuccessful task.');
    return parsed.response || result.stdout.trim() || 'Antigravity returned an empty response.';
  } catch (error) {
    if (error instanceof SyntaxError) return result.stdout.trim() || 'Antigravity returned an empty response.';
    throw error;
  }
}

async function launchDesktopApp(executable: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executable, [], { detached: true, stdio: 'ignore', windowsHide: false });
    child.once('error', (error) => reject(new Error('Could not open ' + executable + ': ' + error.message)));
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}

async function handleLocalVoiceCommand(rawCommand: unknown): Promise<{ handled: boolean; message: string }> {
  if (typeof rawCommand !== 'string') {
    throw new Error('Invalid local command request.');
  }
  // The local shortcut parser should never block a regular long-form AI prompt.
  if (!rawCommand.trim() || rawCommand.length > 1200) {
    return { handled: false, message: '' };
  }
  const command = rawCommand.trim().toLowerCase().replace(/[.!?]+$/g, '').replace(/^(hey\s+)?nexus[,\s:]+/, '').replace(/\s+/g, ' ').replace(/\bplease\b/g, '').trim();
  const apps: Record<string, { executable: string; label: string }> = {
    'notepad': { executable: 'notepad.exe', label: 'Notepad' },
    'calculator': { executable: 'calc.exe', label: 'Calculator' },
    'calc': { executable: 'calc.exe', label: 'Calculator' },
    'file explorer': { executable: 'explorer.exe', label: 'File Explorer' },
    'explorer': { executable: 'explorer.exe', label: 'File Explorer' },
    'vs code': { executable: 'code', label: 'Visual Studio Code' },
    'visual studio code': { executable: 'code', label: 'Visual Studio Code' },
    'edge': { executable: 'msedge', label: 'Microsoft Edge' },
    'microsoft edge': { executable: 'msedge', label: 'Microsoft Edge' },
    'chrome': { executable: 'chrome', label: 'Google Chrome' },
    'google chrome': { executable: 'chrome', label: 'Google Chrome' }
  };
  const appMatch = command.match(/^open (notepad|calculator|calc|file explorer|explorer|vs code|visual studio code|edge|microsoft edge|chrome|google chrome)$/);
  if (appMatch) {
    const item = apps[appMatch[1]];
    await launchDesktopApp(item.executable);
    return { handled: true, message: 'Opened ' + item.label + '.' };
  }
  if (command === 'open downloads' || command === 'open my downloads folder') {
    const error = await shell.openPath(app.getPath('downloads'));
    if (error) throw new Error('Could not open Downloads: ' + error);
    return { handled: true, message: 'Opened your Downloads folder.' };
  }
  if (command === 'open workspace' || command === 'open project folder' || command === 'open my project folder') {
    if (!selectedWorkspace) throw new Error('Choose a project folder in NEXUS AI first.');
    const folder = await getSelectedWorkspace(selectedWorkspace);
    const error = await shell.openPath(folder);
    if (error) throw new Error('Could not open the selected workspace: ' + error);
    return { handled: true, message: 'Opened your selected project folder.' };
  }
  if (command === 'what time is it' || command === 'tell me the time') {
    return { handled: true, message: 'The current time is ' + new Date().toLocaleTimeString() + '.' };
  }
  const searchMatch = command.match(/^search (?:the web )?for (.+)$/);
  if (searchMatch) {
    const url = new URL('https://www.google.com/search');
    url.searchParams.set('q', searchMatch[1]);
    await shell.openExternal(url.toString());
    return { handled: true, message: 'Opened a web search for: ' + searchMatch[1] + '.' };
  }
  const websiteInput = rawCommand.trim().replace(/^(hey\s+)?nexus[,\s:]+/i, '').replace(/\s+please$/i, '');
  const websiteMatch = websiteInput.match(/^open website\s+(https?:\/\/\S+)$/i);
  if (websiteMatch) {
    let url: URL;
    try { url = new URL(websiteMatch[1]); } catch { throw new Error('That website address is not valid.'); }
    if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
      throw new Error('Only normal HTTP or HTTPS website addresses can be opened.');
    }
    await shell.openExternal(url.toString());
    return { handled: true, message: 'Opened ' + url.hostname + '.' };
  }
  return { handled: false, message: '' };
}

function assertTrustedSender(event: IpcMainInvokeEvent): void {
  const frame = event.senderFrame;
  if (!frame || frame !== event.sender.mainFrame || !isTrustedRendererUrl(frame.url, app.isPackaged, app.getAppPath())) {
    throw new Error('Blocked an IPC request from an untrusted renderer.');
  }
}

function registerIpcHandler(channel: string, handler: (...args: unknown[]) => unknown | Promise<unknown>): void {
  ipcMain.handle(channel, async (event, ...args: unknown[]) => {
    assertTrustedSender(event);
    return handler(...args);
  });
}

async function createWindow(): Promise<void> {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#090d18',
    title: 'NEXUS AI',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) void shell.openExternal(url).catch(() => undefined);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedRendererUrl(url, app.isPackaged, app.getAppPath())) event.preventDefault();
  });

  if (app.isPackaged) await win.loadFile(path.join(app.getAppPath(), 'dist', 'renderer', 'index.html'));
  else await win.loadURL('http://127.0.0.1:5173');
}

app.whenReady().then(async () => {
  // Grant microphone access only to NEXUS's trusted top-level renderer.
  // No other Electron permission is enabled by this handler.
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const trustedRenderer = isTrustedRendererUrl(
      webContents.getURL(),
      app.isPackaged,
      app.getAppPath()
    );
    callback(permission === 'media' && trustedRenderer);
  });
  registerIpcHandler('nexus:save-key', async (providerValue, keyValue) => {
    if (providerValue !== 'claude' && providerValue !== 'openai') throw new Error('Unsupported API provider.');
    if (typeof keyValue !== 'string' || keyValue.trim().length < 10 || keyValue.length > 500) throw new Error('Enter a valid provider API key.');
    const keys = await readKeys();
    keys[providerValue] = keyValue.trim();
    await writeKeys(keys);
    return true;
  });

  registerIpcHandler('nexus:key-status', async () => {
    const keys = await readKeys();
    const [codexInstalled, codexConnected, antigravityInstalled, antigravityConnected] = await Promise.all([
      cliAvailable('codex'), cliStatus('codex', ['login', 'status']),
      cliAvailable('agy'), cliStatus('agy', ['login', '--status'])
    ]);
    return { claude: Boolean(keys.claude), openai: Boolean(keys.openai), codexInstalled, codexConnected, antigravityInstalled, antigravityConnected };
  });

  registerIpcHandler('nexus:login-codex', async () => {
    if (!(await cliAvailable('codex'))) {
      await shell.openExternal('https://developers.openai.com/codex/cli/');
      return { started: false, message: 'Install the official Codex CLI, then try again.' };
    }
    return launchLogin('codex', ['login']);
  });

  registerIpcHandler('nexus:login-antigravity', async () => {
    if (!(await cliAvailable('agy'))) {
      await shell.openExternal('https://antigravity.google/docs/install/');
      return { started: false, message: 'Install the official Antigravity CLI, then try again.' };
    }
    return launchLogin('agy', ['login']);
  });

  registerIpcHandler('nexus:choose-workspace', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
    if (result.canceled || !result.filePaths[0]) return selectedWorkspace;
    const chosen = await fs.realpath(result.filePaths[0]);
    if (!(await fs.stat(chosen)).isDirectory()) throw new Error('Choose a directory.');
    selectedWorkspace = chosen;
    return chosen;
  });

  registerIpcHandler('nexus:chat', async (providerValue, rawMessages) => {
    if (providerValue !== 'claude' && providerValue !== 'openai') throw new Error('Choose Claude API or GPT API for API-key chat.');
    return chatWithProvider(providerValue, validateMessages(rawMessages));
  });

  registerIpcHandler('nexus:codex-task', async (workspace, prompt) => {
    if (typeof workspace !== 'string' || typeof prompt !== 'string') throw new Error('Invalid Codex task request.');
    return runCodexTask(workspace, prompt);
  });

  registerIpcHandler('nexus:antigravity-task', async (workspace, prompt) => {
    if (typeof workspace !== 'string' || typeof prompt !== 'string') throw new Error('Invalid Antigravity task request.');
    return runAntigravityTask(workspace, prompt);
  });

  registerIpcHandler('nexus:open-url', async (rawUrl) => {
    if (typeof rawUrl !== 'string' || !isSafeExternalUrl(rawUrl)) throw new Error('This URL is not on the approved provider documentation list.');
    await shell.openExternal(rawUrl);
  });

  registerIpcHandler('nexus:local-command', async (rawCommand) => handleLocalVoiceCommand(rawCommand));

  await createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) void createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
