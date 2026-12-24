# NEXUS AI Agent Guide

You are an AI coding agent working in this repository.

- Read CLAUDE.md, README.md, and docs/ARCHITECTURE.md before structural changes.
- Run npm run verify and git diff --check before reporting a change as complete.
- Preserve Electron security boundaries and narrow IPC contracts.
- Never commit secrets, .env files, API keys, OAuth tokens, or private account data.
- Do not inspect browser profiles or extract provider CLI credentials.
- Use official provider CLIs for account-based workflows.
- Scope filesystem operations to an explicitly selected workspace.
- Request user approval before destructive actions, arbitrary shell execution, or write-capable automation.
- Keep changes small, typed, documented, and tested.
- Do not force-push to main.
