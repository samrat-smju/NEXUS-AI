# /verify — NEXUS AI project verification

Perform a read-only audit. Do not modify source files, commit, push, or change Git history.

1. Read CLAUDE.md, README.md, docs/ARCHITECTURE.md, and docs/ROADMAP.md.
2. Inspect Git state with git status --short, git branch --show-current, and git log -5 --oneline.
3. Run npm run verify and capture the real exit code and relevant output.
4. Run git diff --check.
5. Review Electron security: main-frame IPC sender validation, context isolation, sandbox, navigation/popup restrictions, CSP, API-key storage, and shell-external URL allowlisting.
6. Review provider flows against official docs: Codex CLI login/status/exec flags and Antigravity login/status/headless/sandbox flags.
7. Review workspace selection, path revalidation, subprocess output/timeout limits, and Windows command launching.
8. Review MCP path handling for traversal, symlink escape, .env*, .git, dependency/build/release directories, and file size limit.
9. Confirm no real secrets, local credential stores, node_modules, or build output are tracked.
10. Do not claim CI verifies live provider logins, actual API billing, or an interactive Windows session.

Return PASS / FAIL / NOT RUN for each category, exact failures, security findings ranked Critical / High / Medium / Low with file paths/line numbers, and a concise remediation list.
