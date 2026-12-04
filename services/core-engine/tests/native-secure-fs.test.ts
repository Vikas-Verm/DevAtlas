import { chmod, link, mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import {
  acquireNativeSource,
  nativeHelperAvailable,
  walkNativeFilesystem,
} from '../src/native-secure-fs.js';

const originalOverride = process.env.DEVATLAS_SECURE_FS_HELPER;
const originalAllowOverride = process.env.DEVATLAS_ALLOW_NATIVE_HELPER_OVERRIDE;

afterEach(() => {
  if (originalOverride === undefined) delete process.env.DEVATLAS_SECURE_FS_HELPER;
  else process.env.DEVATLAS_SECURE_FS_HELPER = originalOverride;
  if (originalAllowOverride === undefined) delete process.env.DEVATLAS_ALLOW_NATIVE_HELPER_OVERRIDE;
  else process.env.DEVATLAS_ALLOW_NATIVE_HELPER_OVERRIDE = originalAllowOverride;
});

describe('native secure filesystem process boundary', () => {
  it('fails closed when the trusted helper is unavailable', async () => {
    process.env.DEVATLAS_ALLOW_NATIVE_HELPER_OVERRIDE = '1';
    process.env.DEVATLAS_SECURE_FS_HELPER = join(tmpdir(), 'missing-devatlas-secure-fs-helper');
    expect(await nativeHelperAvailable()).toBe(false);
  });

  it('rejects malformed helper records instead of publishing them', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'devatlas-native-protocol-'));
    const helper = join(directory, 'fake-helper');
    try {
      await writeFile(helper, '#!/bin/sh\nprintf "R\\tinvalid\\t1\\n"\n');
      await chmod(helper, 0o700);
      process.env.DEVATLAS_ALLOW_NATIVE_HELPER_OVERRIDE = '1';
      process.env.DEVATLAS_SECURE_FS_HELPER = helper;
      await expect(
        walkNativeFilesystem(
          directory,
          { maxDepth: 4, maxEntries: 10, maxManifestBytes: 64, maxTotalManifestBytes: 64 },
          undefined,
          async () => true,
        ),
      ).rejects.toMatchObject({ message: 'MALFORMED_NATIVE_RECORD' });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('rejects an excessive native depth before starting the helper', async () => {
    await expect(
      walkNativeFilesystem(
        tmpdir(),
        { maxDepth: 13, maxEntries: 10, maxManifestBytes: 64, maxTotalManifestBytes: 64 },
        undefined,
        async () => true,
      ),
    ).rejects.toMatchObject({ message: 'INVALID_NATIVE_DEPTH' });
  });

  it('acquires an allowlisted source through descriptor-relative native traversal', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'devatlas-native-source-'));
    try {
      await mkdir(join(directory, 'src'));
      await writeFile(join(directory, 'src', 'main.ts'), 'export function main() { return 1; }\n');
      const result = await acquireNativeSource(directory, 'src/main.ts', {
        maxSourceBytes: 128 * 1024,
      });
      expect(result.relativePath).toBe('src/main.ts');
      expect(result.content).toContain('export function main');
      expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(result.bytes).toBe(Buffer.byteLength(result.content));
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('rejects symlink and hard-link source entries', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'devatlas-native-source-policy-'));
    const outside = await mkdtemp(join(tmpdir(), 'devatlas-native-source-outside-'));
    try {
      await writeFile(join(outside, 'outside.ts'), 'outside sentinel');
      await symlink(join(outside, 'outside.ts'), join(directory, 'link.ts'));
      await writeFile(join(directory, 'original.ts'), 'original');
      await link(join(directory, 'original.ts'), join(directory, 'hard.ts'));
      await expect(
        acquireNativeSource(directory, 'link.ts', { maxSourceBytes: 128 * 1024 }),
      ).rejects.toMatchObject({ message: 'SYMLINK_REJECTED' });
      await expect(
        acquireNativeSource(directory, 'hard.ts', { maxSourceBytes: 128 * 1024 }),
      ).rejects.toMatchObject({ message: 'HARD_LINK_REJECTED' });
    } finally {
      await rm(directory, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it('rejects unsupported extensions and bounded source growth', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'devatlas-native-source-limits-'));
    try {
      await writeFile(join(directory, 'notes.txt'), 'not source');
      await writeFile(join(directory, 'large.ts'), 'x'.repeat(32));
      await expect(
        acquireNativeSource(directory, 'notes.txt', { maxSourceBytes: 128 * 1024 }),
      ).rejects.toMatchObject({ message: 'SOURCE_ENTRY_REJECTED' });
      await expect(
        acquireNativeSource(directory, 'large.ts', { maxSourceBytes: 16 }),
      ).rejects.toMatchObject({ message: 'SOURCE_SIZE' });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
