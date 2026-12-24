# Architecture

NEXUS AI uses three application trust boundaries:
- **Main process:** provider API clients, encrypted credential storage, CLI subprocesses, and IPC validation.
- **Preload:** a narrow typed API exposed to the renderer.
- **Renderer:** React UI only, without Node.js or unrestricted filesystem access.
- **MCP server:** optional read-only workspace listing and file-reading tools.

## Provider boundaries
Claude and GPT use user-supplied API keys encrypted with Electron safeStorage. ChatGPT account login is delegated to the official Codex CLI. Google Antigravity login and agent tasks are delegated to its official CLI. Consumer plan entitlements and developer API billing are distinct.

## Security
Keep context isolation enabled and Node integration disabled. Validate IPC arguments. Use spawn argument arrays instead of shell interpolation. Require explicit workspace selection for local agent tasks. Never extract CLI credentials or bypass provider permission settings.
