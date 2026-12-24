import { useEffect, useRef, useState } from 'react';
import { Activity, Bot, BrainCircuit, Check, ChevronDown, Code2, FolderOpen, LogIn, Mic, MicOff, Plus, Send, Settings, ShieldCheck, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { createVoiceRecognition, speakText, stopSpeaking, type VoiceLanguage, type VoiceRecognition } from './voice';

type Provider = 'claude' | 'openai' | 'codex' | 'antigravity';
type Message = { role: 'user' | 'assistant'; content: string };
type Status = { claude: boolean; openai: boolean; codexInstalled: boolean; codexConnected: boolean; antigravityInstalled: boolean; antigravityConnected: boolean };
const empty: Status = {claude:false,openai:false,codexInstalled:false,codexConnected:false,antigravityInstalled:false,antigravityConnected:false};
const names: Record<Provider,string> = {claude:'Claude API',openai:'GPT API',codex:'ChatGPT / Codex',antigravity:'Antigravity agent'};

export default function App() {
  const [page,setPage]=useState<'workspace'|'settings'>('workspace');
  const [provider,setProvider]=useState<Provider>('claude');
  const [messages,setMessages]=useState<Message[]>([{role:'assistant',content:'Welcome to NEXUS AI. Connect a provider in Settings, choose a project folder, and tell me what you want to build. You can also use the microphone to speak your request.'}]);
  const [prompt,setPrompt]=useState('');
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState<Status>(empty);
  const [claudeKey,setClaudeKey]=useState('');
  const [openaiKey,setOpenaiKey]=useState('');
  const [workspace,setWorkspace]=useState<string|null>(null);
  const [notice,setNotice]=useState('');
  const [voiceLanguage,setVoiceLanguage]=useState<VoiceLanguage>('en-US');
  const [voiceAutoSend,setVoiceAutoSend]=useState(false);
  const [speakReplies,setSpeakReplies]=useState(true);
  const [listening,setListening]=useState(false);
  const [voiceStatus,setVoiceStatus]=useState('Voice ready');
  const recognition=useRef<VoiceRecognition|null>(null);
  const bottom=useRef<HTMLDivElement>(null);

  async function refresh(){try{setStatus(await window.nexus.keyStatus());}catch{setStatus(empty);}}
  useEffect(()=>{void refresh();},[]);
  useEffect(()=>{bottom.current?.scrollIntoView({behavior:'smooth'});},[messages,busy]);
  useEffect(()=>()=>{recognition.current?.abort();stopSpeaking();},[]);

  async function save(kind:'claude'|'openai',key:string){
    try{await window.nexus.saveKey(kind,key);if(kind==='claude')setClaudeKey('');else setOpenaiKey('');setNotice(names[kind]+' key saved securely.');await refresh();}
    catch(e){setNotice(e instanceof Error?e.message:'Could not save key.');}
  }
  async function login(kind:'codex'|'antigravity'){
    try{const result=kind==='codex'?await window.nexus.loginCodex():await window.nexus.loginAntigravity();setNotice(result.message);await refresh();}
    catch(e){setNotice(e instanceof Error?e.message:'Could not start login.');}
  }
  async function chooseFolder(){const folder=await window.nexus.chooseWorkspace();if(folder){setWorkspace(folder);setNotice('Project folder selected.');}}

  async function send(valueOverride?:string){
    const value=(valueOverride??prompt).trim();if(!value||busy)return;
    const next=[...messages,{role:'user' as const,content:value}];setMessages(next);setPrompt('');setBusy(true);
    try{
      const local=await window.nexus.runLocalCommand(value);
      if(local.handled){
        setMessages([...next,{role:'assistant',content:local.message}]);
        if(speakReplies)speakText(local.message,voiceLanguage);
        return;
      }
      let answer:string;
      if(provider==='codex'){if(!workspace)throw new Error('Choose a project folder before using Codex.');answer=await window.nexus.codexTask(workspace,value);}
      else if(provider==='antigravity'){if(!workspace)throw new Error('Choose a project folder before using Antigravity.');answer=await window.nexus.antigravityTask(workspace,value);}
      else answer=await window.nexus.chat(provider,next);
      setMessages([...next,{role:'assistant',content:answer}]);
      if(speakReplies)speakText(answer,voiceLanguage);
    }catch(e){
      const message='Connection error: '+(e instanceof Error?e.message:'Unknown error');
      setMessages([...next,{role:'assistant',content:message}]);
      if(speakReplies)speakText(message,voiceLanguage);
    }finally{setBusy(false);}
  }

  function toggleListening(){
    if(listening){recognition.current?.stop();return;}
    stopSpeaking();
    const next=createVoiceRecognition(voiceLanguage,{
      onStart:()=>{setListening(true);setVoiceStatus('Listening… speak now');},
      onEnd:()=>{setListening(false);setVoiceStatus('Voice ready');},
      onError:(message)=>{setListening(false);setVoiceStatus(message);setNotice(message);},
      onTranscript:(transcript,isFinal)=>{
        setVoiceStatus(isFinal?'Command captured':('Hearing: '+transcript));
        if(isFinal){
          setPrompt((current)=>current.trim()?current.trim()+' '+transcript:transcript);
          if(voiceAutoSend)void send(transcript);
        }
      }
    });
    if(!next){
      const message='Speech recognition is not available in this Electron runtime. Try updating NEXUS AI and check that Windows has a working microphone.';
      setVoiceStatus(message);setNotice(message);return;
    }
    recognition.current=next;
    try{next.start();}
    catch(e){setListening(false);setVoiceStatus('Could not start microphone.');setNotice(e instanceof Error?e.message:'Could not start voice recognition.');}
  }

  const connected=(p:Provider)=>p==='claude'?status.claude:p==='openai'?status.openai:p==='codex'?status.codexConnected:status.antigravityConnected;
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><BrainCircuit size={23}/></div><div><b>NEXUS<span> AI</span></b><small>DEVELOPMENT STUDIO</small></div></div>
      <button className={'nav-item '+(page==='workspace'?'active':'')} onClick={()=>setPage('workspace')}><Bot size={17}/> Workspace</button>
      <button className={'nav-item '+(page==='settings'?'active':'')} onClick={()=>setPage('settings')}><Settings size={17}/> Settings</button>
      <div className="side-label">WORKSPACE</div>
      <div className="project-row"><div className="project-icon"><Code2 size={16}/></div><div><b>My development space</b><small>{workspace?'Folder selected':'No folder selected'}</small></div></div>
      <button className="new-project" onClick={()=>{setMessages([{role:'assistant',content:'New conversation started. What are we building today?'}]);setPage('workspace');}}><Plus size={16}/> New conversation</button>
      <div className="side-bottom"><div className="connection-card"><div className="connection-title"><span className="live-dot"/> PROVIDERS</div>
        {(['claude','openai','codex','antigravity'] as Provider[]).map(p=><div className="provider-line" key={p}><span>{names[p]}</span><span className={connected(p)?'connected':''}>{connected(p)?'Connected':'Not connected'}</span></div>)}
      </div><div className="version"><ShieldCheck size={14}/> Credentials stored securely</div></div>
    </aside>
    <main className="main">
      <header><div><div className="eyebrow">AUTONOMOUS DEVELOPMENT PLATFORM</div><h1>{page==='workspace'?'Your AI workspace':'Connect your providers'}</h1></div><button className="refresh" onClick={()=>void refresh()}><Activity size={15}/> Refresh status</button></header>
      {notice&&<div className="notice"><Check size={15}/>{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      {page==='workspace'?<>
        <section className="hero"><div><span className="pill"><span/> READY TO BUILD</span><h2>Think bigger.<br/><em>Build smarter.</em></h2><p>Bring Claude, GPT, ChatGPT-powered Codex, and Google Antigravity into one focused desktop workspace. Speak your task, review the transcript, and send it to your selected provider.</p><button className="primary" onClick={()=>setPage('settings')}>Connect AI providers <ChevronDown size={15}/></button></div><div className="hero-art"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="hero-core"><BrainCircuit size={66}/></div><Sparkles className="spark spark-a"/><Sparkles className="spark spark-b"/></div></section>
        <div className="section-head"><div><div className="eyebrow">YOUR ECOSYSTEM</div><h2>AI providers</h2></div><button className="link-btn" onClick={()=>setPage('settings')}>Manage connections →</button></div>
        <div className="provider-grid">{(['claude','openai','codex','antigravity'] as Provider[]).map(p=><button className="provider-card" key={p} onClick={()=>{setProvider(p);setPage('settings');}}><div className={'provider-logo '+p}>{p==='claude'?'◈':p==='openai'?'✳':p==='codex'?'◎':'✦'}</div><div className="provider-info"><b>{names[p]}</b><small>{p==='claude'?'Anthropic API':p==='openai'?'OpenAI Platform API':p==='codex'?'ChatGPT account · read-only workspace':'Google native CLI'}</small></div><span className={connected(p)?'status on':'status'}>{connected(p)?'Connected':'Connect'}</span></button>)}</div>
        <div className="section-head"><div><div className="eyebrow">PROJECT SPACE</div><h2>Active workspace</h2></div></div>
        <div className="workspace-card"><FolderOpen size={22}/><div><b>{workspace||'No project folder selected'}</b><small>Choose a folder for local agent workflows.</small></div><button className="secondary" onClick={()=>void chooseFolder()}>Browse folder</button></div>
        <div className="section-head"><div><div className="eyebrow">WORK WITH YOUR PROVIDER</div><h2>Development chat</h2></div><select className="model-select" value={provider} onChange={e=>setProvider(e.target.value as Provider)}><option value="claude">Claude API</option><option value="openai">GPT API key</option><option value="codex">ChatGPT / Codex</option><option value="antigravity">Antigravity agent</option></select></div>
        <section className="chat-card"><div className="messages">{messages.map((m,i)=><div className={'message '+m.role} key={i}><div className="message-icon">{m.role==='assistant'?<BrainCircuit size={17}/>:'Y'}</div><div className="message-content"><b>{m.role==='assistant'?'NEXUS AI · '+names[provider]:'You'}</b><p>{m.content}</p></div></div>)}{busy&&<div className="message assistant"><div className="message-icon"><BrainCircuit size={17}/></div><div className="message-content"><b>NEXUS AI</b><p className="typing">Working on it…</p></div></div>}<div ref={bottom}/></div>
          <div className="composer">
            <div className="voice-controls">
              <button className={'mic-btn '+(listening?'listening':'')} onClick={toggleListening} disabled={busy} title={listening?'Stop listening':'Start voice command'}>{listening?<MicOff size={15}/>:<Mic size={15}/>} {listening?'Stop listening':'Speak command'}</button>
              <select aria-label="Voice language" className="voice-language" value={voiceLanguage} onChange={e=>setVoiceLanguage(e.target.value as VoiceLanguage)} disabled={listening}>
                <option value="en-US">English (US)</option><option value="bn-BD">Bangla (Bangladesh)</option><option value="en-IN">English (India)</option>
              </select>
              <label className="voice-option"><input type="checkbox" checked={voiceAutoSend} onChange={e=>setVoiceAutoSend(e.target.checked)}/> Auto-send voice</label>
              <label className="voice-option"><input type="checkbox" checked={speakReplies} onChange={e=>setSpeakReplies(e.target.checked)}/> <Volume2 size={13}/> Speak replies</label>
              <button className="voice-stop" onClick={stopSpeaking} title="Stop spoken reply"><VolumeX size={14}/></button>
            </div>
            <div className="voice-status" aria-live="polite">{voiceStatus}</div>
            <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void send();}}} placeholder="Type or speak what you want NEXUS AI to do…" rows={2}/>
            <div className="composer-foot"><span>Local shortcuts: open Notepad, Calculator, VS Code, Downloads, workspace, or search the web.</span><button className="send-btn" disabled={busy||!prompt.trim()} onClick={()=>void send()}><Send size={15}/> Send</button></div>
          </div>
        </section>
      </>:<section className="settings-page">
        <div className="page-heading"><div className="eyebrow"><Settings size={13}/> CONFIGURATION</div><h2>Provider connections</h2><p>Connect accounts and choose a local project folder. API keys are encrypted using Electron safeStorage.</p></div>
        <div className="settings-card"><div className="settings-card-head"><div className="provider-logo codex">◎</div><div><h3>ChatGPT account</h3><p>Sign in with ChatGPT through the official Codex CLI</p></div><span className={status.codexConnected?'status on':'status'}>{status.codexConnected?'Connected':status.codexInstalled?'Installed · Sign in':'CLI not found'}</span></div><button className="primary" onClick={()=>void login('codex')}><LogIn size={15}/> Connect ChatGPT account</button><small className="hint">Codex login is handled by the official CLI. Workspace prompts run in read-only sandbox mode. ChatGPT plan access and API billing are separate.</small><a className="doc-link" href="https://developers.openai.com/codex/cli/" target="_blank" rel="noreferrer">Codex CLI installation guide</a></div>
        <div className="settings-card"><div className="settings-card-head"><div className="provider-logo antigravity">✦</div><div><h3>Google Antigravity</h3><p>Native Google account login and agent execution</p></div><span className={status.antigravityConnected?'status on':'status'}>{status.antigravityConnected?'Connected':status.antigravityInstalled?'Installed · Sign in':'CLI not found'}</span></div><button className="primary" onClick={()=>void login('antigravity')}><LogIn size={15}/> Connect Google account</button><small className="hint">NEXUS launches the official Antigravity login flow and leaves credentials in that runtime.</small><a className="doc-link" href="https://antigravity.google/docs/install/" target="_blank" rel="noreferrer">Antigravity installation guide</a></div>
        <div className="settings-card"><div className="settings-card-head"><div className="provider-logo claude">◈</div><div><h3>Anthropic Claude API</h3><p>Claude models · API key</p></div><span className={status.claude?'status on':'status'}>{status.claude?'Connected':'Not connected'}</span></div><label>Anthropic API key</label><input type="password" value={claudeKey} onChange={e=>setClaudeKey(e.target.value)} placeholder="sk-ant-…" autoComplete="off"/><button className="primary" disabled={!claudeKey.trim()} onClick={()=>void save('claude',claudeKey)}>Save Claude key <Check size={15}/></button></div>
        <div className="settings-card"><div className="settings-card-head"><div className="provider-logo openai">✳</div><div><h3>OpenAI Platform API</h3><p>GPT models · API key</p></div><span className={status.openai?'status on':'status'}>{status.openai?'Connected':'Not connected'}</span></div><label>OpenAI API key</label><input type="password" value={openaiKey} onChange={e=>setOpenaiKey(e.target.value)} placeholder="sk-…" autoComplete="off"/><button className="primary" disabled={!openaiKey.trim()} onClick={()=>void save('openai',openaiKey)}>Save OpenAI API key <Check size={15}/></button><small className="hint">This is separate from ChatGPT account login. API usage may incur separate charges.</small></div>
        <div className="settings-card voice-settings"><div className="settings-card-head"><div className="provider-logo codex"><Mic size={18}/></div><div><h3>Voice assistant</h3><p>Speech input and spoken replies are handled locally by the desktop renderer.</p></div></div><p className="hint">Choose English (US), Bangla (Bangladesh), or English (India) in the workspace composer. Speech recognition availability depends on the Electron/Windows speech service and internet connection. Auto-send is off by default so you can review transcripts before sending them.</p></div>
        <div className="security-note"><ShieldCheck size={18}/><div><b>Private by design</b><p>NEXUS AI never asks for provider passwords or reads browser profiles. API keys use OS-protected encryption; CLI credentials remain under provider control. Voice transcripts are sent only when you choose Send or enable Auto-send.</p></div></div>
      </section>}
      <footer><Activity size={13}/> NEXUS AI v0.4.0 <span>•</span> Voice input enabled <span>•</span> Local credentials encrypted</footer>
    </main>
  </div>;
}
