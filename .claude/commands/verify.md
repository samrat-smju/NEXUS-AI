# /verify — NEXUS AI project verification

Run a read-only verification pass before making any code changes.

1. Read CLAUDE.md, README.md, docs/ARCHITECTURE.md, and docs/ROADMAP.md.
2. Inspect Git state with git status --short, git branch --show-current, and git log -5 --oneline.
3. Run npm install only if dependencies are missing.
4. Run npm run verify and capture the actual exit code and output.
5. Run git diff --check.
6. Review Electron security boundaries: context isolation, node integration, IPC validation, credential handling, subprocess argument handling, and selected-workspace enforcement.
7. Review MCP path handling for traversal, symlinks, .env files, .git, and dependency/build directories.
8. Check that no secrets or generated artifacts are tracked.
9. Do not modify files during this verification command. Do not run destructive commands, commit, push, or change Git history.

Return a concise report with:
- PASS / FAIL / NOT RUN for each check.
- Exact failing command and relevant error output.
- Security findings ranked Critical / High / Medium / Low.
- Files and line numbers for findings.
- A clear statement that a CI pass is not the same as a tested Windows installer or live provider login.
