export {};
declare global {
  interface Window {
    nexus: {
      saveKey(provider: 'claude' | 'openai', key: string): Promise<boolean>;
      keyStatus(): Promise<{ claude: boolean; openai: boolean; codexInstalled: boolean; codexConnected: boolean; antigravityInstalled: boolean; antigravityConnected: boolean }>;
      loginCodex(): Promise<{ started: boolean; message: string }>;
      loginAntigravity(): Promise<{ started: boolean; message: string }>;
      chooseWorkspace(): Promise<string | null>;
      chat(provider: 'claude' | 'openai', messages: { role: 'user' | 'assistant'; content: string }[]): Promise<string>;
      codexTask(workspace: string, prompt: string): Promise<string>;
      antigravityTask(workspace: string, prompt: string): Promise<string>;
      openUrl(url: string): Promise<void>;
      runLocalCommand(command: string): Promise<{ handled: boolean; message: string }>;
    };
  }
}
