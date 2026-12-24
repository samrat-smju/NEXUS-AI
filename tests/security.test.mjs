import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { promises as fs } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { isPathInside, isSafeExternalUrl, isTrustedRendererUrl } = require('../dist-electron/main/security.js');
const mcpSecurity = await import('../tools/mcp-server/dist/path-security.js');

const packageConfig = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));

test('unsigned Windows builds do not generate an auto-update feed', () => {
  assert.equal(packageConfig.build.publish, null);
  assert.equal('files' in packageConfig.build, false);
  assert.ok(Array.isArray(packageConfig.build.fileOptions.files));
});

test('path containment accepts the root and children but rejects siblings and traversal', () => {
  const root = path.resolve('workspace');
  assert.equal(isPathInside(root, root), true);
  assert.equal(isPathInside(root, path.join(root, 'src', 'index.ts')), true);
  assert.equal(isPathInside(root, path.resolve(root, '..', 'outside')), false);
});

test('external links are restricted to approved HTTPS documentation hosts', () => {
  assert.equal(isSafeExternalUrl('https://developers.openai.com/codex/cli/'), true);
  assert.equal(isSafeExternalUrl('https://antigravity.google/docs/install/'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('https://evil.example/'), false);
  assert.equal(isSafeExternalUrl('https://developers.openai.com.evil.example/'), false);
  assert.equal(isSafeExternalUrl('https://user:pass@developers.openai.com/'), false);
});

test('only the expected renderer origin or packaged index file is trusted', () => {
  assert.equal(isTrustedRendererUrl('http://127.0.0.1:5173/', false), true);
  assert.equal(isTrustedRendererUrl('http://localhost:5173/', false), false);
  assert.equal(isTrustedRendererUrl('http://127.0.0.1:9999/', false), false);
  const appPath = path.resolve('fixture-app');
  const expectedFile = path.join(appPath, 'dist', 'renderer', 'index.html');
  assert.equal(isTrustedRendererUrl(pathToFileURL(expectedFile).href, true, appPath), true);
  assert.equal(isTrustedRendererUrl(pathToFileURL(path.join(appPath, 'other.html')).href, true, appPath), false);
});

test('MCP allows files inside the workspace', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nexus-mcp-'));
  await fs.mkdir(path.join(root, 'src'));
  await fs.writeFile(path.join(root, 'src', 'app.ts'), 'export {};');
  const resolved = await mcpSecurity.resolveWorkspacePath(root, 'src/app.ts');
  assert.equal(resolved, await fs.realpath(path.join(root, 'src', 'app.ts')));
});

test('MCP rejects traversal and secret/source-control/build paths', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nexus-mcp-'));
  await fs.mkdir(path.join(root, '.git'));
  await fs.writeFile(path.join(root, '.git', 'config'), 'secret');
  await fs.writeFile(path.join(root, '.env.local'), 'secret');
  await assert.rejects(mcpSecurity.resolveWorkspacePath(root, '../outside.txt'), /outside|excluded/i);
  await assert.rejects(mcpSecurity.resolveWorkspacePath(root, '.git/config'), /excluded/i);
  await assert.rejects(mcpSecurity.resolveWorkspacePath(root, '.env.local'), /excluded/i);
  await assert.rejects(mcpSecurity.resolveWorkspacePath(root, 'node_modules/package.json'), /outside|excluded|ENOENT/i);
});

test('MCP rejects symlinks that resolve outside the workspace', { skip: process.platform === 'win32' }, async () => {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'nexus-mcp-link-'));
  const root = path.join(parent, 'workspace');
  const outside = path.join(parent, 'outside');
  await fs.mkdir(root);
  await fs.mkdir(outside);
  await fs.writeFile(path.join(outside, 'secret.txt'), 'secret');
  await fs.symlink(outside, path.join(root, 'linked-outside'), 'dir');
  await assert.rejects(mcpSecurity.resolveWorkspacePath(root, 'linked-outside/secret.txt'), /escapes|outside/i);
});
