import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('nexus', {
  platform: process.platform,
  saveCredential: (provider: 'claude'|'openai', value: string) => ipcRenderer.invoke('nexus:credential:save', provider, value),
  credentialStatus: () => ipcRenderer.invoke('nexus:credential:status'),
  chooseWorkspace: () => ipcRenderer.invoke('nexus:workspace:choose'),
  antigravityLogin: () => ipcRenderer.invoke('nexus:antigravity:login'),
  antigravityStatus: () => ipcRenderer.invoke('nexus:antigravity:status'),
  antigravityRun: (workspace: string, prompt: string) => ipcRenderer.invoke('nexus:antigravity:run', workspace, prompt),
  openExternal: (url: string) => ipcRenderer.invoke('nexus:open:external', url)
});
