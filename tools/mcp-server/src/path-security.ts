import path from 'node:path';
import { promises as fs } from 'node:fs';

const BLOCKED_NAMES = new Set(['.git', 'node_modules', 'dist', 'release', '.next']);

export function isExcludedWorkspaceEntry(name: string): boolean {
  const normalized = name.toLowerCase();
  return BLOCKED_NAMES.has(normalized) || normalized.startsWith('.env');
}

function isInside(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return relative === '' || (relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative));
}

function hasBlockedSegment(root: string, candidate: string): boolean {
  return path.relative(root, candidate).split(path.sep).filter(Boolean).some(isExcludedWorkspaceEntry);
}

export async function resolveWorkspacePath(rootDirectory: string, relativePath: string): Promise<string> {
  if (typeof relativePath !== 'string' || relativePath.length > 2048 || path.isAbsolute(relativePath)) {
    throw new Error('A relative workspace path is required.');
  }
  const realRoot = await fs.realpath(rootDirectory);
  const candidate = path.resolve(realRoot, relativePath);
  if (!isInside(realRoot, candidate) || hasBlockedSegment(realRoot, candidate)) {
    throw new Error('Requested path is outside the allowed workspace or is excluded.');
  }
  const actual = await fs.realpath(candidate);
  if (!isInside(realRoot, actual) || hasBlockedSegment(realRoot, actual)) {
    throw new Error('Resolved path escapes the allowed workspace or is excluded.');
  }
  return actual;
}
