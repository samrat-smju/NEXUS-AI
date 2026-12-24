# Architecture

## Process model

NEXUS AI uses Electron with a strict separation between the privileged main process, the preload bridge, and the renderer UI.

- **Main:** provider adapters, workspace operations, process launching, credential storage, and IPC validation.
- **Preload:** a narrow, typed API exposed to the renderer.
- **Renderer:** React interface only; no direct Node.js or unrestricted filesystem access.
- **MCP server:** a separate process exposing explicitly scoped, read-only workspace tools.

## Provider boundaries

Provider connections are separate adapters. API-key access, ChatGPT/Codex account authorization, Claude access, and Antigravity CLI login are distinct. Each adapter must use documented, supported authentication. Do not infer API entitlements from a consumer subscription.

## Security principles

- Context isolation enabled and Node integration disabled.
- Validate all IPC messages.
- Minimize filesystem scope and require explicit consent for writes.
- Avoid shell interpolation; pass process arguments as arrays.
- Never log credentials.
- Keep secrets out of source control.
