# NEXUS AI

NEXUS AI is a Windows-first Electron desktop workspace for AI-assisted software development.

## Included
- Electron + React + TypeScript desktop app.
- Claude and GPT API-key chat; keys encrypted using Electron safeStorage.
- ChatGPT account login launcher through the official Codex CLI.
- Google Antigravity login and workspace task delegation through its official CLI.
- User-selected project workspace.
- Claude Code and general AI-agent instructions.
- Read-only workspace MCP server starter.
- GitHub Actions type-check workflow.

## Requirements
- Node.js 20+ and npm.
- Windows 10/11, macOS, or Linux.
- Install the official Codex CLI and/or Antigravity CLI for those account-based workflows.

## Run locally
~~~powershell
npm install
npm run dev
~~~

## Build the Windows installer
~~~powershell
npm run build
~~~

## Provider setup
Open Settings in NEXUS AI:
- **Claude API:** enter an Anthropic API key.
- **GPT API:** enter an OpenAI Platform API key. This is billed separately from ChatGPT subscriptions.
- **ChatGPT account:** install the official Codex CLI, choose Connect ChatGPT, and complete its login.
- **Google Antigravity:** install its official CLI and choose Connect Google account.

NEXUS AI does not ask for provider passwords, inspect browser profiles, or copy private CLI tokens. Provider CLI sessions remain managed by their respective tools and the operating system.

## Security
The renderer has no Node integration and uses a narrow preload bridge. Credentials are encrypted with Electron safeStorage; key saving fails closed if encryption is unavailable. CLI processes are launched with argument arrays. Agent tasks require a user-selected workspace and do not use permission-bypass flags.

## Current scope
This is a starter desktop application. Claude/GPT API chat, account login launchers, and Antigravity workspace task delegation are included. Full multi-agent orchestration, extensive Git automation, streaming polish, installer signing, and end-to-end Windows testing remain on the roadmap.
