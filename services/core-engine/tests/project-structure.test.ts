import { randomUUID } from 'node:crypto';
import { access, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { ProjectStructureService, WorkspaceSessionManager } from '../src/index.js';

async function registeredProject(root: string) {
  const manager = new WorkspaceSessionManager();
  const result = await manager.registerSelectedFolder(root, { projectName: 'Synthetic structure' });
  if (result.status !== 'REGISTERED') throw new Error('expected registered project');
  return { manager, project: result.project };
}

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

describe('bounded project structure discovery', () => {
  it('discovers an empty project and preserves the root entry', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-structure-empty-'));
    try {
      const { manager, project } = await registeredProject(root);
      const snapshot = await new ProjectStructureService(manager).discover(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(snapshot.status).toBe('COMPLETED');
      expect(snapshot.schemaVersion).toBe('1.0');
      expect(snapshot.snapshotId).toMatch(/^[0-9a-f-]{36}$/);
      expect(snapshot.snapshotId).toBe(snapshot.observationId);
      expect(snapshot.entries).toEqual([
        { entryId: `${project.projectId}:PROJECT_ROOT`, relativePath: '', kind: 'DIRECTORY' },
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('returns deterministic ordered entries with parent relationships and no source content', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-structure-nested-'));
    try {
      await mkdir(join(root, 'src', 'nested'), { recursive: true });
      await writeFile(join(root, 'README.md'), 'synthetic source text');
      await writeFile(join(root, 'src', 'nested', 'main.ts'), 'export const value = 1;');
      const { manager, project } = await registeredProject(root);
      const service = new ProjectStructureService(manager);
      const first = await service.discover(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      const second = await service.discover(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(first.status).toBe('COMPLETED');
      expect(first.entries).toEqual(second.entries);
      expect(first.entries.map((entry) => entry.relativePath)).toEqual([
        '',
        'README.md',
        'src',
        'src/nested',
        'src/nested/main.ts',
      ]);
      expect(
        first.entries.find((entry) => entry.relativePath === 'src/nested/main.ts'),
      ).toMatchObject({
        kind: 'FILE',
        parentEntryId: `${project.projectId}:src/nested`,
        extension: '.ts',
      });
      expect(JSON.stringify(first)).not.toContain('export const value');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('excludes generated, sensitive and outside-root symbolic-link entries', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-structure-exclusions-'));
    const outside = await mkdtemp(join(tmpdir(), 'devatlas-structure-outside-'));
    try {
      await mkdir(join(root, 'node_modules'), { recursive: true });
      await mkdir(join(root, 'dist'), { recursive: true });
      await writeFile(join(root, '.env'), 'SECRET=not-read');
      await writeFile(join(root, '.DS_Store'), 'system metadata');
      await mkdir(join(root, 'src'), { recursive: true });
      await writeFile(join(root, 'src', '.DS_Store'), 'nested system metadata');
      await writeFile(join(outside, 'outside.ts'), 'outside');
      await symlink(join(outside, 'outside.ts'), join(root, 'outside.ts'));
      const { manager, project } = await registeredProject(root);
      const snapshot = await new ProjectStructureService(manager).discover(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(snapshot.status).toBe('COMPLETED');
      expect(snapshot.entries.map((entry) => entry.relativePath)).toEqual(['', 'src']);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it('prunes a deep branch without terminating sibling discovery', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-structure-depth-before-'));
    try {
      await mkdir(join(root, 'deep', 'l1', 'l2', 'l3', 'l4', 'l5'), { recursive: true });
      await writeFile(join(root, 'deep', 'l1', 'l2', 'l3', 'l4', 'l5', 'deepFile.js'), 'x');
      await mkdir(join(root, 'src', 'controllers'), { recursive: true });
      await writeFile(join(root, 'src', 'controllers', 'userController.js'), 'x');
      await mkdir(join(root, 'tests'), { recursive: true });
      await writeFile(join(root, 'tests', 'user.test.js'), 'x');
      await writeFile(join(root, 'package.json'), '{}');
      await writeFile(join(root, '.DS_Store'), 'system metadata');
      const { manager, project } = await registeredProject(root);
      const snapshot = await new ProjectStructureService(manager, {
        maxDepth: 4,
        maxEntries: 2000,
        maxManifestBytes: 64 * 1024,
        maxTotalManifestBytes: 512 * 1024,
        deadlineMs: 5000,
        maxRecordBytes: 128 * 1024,
      }).discover(project.grantId, manager.getSessionId(), project.workspaceId, project.projectId);

      expect(snapshot.status).toBe('PARTIAL');
      expect(snapshot.limitReached).toBe('MAX_DEPTH');
      expect(snapshot.entries.map((entry) => entry.relativePath)).toEqual([
        '',
        'deep',
        'deep/l1',
        'deep/l1/l2',
        'deep/l1/l2/l3',
        'deep/l1/l2/l3/l4',
        'package.json',
        'src',
        'src/controllers',
        'src/controllers/userController.js',
        'tests',
        'tests/user.test.js',
      ]);
      expect(snapshot.entries.map((entry) => entry.relativePath)).not.toContain('.DS_Store');
      expect(snapshot.entries.map((entry) => entry.relativePath)).not.toContain(
        'deep/l1/l2/l3/l4/l5/deepFile.js',
      );

      const deepSnapshot = await new ProjectStructureService(manager, {
        maxDepth: 4,
        maxEntries: 2000,
        maxManifestBytes: 64 * 1024,
        maxTotalManifestBytes: 512 * 1024,
        deadlineMs: 5000,
        maxRecordBytes: 128 * 1024,
      }).discover(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
        undefined,
        8,
      );
      expect(deepSnapshot.status).toBe('COMPLETED');
      expect(deepSnapshot.entries.map((entry) => entry.relativePath)).toContain(
        'deep/l1/l2/l3/l4/l5/deepFile.js',
      );
      expect(deepSnapshot.entries.map((entry) => entry.relativePath)).toContain('src');
      expect(deepSnapshot.entries.map((entry) => entry.relativePath)).toContain('package.json');
      expect(deepSnapshot.entries.map((entry) => entry.relativePath)).toContain('tests');

      await expect(
        new ProjectStructureService(manager).discover(
          project.grantId,
          manager.getSessionId(),
          project.workspaceId,
          project.projectId,
          undefined,
          6,
        ),
      ).resolves.toMatchObject({ status: 'FAILED', errors: ['INVALID_STRUCTURE_DEPTH'] });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('continues eligible siblings when the deep branch is encountered after them', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-structure-depth-after-'));
    try {
      await mkdir(join(root, 'src'), { recursive: true });
      await writeFile(join(root, 'src', 'server.js'), 'x');
      await mkdir(join(root, 'deep', 'l1', 'l2', 'l3', 'l4', 'l5'), { recursive: true });
      await writeFile(join(root, 'deep', 'l1', 'l2', 'l3', 'l4', 'l5', 'deepFile.js'), 'x');
      const { manager, project } = await registeredProject(root);
      const snapshot = await new ProjectStructureService(manager, {
        maxDepth: 4,
        maxEntries: 2000,
        maxManifestBytes: 64 * 1024,
        maxTotalManifestBytes: 512 * 1024,
        deadlineMs: 5000,
        maxRecordBytes: 128 * 1024,
      }).discover(project.grantId, manager.getSessionId(), project.workspaceId, project.projectId);

      expect(snapshot.status).toBe('PARTIAL');
      expect(snapshot.entries.map((entry) => entry.relativePath)).toContain('src/server.js');
      expect(snapshot.entries.map((entry) => entry.relativePath)).not.toContain(
        'deep/l1/l2/l3/l4/l5/deepFile.js',
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('fails closed for wrong scope and revoked grants', async () => {
    const root = await mkdtemp(join(tmpdir(), `devatlas-structure-scope-${randomUUID()}-`));
    try {
      const { manager, project } = await registeredProject(root);
      const service = new ProjectStructureService(manager);
      await expect(
        service.discover(
          project.grantId,
          manager.getSessionId(),
          'wrong-workspace',
          project.projectId,
        ),
      ).resolves.toMatchObject({ status: 'FAILED', errors: ['UNAUTHORIZED:WRONG_SCOPE'] });
      await manager.revokeProject(project.workspaceId, project.projectId);
      await expect(
        service.discover(
          project.grantId,
          manager.getSessionId(),
          project.workspaceId,
          project.projectId,
        ),
      ).resolves.toMatchObject({ status: 'FAILED', errors: ['UNAUTHORIZED:REVOKED_GRANT'] });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('suppresses structure evidence when access is revoked during traversal', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-structure-revocation-'));
    const hook = join(tmpdir(), `devatlas-structure-hook-${randomUUID()}`);
    try {
      await mkdir(join(root, 'nested'), { recursive: true });
      const { manager, project } = await registeredProject(root);
      process.env.DEVATLAS_SECURE_FS_TEST_HOOK = hook;
      const discovery = new ProjectStructureService(manager).discover(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      await waitForFile(`${hook}.before_directory_open.ready`);
      await manager.revokeProject(project.workspaceId, project.projectId);
      await writeFile(`${hook}.before_directory_open.release`, 'release');
      await expect(discovery).resolves.toMatchObject({
        status: 'CANCELLED',
        errors: ['ACCESS_REVOKED'],
        entries: [],
        evidence: [],
      });
    } finally {
      delete process.env.DEVATLAS_SECURE_FS_TEST_HOOK;
      await rm(root, { recursive: true, force: true });
      await rm(`${hook}.before_directory_open.ready`, { force: true });
      await rm(`${hook}.before_directory_open.release`, { force: true });
    }
  });
});
