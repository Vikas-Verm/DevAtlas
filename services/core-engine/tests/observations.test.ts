import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { ProjectObservationService, WorkspaceSessionManager } from '../src/index.js';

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
      const observation = await new ProjectObservationService(manager).observe(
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
      const result = await new ProjectObservationService(manager, undefined, {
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
});
