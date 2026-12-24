export {};
declare global {
  interface Window {
    nexus: {
      platform: string;
      saveCredential(provider:'claude'|'openai',value:string):Promise<boolean>;
      credentialStatus():Promise<{claude:boolean;openai:boolean}>;
      chooseWorkspace():Promise<string|null>;
      antigravityLogin():Promise<{success:boolean;output:string}>;
      antigravityStatus():Promise<{connected:boolean;output:string}>;
      antigravityRun(workspace:string,prompt:string):Promise<{stdout:string;stderr:string;code:number|null}>;
      openExternal(url:string):Promise<void>;
    };
  }
}
