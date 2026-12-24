import { contextBridge, ipcRenderer } from 'electron';
type Provider = 'claude' | 'openai';
type Message = { role: 'user' | 'assistant'; content: string };

contextBridge.exposeInMainWorld('nexus', {
  saveKey: (provider: Provider, key: string) => ipcRenderer.invoke('nexus:save-key', provider, key),
  keyStatus: () => ipcRenderer.invoke('nexus:key-status'),
  loginCodex: () => ipcRenderer.invoke('nexus:login-codex'),
  loginAntigravity: () => ipcRenderer.invoke('nexus:login-antigravity'),
  chooseWorkspace: () => ipcRenderer.invoke('nexus:choose-workspace'),
  chat: (provider: Provider, messages: Message[]) => ipcRenderer.invoke('nexus:chat', provider, messages),
  codexTask: (workspace: string, prompt: string) => ipcRenderer.invoke('nexus:codex-task', workspace, prompt),
  antigravityTask: (workspace: string, prompt: string) => ipcRenderer.invoke('nexus:antigravity-task', workspace, prompt),
  openUrl: (url: string) => ipcRenderer.invoke('nexus:open-url', url),
  runLocalCommand: (command: string) => ipcRenderer.invoke('nexus:local-command', command)
});
