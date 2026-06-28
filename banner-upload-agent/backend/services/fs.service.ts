import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { assertNotSystemPath, assertPathAllowed } from '../safety/paths';
import type { ScanResult, ScannedFile } from '../../shared/types';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const PSD_EXTENSIONS = new Set(['.psd']);

export class FileAlreadyExistsError extends Error {
  constructor(target: string) {
    super(`Refusing to overwrite existing file: ${target}`);
    this.name = 'FileAlreadyExistsError';
  }
}

/**
 * Scans exactly the user-selected folder (top level only — no recursive
 * whole-disk traversal). Subdirectories at the top level are treated as
 * "source folders" per the spec; their contents are not individually
 * classified, just carried as a unit.
 */
export function scanFolder(folderPath: string): ScanResult {
  assertNotSystemPath(folderPath);
  const resolved = assertPathAllowed(folderPath, [folderPath]);

  const entries = fs.readdirSync(resolved, { withFileTypes: true });

  const images: ScannedFile[] = [];
  const psds: ScannedFile[] = [];
  const sourceFolders: ScannedFile[] = [];
  const unrecognized: ScannedFile[] = [];

  for (const entry of entries) {
    const fullPath = path.join(resolved, entry.name);

    if (entry.isDirectory()) {
      sourceFolders.push({
        kind: 'source',
        originalPath: fullPath,
        originalName: entry.name,
        extension: '',
        bytes: dirSizeBytes(fullPath),
        isDirectory: true,
      });
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    const ext = path.extname(entry.name).toLowerCase();
    const stat = fs.statSync(fullPath);
    const file: ScannedFile = {
      kind: 'image',
      originalPath: fullPath,
      originalName: entry.name,
      extension: ext,
      bytes: stat.size,
      isDirectory: false,
    };

    if (IMAGE_EXTENSIONS.has(ext)) {
      images.push({ ...file, kind: 'image' });
    } else if (PSD_EXTENSIONS.has(ext)) {
      psds.push({ ...file, kind: 'psd' });
    } else {
      unrecognized.push({ ...file, kind: 'image' });
    }
  }

  return { folderPath: resolved, images, psds, sourceFolders, unrecognized };
}

function dirSizeBytes(dirPath: string): number {
  let total = 0;
  const stack = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile()) {
        total += fs.statSync(fullPath).size;
      }
    }
  }
  return total;
}

/**
 * Copies a single file into the run's working_copies directory under a new
 * name. Uses COPYFILE_EXCL so the call throws instead of clobbering if the
 * destination already exists. The original file at sourcePath is never
 * touched, renamed, or moved.
 */
export async function copyFileNoClobber(
  sourcePath: string,
  destPath: string,
  allowedRoots: string[],
): Promise<void> {
  assertNotSystemPath(sourcePath);
  assertNotSystemPath(destPath);
  assertPathAllowed(sourcePath, allowedRoots);
  const destDir = path.dirname(destPath);
  await fsp.mkdir(destDir, { recursive: true });
  assertPathAllowed(destDir, allowedRoots);

  if (fs.existsSync(destPath)) {
    throw new FileAlreadyExistsError(destPath);
  }

  try {
    await fsp.copyFile(sourcePath, destPath, fs.constants.COPYFILE_EXCL);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new FileAlreadyExistsError(destPath);
    }
    throw err;
  }
}

/**
 * Recursively copies a directory tree into the run's working_copies
 * directory (used for the "source folder" -> BASE_NAME_SOURCE duplication).
 * Every leaf file goes through the same no-clobber copy as single files.
 */
export async function copyDirNoClobber(
  sourceDir: string,
  destDir: string,
  allowedRoots: string[],
): Promise<void> {
  assertNotSystemPath(sourceDir);
  assertNotSystemPath(destDir);
  assertPathAllowed(sourceDir, allowedRoots);

  await fsp.mkdir(destDir, { recursive: true });
  assertPathAllowed(destDir, allowedRoots);

  const entries = await fsp.readdir(sourceDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(sourceDir, entry.name);
    const dstPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDirNoClobber(srcPath, dstPath, allowedRoots);
    } else if (entry.isFile()) {
      await copyFileNoClobber(srcPath, dstPath, allowedRoots);
    }
  }
}
