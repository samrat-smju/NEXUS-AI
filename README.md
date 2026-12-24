# NEXUS AI

A Windows-first Electron desktop workspace for AI-assisted software development, now with a voice-input preview.

## Voice assistant

Use the microphone in the workspace composer to dictate commands in English (US), Bangla (Bangladesh), or English (India). NEXUS AI can optionally speak provider responses aloud. Transcript review is the default; enable Auto-send voice only when you are comfortable sending recognized speech directly to the selected provider.

Voice input is a hands-free input method, not unrestricted Windows control. It uses the currently selected provider and inherits existing sandbox and workspace limits. Speech recognition availability depends on the Electron/Windows runtime and may require an online speech service. See [Voice Assistant documentation](docs/VOICE_ASSISTANT.md) for setup, privacy notes, and limitations.

## Clone and run

~~~powershell
git clone https://github.com/samrat-smju/NEXUS-AI.git
cd NEXUS-AI
npm install
npm run dev
~~~

## Build and verify

~~~powershell
npm run verify
npm run audit
npm run build
~~~

- `npm run verify` runs TypeScript checks, compiles Electron and MCP code, builds the renderer, runs security unit tests, and checks dependencies for high/critical npm advisories.
- `npm run build` additionally packages the desktop app. GitHub Actions builds the Windows installer and uploads it as a workflow artifact.

## Requirements

- Node.js 22.13 or later (Node.js 24 recommended).
- npm 10 or later.
- Windows 10/11 for the NSIS installer.

## Provider connections

Open Settings in NEXUS AI:

- **Claude API:** enter an Anthropic API key.
- **GPT API:** enter an OpenAI Platform API key. This is separate from ChatGPT plan access and is billed independently.
- **ChatGPT / Codex:** install the official Codex CLI, click Connect ChatGPT, and complete its browser sign-in. NEXUS AI uses Codex CLI execution with a read-only sandbox for project questions.
- **Google Antigravity:** install the official Antigravity CLI and click Connect Google account. NEXUS AI uses the official CLI with the sandbox flag for selected-workspace tasks.

NEXUS AI never asks for provider passwords or reads browser profiles/private CLI credentials. Codex and Antigravity sessions remain managed by their official tools.

## MCP for Claude Code

Build the MCP server once:

~~~powershell
npm run build:mcp
~~~

The repository's .mcp.json configures a local read-only workspace server with workspace summary, safe folder listing, and bounded text-file reading. It rejects traversal, symlink escapes, environment files, source-control metadata, dependency directories, and generated output.

After building it, Claude Code can discover the configured nexus-workspace server when you open this project.

## Claude Code verification

This repository includes CLAUDE.md and the /verify custom command.

~~~text
/verify
~~~

Or run the same checks directly:

~~~powershell
npm run verify
git diff --check
git status --short
~~~

Claude's report should distinguish automated checks from a live Windows install, provider account sign-in, and API calls.

## Git workflow

~~~powershell
git switch main
git pull --ff-only origin main
git switch -c feature/your-change
git add .
git commit -m "Describe your change"
git push -u origin feature/your-change
~~~

Open a pull request targeting main. Do not force-push to the main branch. Never commit API keys, .env files, tokens, local credential stores, node_modules, or build output.

## Current limitations

The Windows packager currently uses Electron Builder 27.0.0-alpha.18 to obtain patched archive/build dependencies. This is a prerelease toolchain and is covered by the Windows installer CI job.

This is a functional starter desktop application, not a finished autonomous multi-agent platform. Claude Sonnet 5.6 / GPT-6.3 Astra API chat, Codex read-only task execution, Antigravity sandboxed one-shot tasks, voice input preview, and the read-only MCP server are included. Conversation persistence, multi-agent coordination, write-capable Codex tasks with an approval UI, installer signing/updates, and full live provider tests remain future work.
