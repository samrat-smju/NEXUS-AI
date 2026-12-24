# Contributing to NEXUS AI

## Workflow

1. Sync main:
   ~~~bash
   git switch main
   git pull --ff-only origin main
   ~~~

2. Create a focused branch:
   ~~~bash
   git switch -c feature/short-description
   ~~~

3. Check your changes:
   ~~~bash
   npm install
   npm run check:ci
   git status --short
   git diff --check
   ~~~

4. Commit and push:
   ~~~bash
   git add <files>
   git commit -m "Describe the change"
   git push -u origin feature/short-description
   ~~~

5. Open a pull request targeting main.

## Git rules
- Never commit environment files, API keys, OAuth tokens, certificates, or local credential stores.
- Do not force-push to main.
- Keep commits focused and use descriptive messages.
- Keep package.json, lockfiles (when added), and documentation synchronized.
- Do not commit node_modules, dist, dist-electron, release, or generated MCP output.
- Use LF line endings for source files; .gitattributes handles Windows batch files.
- Request review before changing CI permissions, release workflows, or security boundaries.

## Git identity
Configure your author name and verified GitHub email locally. Do not put personal credentials into the repository.
