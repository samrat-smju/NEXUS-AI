# NEXUS AI — Claude Code Instructions

## Project
NEXUS AI is a local-first Electron desktop workspace for software development.

## Read first
Read README.md, docs/ARCHITECTURE.md, and docs/ROADMAP.md before substantial changes.

## Security invariants
1. Keep contextIsolation enabled and nodeIntegration disabled.
2. Expose only narrow, typed IPC methods through src/preload.
3. Validate all IPC inputs in the Electron main process.
4. Never expose raw filesystem, shell, or Node.js APIs to the renderer.
5. Store provider API keys using Electron safeStorage; fail closed if encryption is unavailable.
6. Never log or commit API keys, OAuth tokens, or credentials.
7. Keep ChatGPT account authorization separate from OpenAI API-key billing.
8. Use the official Codex CLI for ChatGPT account login and the official Antigravity CLI for Google account login. Never scrape browser data or private credential stores.
9. Do not pass permission-bypass flags to agent CLIs.
10. Require an explicitly selected workspace before running local agent tasks.

## Development
- Keep provider adapters isolated from UI components.
- Use TypeScript strict mode.
- Use spawn with argument arrays, never shell interpolation.
- Add tests for security-sensitive code.
- Run npm run typecheck and npm run build before claiming a build is verified.
- Keep documentation accurate about implemented versus planned features.
