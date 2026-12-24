import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXTERNAL_HOSTS = new Set(['developers.openai.com', 'antigravity.google']);

export function isPathInside(rootDirectory: string, candidate: string): boolean {
  const root = path.resolve(rootDirectory);
  const target = path.resolve(candidate);
  const relative = path.relative(root, target);
  return relative === '' || (relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative));
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    return url.protocol === 'https:' && url.username === '' && url.password === '' &&
      url.port === '' && EXTERNAL_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isTrustedRendererUrl(rawUrl: string, packaged: boolean, appPath?: string): boolean {
  try {
    const url = new URL(rawUrl);
    if (!packaged) {
      return url.origin === 'http://127.0.0.1:5173' && url.username === '' && url.password === '';
    }
    if (url.protocol !== 'file:' || !appPath || url.search !== '' || url.hash !== '') return false;
    return path.resolve(fileURLToPath(url)) === path.resolve(appPath, 'dist', 'renderer', 'index.html');
  } catch {
    return false;
  }
}
