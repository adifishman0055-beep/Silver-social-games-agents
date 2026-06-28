import { describe, expect, it } from 'vitest';
import { buildNamingPlan } from '../backend/services/naming.service';
import type { ScanResult } from '../shared/types';

function scanFixture(overrides: Partial<ScanResult> = {}): ScanResult {
  return {
    folderPath: '/fake/folder',
    images: [],
    psds: [],
    sourceFolders: [],
    unrecognized: [],
    ...overrides,
  };
}

describe('buildNamingPlan', () => {
  it('numbers images in deterministic alphabetical order, case-insensitively', () => {
    const scan = scanFixture({
      images: [
        { kind: 'image', originalPath: '/f/Banner_B.png', originalName: 'Banner_B.png', extension: '.png', bytes: 10, isDirectory: false },
        { kind: 'image', originalPath: '/f/banner_a.jpg', originalName: 'banner_a.jpg', extension: '.jpg', bytes: 20, isDirectory: false },
      ],
    });

    const plan = buildNamingPlan({ baseName: 'BASE_NAME', scan, workingCopiesDir: '/wc' });
    const images = plan.filter((f) => f.kind === 'image');

    expect(images[0]!.originalName).toBe('banner_a.jpg');
    expect(images[0]!.newName).toBe('BASE_NAME_01.jpg');
    expect(images[1]!.originalName).toBe('Banner_B.png');
    expect(images[1]!.newName).toBe('BASE_NAME_02.png');
    expect(images.every((f) => f.destination === 'monday')).toBe(true);
  });

  it('renames a single PSD to BASE_NAME.psd and routes it to SharePoint', () => {
    const scan = scanFixture({
      psds: [{ kind: 'psd', originalPath: '/f/master.psd', originalName: 'master.psd', extension: '.psd', bytes: 100, isDirectory: false }],
    });

    const plan = buildNamingPlan({ baseName: 'BASE_NAME', scan, workingCopiesDir: '/wc' });
    expect(plan).toHaveLength(1);
    expect(plan[0]!.newName).toBe('BASE_NAME.psd');
    expect(plan[0]!.destination).toBe('sharepoint');
  });

  it('numbers multiple PSDs instead of colliding on the same name', () => {
    const scan = scanFixture({
      psds: [
        { kind: 'psd', originalPath: '/f/a.psd', originalName: 'a.psd', extension: '.psd', bytes: 1, isDirectory: false },
        { kind: 'psd', originalPath: '/f/b.psd', originalName: 'b.psd', extension: '.psd', bytes: 1, isDirectory: false },
      ],
    });

    const plan = buildNamingPlan({ baseName: 'BASE_NAME', scan, workingCopiesDir: '/wc' });
    expect(plan.map((f) => f.newName)).toEqual(['BASE_NAME_01.psd', 'BASE_NAME_02.psd']);
  });

  it('renames a source folder to BASE_NAME_SOURCE and routes it to SharePoint', () => {
    const scan = scanFixture({
      sourceFolders: [{ kind: 'source', originalPath: '/f/source', originalName: 'source', extension: '', bytes: 0, isDirectory: true }],
    });

    const plan = buildNamingPlan({ baseName: 'BASE_NAME', scan, workingCopiesDir: '/wc' });
    expect(plan[0]!.newName).toBe('BASE_NAME_SOURCE');
    expect(plan[0]!.destination).toBe('sharepoint');
  });
});
