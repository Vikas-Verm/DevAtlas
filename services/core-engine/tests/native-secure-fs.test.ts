import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import { nativeHelperAvailable, walkNativeFilesystem } from '../src/native-secure-fs.js';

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
});
