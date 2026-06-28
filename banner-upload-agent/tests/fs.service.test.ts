import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { copyFileNoClobber, scanFolder, FileAlreadyExistsError } from '../backend/services/fs.service';
import { PathNotAllowedError } from '../backend/safety/paths';

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'banner-agent-test-'));
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('scanFolder', () => {
  it('classifies images, psds, and source folders at the top level only', () => {
    fs.writeFileSync(path.join(tmpDir, 'a.png'), 'x');
    fs.writeFileSync(path.join(tmpDir, 'b.psd'), 'x');
    fs.mkdirSync(path.join(tmpDir, 'source'));
    fs.writeFileSync(path.join(tmpDir, 'source', 'nested.png'), 'x');
    fs.writeFileSync(path.join(tmpDir, 'notes.txt'), 'x');

    const result = scanFolder(tmpDir);
    expect(result.images.map((f) => f.originalName)).toEqual(['a.png']);
    expect(result.psds.map((f) => f.originalName)).toEqual(['b.psd']);
    expect(result.sourceFolders.map((f) => f.originalName)).toEqual(['source']);
    expect(result.unrecognized.map((f) => f.originalName)).toEqual(['notes.txt']);
  });
});

describe('copyFileNoClobber', () => {
  it('copies the file and leaves the original untouched', async () => {
    const src = path.join(tmpDir, 'orig.png');
    fs.writeFileSync(src, 'hello');
    const destDir = path.join(tmpDir, 'working_copies');
    const dest = path.join(destDir, 'BASE_NAME_01.png');

    await copyFileNoClobber(src, dest, [tmpDir]);

    expect(fs.readFileSync(dest, 'utf8')).toBe('hello');
    expect(fs.readFileSync(src, 'utf8')).toBe('hello');
  });

  it('refuses to overwrite an existing destination file', async () => {
    const src = path.join(tmpDir, 'orig.png');
    fs.writeFileSync(src, 'hello');
    const dest = path.join(tmpDir, 'dest.png');
    fs.writeFileSync(dest, 'already here');

    await expect(copyFileNoClobber(src, dest, [tmpDir])).rejects.toThrow(FileAlreadyExistsError);
    expect(fs.readFileSync(dest, 'utf8')).toBe('already here');
  });

  it('refuses to copy a source path outside the allowed roots', async () => {
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'outside-'));
    const src = path.join(outsideDir, 'orig.png');
    fs.writeFileSync(src, 'hello');
    const dest = path.join(tmpDir, 'dest.png');

    await expect(copyFileNoClobber(src, dest, [tmpDir])).rejects.toThrow(PathNotAllowedError);
    fs.rmSync(outsideDir, { recursive: true, force: true });
  });
});
