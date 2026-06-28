import path from 'node:path';
import fs from 'node:fs';

/**
 * Every filesystem operation in this app must resolve its target path
 * through assertPathAllowed() first. There is no scan-the-whole-Mac code
 * path: the only roots ever allowlisted are the project root's
 * working_copies/ directory and whichever single folder the user picked via
 * the native dialog for the current run.
 */
export class PathNotAllowedError extends Error {
  constructor(target: string) {
    super(`Path is outside the allowed roots for this run: ${target}`);
    this.name = 'PathNotAllowedError';
  }
}

function realOrResolved(p: string): string {
  try {
    return fs.realpathSync(p);
  } catch {
    // Target may not exist yet (e.g. a copy destination) — fall back to a
    // normalized absolute path so we can still bounds-check it.
    return path.resolve(p);
  }
}

export function isInside(root: string, target: string): boolean {
  const resolvedRoot = realOrResolved(root);
  const resolvedTarget = realOrResolved(target);
  const relative = path.relative(resolvedRoot, resolvedTarget);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

export function assertPathAllowed(target: string, allowedRoots: string[]): string {
  const resolvedTarget = realOrResolved(target);
  const allowed = allowedRoots.some((root) => isInside(root, resolvedTarget));
  if (!allowed) {
    throw new PathNotAllowedError(resolvedTarget);
  }
  return resolvedTarget;
}

const FORBIDDEN_ROOTS_DARWIN = [
  '/System',
  '/Library',
  '/usr',
  '/bin',
  '/sbin',
  '/private',
];

/**
 * Extra belt-and-suspenders check: even if a caller mistakenly allowlisted
 * something too broad, never allow these roots through.
 */
export function assertNotSystemPath(target: string): void {
  const resolved = realOrResolved(target);
  for (const forbidden of FORBIDDEN_ROOTS_DARWIN) {
    if (resolved === forbidden || resolved.startsWith(forbidden + path.sep)) {
      throw new PathNotAllowedError(resolved);
    }
  }
}
