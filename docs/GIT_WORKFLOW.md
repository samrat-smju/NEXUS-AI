# Git workflow

## Repository
- Remote: https://github.com/samrat-smju/NEXUS-AI.git
- Primary branch: main

## First-time setup
~~~bash
git clone https://github.com/samrat-smju/NEXUS-AI.git
cd NEXUS-AI
git remote -v
~~~

## Daily update
~~~bash
git switch main
git pull --ff-only origin main
git switch -c feature/my-change
~~~

## Commit and publish
~~~bash
git add .
git diff --cached
git commit -m "Add a concise description"
git push -u origin feature/my-change
~~~
Open a pull request targeting main.

## Repair an incorrect origin
~~~bash
git remote set-url origin https://github.com/samrat-smju/NEXUS-AI.git
git remote -v
~~~

## If a push is rejected
Do not force-push. Fetch and rebase your feature branch on the current main:
~~~bash
git fetch origin
git rebase origin/main
git push
~~~
If Git reports conflicts, resolve them carefully, run checks, and continue the rebase. If unsure, use git rebase --abort and ask for help.

## Local Git identity
~~~bash
git config --global user.name "Your Name"
git config --global user.email "your-verified-github-email@example.com"
~~~
Use Git Credential Manager or GitHub CLI to authenticate. Never save personal access tokens in a remote URL or tracked file.
