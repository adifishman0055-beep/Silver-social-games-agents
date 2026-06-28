import path from 'node:path';
import type { Destination, PlannedFile, ScanResult } from '../../shared/types';

const IMAGE_DESTINATION: Destination = 'monday';
const PSD_AND_SOURCE_DESTINATION: Destination = 'sharepoint';

/**
 * Images are numbered in deterministic, case-insensitive alphabetical order
 * by original filename so re-running the planner on the same folder always
 * produces the same numbering (and the preview screen can show the order
 * before anything is copied).
 */
function sortAlphabetical<T extends { originalName: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    a.originalName.localeCompare(b.originalName, undefined, { sensitivity: 'base' }),
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export interface NamingPlanInput {
  baseName: string;
  scan: ScanResult;
  workingCopiesDir: string;
}

export function buildNamingPlan({ baseName, scan, workingCopiesDir }: NamingPlanInput): PlannedFile[] {
  const planned: PlannedFile[] = [];

  const orderedImages = sortAlphabetical(scan.images);
  orderedImages.forEach((file, index) => {
    const newName = `${baseName}_${pad2(index + 1)}${file.extension}`;
    planned.push({
      kind: 'image',
      originalPath: file.originalPath,
      originalName: file.originalName,
      newName,
      copyPath: path.join(workingCopiesDir, newName),
      destination: IMAGE_DESTINATION,
      bytes: file.bytes,
    });
  });

  const orderedPsds = sortAlphabetical(scan.psds);
  orderedPsds.forEach((file, index) => {
    // Spec: a single PSD becomes BASE_NAME.psd. If more than one PSD is
    // present, fall back to numbered suffixes rather than silently
    // overwriting one BASE_NAME.psd with another.
    const newName = orderedPsds.length === 1 ? `${baseName}.psd` : `${baseName}_${pad2(index + 1)}.psd`;
    planned.push({
      kind: 'psd',
      originalPath: file.originalPath,
      originalName: file.originalName,
      newName,
      copyPath: path.join(workingCopiesDir, newName),
      destination: PSD_AND_SOURCE_DESTINATION,
      bytes: file.bytes,
    });
  });

  const orderedSourceFolders = sortAlphabetical(scan.sourceFolders);
  orderedSourceFolders.forEach((folder, index) => {
    const newName =
      orderedSourceFolders.length === 1 ? `${baseName}_SOURCE` : `${baseName}_SOURCE_${pad2(index + 1)}`;
    planned.push({
      kind: 'source',
      originalPath: folder.originalPath,
      originalName: folder.originalName,
      newName,
      copyPath: path.join(workingCopiesDir, newName),
      destination: PSD_AND_SOURCE_DESTINATION,
      bytes: folder.bytes,
    });
  });

  return planned;
}
