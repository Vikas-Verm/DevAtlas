import { constants } from 'node:fs';
import {
  access,
  lstat,
  mkdtemp,
  mkdir,
  open,
  opendir,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { ProjectObservationService, WorkspaceSessionManager } from '../src/index.js';

async function waitForFile(path: string): Promise<void> {
  for (let attempt = 0; attempt < 5000; attempt += 1) {
    try {
      await access(path);
      return;
    } catch {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
  }
  throw new Error(`TEST_HOOK_TIMEOUT:${path}`);
}

const testFilesystem = {
  securityMode: 'test-only' as const,
  realpath,
  lstat,
  openDirectory: async (path: string) => opendir(path),
  readFileNoFollow: async (path: string) => {
    const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      return await handle.readFile({ encoding: 'utf8' });
    } finally {
      await handle.close();
    }
  },
};

describe('bounded project observations', () => {
  it('reports bounded evidence from a synthetic project and excludes sensitive/generated content', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-'));
    const outside = await mkdtemp(join(tmpdir(), 'devatlas-outside-'));
    try {
      await mkdir(join(root, 'src'), { recursive: true });
      await mkdir(join(root, 'node_modules', 'ignored'), { recursive: true });
      await mkdir(join(root, '.git'), { recursive: true });
      await writeFile(
        join(root, 'package.json'),
        JSON.stringify({
          dependencies: { express: '^5.0.0', vue: '^3.0.0' },
          devDependencies: { typescript: '^5.0.0' },
        }),
      );
      await writeFile(join(root, 'src', 'main.ts'), 'export const main = true;');
      await writeFile(join(root, 'src', 'view.vue'), '<template />');
      await writeFile(join(root, '.env'), 'SECRET=not-read');
      await writeFile(join(root, 'node_modules', 'ignored', 'bad.ts'), 'ignored');
      await symlink(outside, join(root, 'outside-link'));
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Synthetic' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const observation = await new ProjectObservationService(manager, testFilesystem).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(observation.status).toBe('COMPLETED');
      expect(observation.fileCount).toBe(3);
      expect(observation.directoryCount).toBe(1);
      expect(observation.languageHints).toEqual(expect.arrayContaining(['TypeScript', 'Vue']));
      expect(observation.declaredFrameworks).toEqual(expect.arrayContaining(['Express', 'Vue']));
      expect(observation.gitMarkerPresent).toBe(true);
      expect(observation.manifests[0]?.path).toBe('package.json');
      expect(observation.evidence.some((item) => item.relativePath === '.env')).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it('observes an authorized synthetic project through the native descriptor-relative adapter', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-native-gate-'));
    try {
      await mkdir(join(root, 'nested'), { recursive: true });
      await writeFile(
        join(root, 'nested', 'package.json'),
        JSON.stringify({ dependencies: { express: '^5.0.0' } }),
      );
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const result = await new ProjectObservationService(manager).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result.status).toBe('COMPLETED');
      expect(result.manifests).toMatchObject([
        { path: 'nested/package.json', declaredFrameworks: ['Express'] },
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('fails closed when an adapter cannot provide descriptor-relative traversal', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-native-deny-'));
    try {
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const unsupported = {
        securityMode: 'unsupported' as const,
        realpath,
        lstat,
        openDirectory: async (path: string) => opendir(path),
      };
      const result = await new ProjectObservationService(manager, unsupported).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result.status).toBe('FAILED');
      expect(result.errors).toContain('UNSUPPORTED_SAFE_TRAVERSAL');
      expect(result.manifests).toHaveLength(0);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('does not read an outside sentinel through native intermediate or final symlinks', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-native-links-'));
    const outside = await mkdtemp(join(tmpdir(), 'devatlas-native-links-outside-'));
    try {
      await writeFile(
        join(outside, 'package.json'),
        JSON.stringify({ dependencies: { express: 'outside' } }),
      );
      await symlink(outside, join(root, 'outside-directory'));
      await symlink(join(outside, 'package.json'), join(root, 'package.json'));
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const result = await new ProjectObservationService(manager).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result.status).toBe('COMPLETED');
      expect(result.manifests).toHaveLength(0);
      expect(result.evidence.some((item) => item.detail.includes('outside'))).toBe(false);
    } finally {
      await Promise.all([
        rm(root, { recursive: true, force: true }),
        rm(outside, { recursive: true, force: true }),
      ]);
    }
  });

  it('rejects an intermediate directory replacement between identity check and openat', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-native-intermediate-replace-'));
    const hook = join(tmpdir(), `devatlas-native-hook-${randomUUID()}`);
    try {
      await mkdir(join(root, 'nested'));
      await writeFile(
        join(root, 'nested', 'package.json'),
        '{"dependencies":{"express":"inside"}}',
      );
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      process.env.DEVATLAS_SECURE_FS_TEST_HOOK = hook;
      const observation = new ProjectObservationService(manager).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      await waitForFile(`${hook}.before_directory_open.ready`);
      await rename(join(root, 'nested'), join(root, 'nested-original'));
      await mkdir(join(root, 'nested'));
      await writeFile(
        join(root, 'nested', 'package.json'),
        '{"dependencies":{"express":"replacement"}}',
      );
      await writeFile(`${hook}.before_directory_open.release`, 'release');
      const result = await observation;
      expect(result.status).toBe('PARTIAL');
      expect(result.errors).toContain('IDENTITY_CHANGED');
      expect(result.manifests).toHaveLength(0);
    } finally {
      delete process.env.DEVATLAS_SECURE_FS_TEST_HOOK;
      await rm(root, { recursive: true, force: true });
      await rm(`${hook}.before_directory_open.ready`, { force: true });
      await rm(`${hook}.before_directory_open.release`, { force: true });
    }
  });

  it('rejects a final manifest replacement before descriptor-backed open', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-native-final-replace-'));
    const outside = await mkdtemp(join(tmpdir(), 'devatlas-native-final-outside-'));
    const hook = join(tmpdir(), `devatlas-native-hook-${randomUUID()}`);
    try {
      await writeFile(join(root, 'package.json'), '{"dependencies":{"express":"inside"}}');
      await writeFile(join(outside, 'package.json'), '{"dependencies":{"express":"outside"}}');
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      process.env.DEVATLAS_SECURE_FS_TEST_HOOK = hook;
      const observation = new ProjectObservationService(manager).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      await waitForFile(`${hook}.before_manifest_open.ready`);
      await rename(join(root, 'package.json'), join(root, 'package-original.json'));
      await symlink(join(outside, 'package.json'), join(root, 'package.json'));
      await writeFile(`${hook}.before_manifest_open.release`, 'release');
      const result = await observation;
      expect(result.errors).toContain('SYMLINK_REJECTED');
      expect(result.manifests).toHaveLength(0);
    } finally {
      delete process.env.DEVATLAS_SECURE_FS_TEST_HOOK;
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
      await rm(`${hook}.before_manifest_open.ready`, { force: true });
      await rm(`${hook}.before_manifest_open.release`, { force: true });
    }
  });

  it('fails closed for unauthorized, revoked and changed roots', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-secure-'));
    try {
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const service = new ProjectObservationService(manager);
      await expect(
        service.observe(
          'unknown',
          manager.getSessionId(),
          registered.project.workspaceId,
          registered.project.projectId,
        ),
      ).resolves.toMatchObject({ status: 'FAILED', errors: ['UNAUTHORIZED:UNKNOWN_GRANT'] });
      await manager.revokeProject(registered.project.workspaceId, registered.project.projectId);
      await expect(
        service.observe(
          registered.project.grantId,
          manager.getSessionId(),
          registered.project.workspaceId,
          registered.project.projectId,
        ),
      ).resolves.toMatchObject({ status: 'FAILED', errors: ['UNAUTHORIZED:REVOKED_GRANT'] });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('does not touch the filesystem before grant authorization', async () => {
    const root = '/tmp/should-not-be-read';
    let reads = 0;
    const filesystem = {
      securityMode: 'test-only' as const,
      realpath: async () => {
        reads += 1;
        return root;
      },
      lstat: async () => {
        reads += 1;
        return { isDirectory: () => true, isSymbolicLink: () => false };
      },
      openDirectory: async () => {
        reads += 1;
        return [];
      },
      readFile: async () => {
        reads += 1;
        return '';
      },
    };
    const manager = new WorkspaceSessionManager();
    const service = new ProjectObservationService(manager, filesystem);
    const result = await service.observe('unknown', manager.getSessionId(), 'workspace', 'project');
    expect(result.status).toBe('FAILED');
    expect(reads).toBe(0);
  });

  it('fails closed when the trusted root identity changes before traversal', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-replaced-'));
    try {
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const filesystem = {
        securityMode: 'test-only' as const,
        realpath: async () => join(root, 'replacement'),
        lstat: async () => ({ isDirectory: () => true, isSymbolicLink: () => false }),
        openDirectory: async () => [],
        readFile: async () => '',
      };
      const result = await new ProjectObservationService(manager, filesystem).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result).toMatchObject({ status: 'FAILED', errors: ['ROOT_IDENTITY_CHANGED'] });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('reports a partial observation when the entry budget is reached', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-budget-'));
    try {
      await writeFile(join(root, 'one.ts'), 'export const one = true;');
      await writeFile(join(root, 'two.ts'), 'export const two = true;');
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const result = await new ProjectObservationService(manager, testFilesystem, {
        maxDepth: 4,
        maxEntries: 1,
        maxManifestBytes: 64 * 1024,
        maxTotalManifestBytes: 512 * 1024,
        deadlineMs: 5000,
      }).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result.status).toBe('PARTIAL');
      expect(result.limitReached).toBe('MAX_ENTRIES');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('fails closed when the registered directory identity changes during observation', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-identity-'));
    try {
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      let rootChecks = 0;
      const filesystem = {
        securityMode: 'test-only' as const,
        realpath: async (path: string) => path,
        lstat: async (path: string) => {
          if (path === root) {
            rootChecks += 1;
            return {
              isDirectory: () => true,
              isSymbolicLink: () => false,
              dev: 1,
              ino: rootChecks === 1 ? 10 : 11,
            };
          }
          return { isDirectory: () => false, isSymbolicLink: () => false };
        },
        openDirectory: async () => [],
        readFile: async () => '',
      };
      const result = await new ProjectObservationService(manager, filesystem).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result.status).toBe('FAILED');
      expect(result.errors).toContain('ROOT_IDENTITY_CHANGED');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('does not read an oversized manifest and reports the precise limit', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-manifest-'));
    try {
      await writeFile(join(root, 'package.json'), '{"dependencies":{"express":"5"}}');
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const result = await new ProjectObservationService(manager, testFilesystem, {
        maxDepth: 4,
        maxEntries: 20,
        maxManifestBytes: 1,
        maxTotalManifestBytes: 2,
        deadlineMs: 5000,
      }).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result.status).toBe('PARTIAL');
      expect(result.limitReached).toBe('MANIFEST_SIZE');
      expect(result.manifests).toHaveLength(0);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('cancels before returning stale evidence when the caller aborts', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-cancel-'));
    try {
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const controller = new AbortController();
      controller.abort();
      const result = await new ProjectObservationService(manager, testFilesystem).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
        controller.signal,
      );
      expect(result.status).toBe('CANCELLED');
      expect(result.errors).toContain('CANCELLED');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('denies manifest content reads when the filesystem adapter lacks safe-open support', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-safe-open-'));
    try {
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      let pathReads = 0;
      const filesystem = {
        securityMode: 'test-only' as const,
        realpath: async (path: string) => path,
        lstat: async (path: string) => ({
          isDirectory: () => true,
          isSymbolicLink: () => false,
          isFile: () => path !== root,
          dev: 1,
          ino: 10,
        }),
        openDirectory: async () => [
          {
            name: 'package.json',
            isDirectory: () => false,
            isFile: () => true,
            isSymbolicLink: () => false,
          },
        ],
        readFile: async () => {
          pathReads += 1;
          return '{"dependencies":{"express":"5"}}';
        },
      };
      const result = await new ProjectObservationService(manager, filesystem).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result.status).toBe('PARTIAL');
      expect(result.errors).toContain('UNSUPPORTED_SAFE_OPEN');
      expect(pathReads).toBe(0);
      expect(result.manifests).toHaveLength(0);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('rejects a manifest whose canonical identity moves outside the root before reading', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-file-replaced-'));
    const outside = await mkdtemp(join(tmpdir(), 'devatlas-observation-file-outside-'));
    try {
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      let safeReads = 0;
      const filesystem = {
        securityMode: 'test-only' as const,
        realpath: async (path: string) =>
          path.endsWith('package.json') ? join(outside, 'package.json') : path,
        lstat: async (path: string) => ({
          isDirectory: () => true,
          isSymbolicLink: () => false,
          isFile: () => path !== root,
          dev: 1,
          ino: 10,
        }),
        openDirectory: async () => [
          {
            name: 'package.json',
            isDirectory: () => false,
            isFile: () => true,
            isSymbolicLink: () => false,
          },
        ],
        readFileNoFollow: async () => {
          safeReads += 1;
          return '{"dependencies":{"express":"5"}}';
        },
      };
      const result = await new ProjectObservationService(manager, filesystem).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(result.errors).toContain('FILE_IDENTITY_CHANGED');
      expect(safeReads).toBe(0);
      expect(result.manifests).toHaveLength(0);
    } finally {
      await Promise.all([
        rm(root, { recursive: true, force: true }),
        rm(outside, { recursive: true, force: true }),
      ]);
    }
  });

  it('suppresses evidence when the grant is revoked during a safe file read', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-observation-revoked-read-'));
    try {
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root);
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      let release!: () => void;
      const readStarted = new Promise<void>((resolve) => {
        release = resolve;
      });
      let started!: () => void;
      const startedReading = new Promise<void>((resolve) => {
        started = resolve;
      });
      const filesystem = {
        securityMode: 'test-only' as const,
        realpath: async (path: string) => path,
        lstat: async (path: string) => ({
          isDirectory: () => true,
          isSymbolicLink: () => false,
          isFile: () => path !== root,
          dev: 1,
          ino: 10,
        }),
        openDirectory: async () => [
          {
            name: 'package.json',
            isDirectory: () => false,
            isFile: () => true,
            isSymbolicLink: () => false,
          },
        ],
        readFileNoFollow: async () => {
          started();
          await readStarted;
          return '{"dependencies":{"express":"5"}}';
        },
      };
      const observation = new ProjectObservationService(manager, filesystem).observe(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      await startedReading;
      await manager.revokeProject(registered.project.workspaceId, registered.project.projectId);
      release();
      const result = await observation;
      expect(result.status).toBe('CANCELLED');
      expect(result.errors).toContain('ACCESS_REVOKED');
      expect(result.manifests).toHaveLength(0);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('bounds concurrent observations per service instance', async () => {
    const roots = await Promise.all([
      mkdtemp(join(tmpdir(), 'devatlas-observation-concurrency-a-')),
      mkdtemp(join(tmpdir(), 'devatlas-observation-concurrency-b-')),
    ]);
    try {
      const manager = new WorkspaceSessionManager();
      const registrations = await Promise.all(
        roots.map((root) => manager.registerSelectedFolder(root)),
      );
      if (registrations.some((value) => value.status !== 'REGISTERED'))
        throw new Error('expected registrations');
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      const filesystem = {
        securityMode: 'test-only' as const,
        realpath: async (path: string) => path,
        lstat: async () => ({
          isDirectory: () => true,
          isSymbolicLink: () => false,
          dev: 1,
          ino: 10,
        }),
        openDirectory: async () => {
          await gate;
          return [];
        },
        readFile: async () => '',
      };
      const service = new ProjectObservationService(manager, filesystem, {
        maxDepth: 4,
        maxEntries: 20,
        maxManifestBytes: 64 * 1024,
        maxTotalManifestBytes: 512 * 1024,
        deadlineMs: 5000,
        maxConcurrent: 1,
      });
      const first = registrations[0];
      const second = registrations[1];
      if (first.status !== 'REGISTERED' || second.status !== 'REGISTERED')
        throw new Error('expected registrations');
      const firstPromise = service.observe(
        first.project.grantId,
        manager.getSessionId(),
        first.project.workspaceId,
        first.project.projectId,
      );
      await new Promise((resolve) => setImmediate(resolve));
      const secondResult = await service.observe(
        second.project.grantId,
        manager.getSessionId(),
        second.project.workspaceId,
        second.project.projectId,
      );
      expect(secondResult.limitReached).toBe('CONCURRENCY');
      release();
      await expect(firstPromise).resolves.toMatchObject({ status: 'COMPLETED' });
    } finally {
      await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
    }
  });
});
