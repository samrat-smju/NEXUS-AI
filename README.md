# NEXUS AI

NEXUS AI is a Windows-first Electron desktop workspace for AI-assisted software development.

## GitHub repository
https://github.com/samrat-smju/NEXUS-AI

## Clone and run
~~~powershell
git clone https://github.com/samrat-smju/NEXUS-AI.git
cd NEXUS-AI
npm install
npm run dev
~~~

## Keep your local copy in sync
~~~powershell
git switch main
git pull --ff-only origin main
~~~

Create a feature branch before making changes:
~~~powershell
git switch -c feature/your-change
git add .
git commit -m "Describe your change"
git push -u origin feature/your-change
~~~
Open a pull request on GitHub to merge work into main. Avoid force-pushing to main.

## Requirements
- Node.js 20+ and npm.
- Windows 10/11, macOS, or Linux.
- Install the official Codex CLI and/or Antigravity CLI for account-based workflows.

## Run and build
~~~powershell
npm install
npm run dev
npm run build
~~~

## Provider setup
Open Settings in NEXUS AI:
- **Claude API:** enter an Anthropic API key.
- **GPT API:** enter an OpenAI Platform API key. This is billed separately from ChatGPT subscriptions.
- **ChatGPT account:** install the official Codex CLI, choose Connect ChatGPT, and complete its login.
- **Google Antigravity:** install its official CLI and choose Connect Google account.

NEXUS AI does not ask for provider passwords, inspect browser profiles, or copy private CLI tokens. Provider CLI sessions remain managed by their respective tools and the operating system.

## Git configuration
Check the remote:
~~~powershell
git remote -v
~~~
Expected origin:
~~~text
https://github.com/samrat-smju/NEXUS-AI.git
~~~
Correct it if needed:
~~~powershell
git remote set-url origin https://github.com/samrat-smju/NEXUS-AI.git
~~~
Set your Git author information once on your PC:
~~~powershell
git config --global user.name "Your Name"
git config --global user.email "your-verified-github-email@example.com"
~~~
Use Git Credential Manager or GitHub CLI for authentication. Never put a GitHub token in a remote URL or commit it to this repository.

## Checks
~~~powershell
npm run typecheck
npm run check:ci
~~~
CI does not enable npm caching until package-lock.json is committed. This avoids setup-node failing because the lockfile is missing.

## Security
The renderer has no Node integration and uses a narrow preload bridge. Credentials are encrypted with Electron safeStorage; key saving fails closed if encryption is unavailable. CLI processes are launched with argument arrays. Agent tasks require a user-selected workspace and do not use permission-bypass flags.

## Current scope
This is a starter desktop application. Claude/GPT API chat, account login launchers, and Antigravity workspace task delegation are included. Full multi-agent orchestration, extensive Git automation, streaming polish, installer signing, and end-to-end Windows testing remain on the roadmap.
