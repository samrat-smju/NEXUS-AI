# Roadmap

## Implemented foundation
- [x] Electron, React, TypeScript desktop application
- [x] Claude and GPT API chat adapters
- [x] Encrypted local API-key storage
- [x] Codex CLI login and read-only workspace execution
- [x] Antigravity CLI login and sandboxed one-shot workspace execution
- [x] Native project-folder selection and revalidation
- [x] Electron sender, navigation, popup, and CSP protections
- [x] Read-only MCP workspace tools with traversal/symlink guards
- [x] Claude Code instructions and /verify command
- [x] Linux CI checks, security tests, dependency audit gate, and Windows installer build workflow
- [ ] Replace Electron Builder 27 prerelease with a stable patched v27 release when available
- [ ] Add Authenticode signing and signed update manifests before enabling automatic updates

## Remaining work
- [ ] Streaming responses and conversation persistence
- [ ] Provider model discovery and health checks
- [ ] Renderer UI for Codex approval / workspace-write mode
- [ ] User-reviewed file diff and patch apply workflow
- [ ] Multi-agent planner, coder, reviewer, and tester
- [ ] Git branch, diff, commit, and push workflow
- [ ] Installer signing, update mechanism, and release publishing
- [ ] Manual end-to-end tests for provider accounts and APIs
