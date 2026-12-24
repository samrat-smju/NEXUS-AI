# Architecture and security model

## Process boundaries

- **Electron main:** provider API clients, encrypted API-key storage, provider CLI launch/execution, native folder selection, and IPC validation.
- **Preload:** narrow typed bridge. Never expose raw Electron, Node, filesystem, or shell APIs.
- **Renderer:** React UI only. Node integration is disabled and context isolation/sandbox are enabled.
- **MCP server:** separate stdio process with bounded, read-only workspace inspection tools.

## Provider boundaries

- Claude Sonnet 5.6 and GPT-6.3 Astra API clients use user-supplied API keys stored with Electron safeStorage.
- ChatGPT account sign-in is delegated to the official Codex CLI. Codex task execution uses read-only sandbox mode in the selected project.
- Google Antigravity login and headless agent tasks use the official Antigravity CLI. Tasks pass the CLI sandbox flag; sandbox availability depends on operating-system/runtime support.
- Consumer subscription entitlements and developer API billing are separate.

## Electron security controls

- Main process checks every IPC sender's main-frame URL against the dev server origin or packaged renderer file.
- Unapproved navigation is blocked. New windows are denied except approved provider documentation links opened through the system browser.
- A restrictive renderer Content Security Policy is set in index.html.
- IPC arguments are validated and length-limited.
- CLI processes use cross-spawn with argument arrays, bounded output, and timeouts.
- Agent tasks require a folder selected via Electron's native directory picker. The selected path is revalidated before execution.

## MCP filesystem controls

- Workspace root is canonicalized with realpath.
- Requests must be relative paths inside the root.
- Final targets are canonicalized to prevent symlink escapes.
- .env*, .git, dependencies, and build/release directories are excluded.
- File reads are limited to regular text files no larger than 200 KB.

## Windows installer and updates

The installer is currently unsigned. The build explicitly sets `build.publish: null` so electron-builder does not infer a GitHub auto-update feed from the repository remote or write an `app-update.yml` without a publisher identity. Automatic updates must remain disabled until code signing and a signed update pipeline are configured. The file inclusion patterns are stored in the v27 `build.fileOptions.files` location.

## Build dependency security

The Windows packager uses Electron Builder 27.0.0-alpha.18 because the stable 26.x line still pins vulnerable `tar` 7.x. Its transitive toolchain is overridden to patched `@electron/asar` 4.x, `@electron/universal` 3.x, `node-gyp` 13.2.x, and `semver` 7.8.6. The prerelease builder selection is intentional and should be revisited when the stable v27 release is available.

## Validation levels

- GitHub Actions Linux job runs typechecks, compilation, renderer build, and security unit tests.
- GitHub Actions Windows job builds an NSIS installer and uploads it as an artifact.
- Actual account login and API calls require user-owned provider accounts and are not exercised by CI.
