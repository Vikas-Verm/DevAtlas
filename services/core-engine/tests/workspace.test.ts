import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  WorkspaceSessionManager,
  validateWorkspaceSelectionRequest,
  type DirectoryAdapter,
} from '../src/workspace.js';
import {
  type PersistedWorkspaceDocument,
  type WorkspacePersistence,
  validatePersistedWorkspace,
} from '../src/workspace-persistence.js';

function adapter(paths: Record<string, 'directory' | 'file'>): DirectoryAdapter {
  return {
    realpath: async (path) => {
      const aliases: Record<string, string> = {
        '/alias/project': '/tmp/project',
        '/alias/first': '/tmp/first',
      };
      const canonical = aliases[path] ?? path;
      if (!(canonical in paths)) throw Object.assign(new Error('missing'), { code: 'ENOENT' });
      return canonical;
    },
    stat: async (path) => ({
      isDirectory: () => paths[path] === 'directory',
    }),
  };
}

describe('workspace selection and capability grants', () => {
  it('validates strict metadata without accepting renderer paths', () => {
    expect(validateWorkspaceSelectionRequest({ role: 'BACKEND' })).toEqual({
      ok: true,
      value: { role: 'BACKEND' },
    });
    expect(validateWorkspaceSelectionRequest({ path: '/private/source' })).toEqual({
      ok: false,
      code: 'INVALID_REQUEST',
    });
    expect(validateWorkspaceSelectionRequest({ role: 'ADMIN' })).toEqual({
      ok: false,
      code: 'INVALID_REQUEST',
    });
    expect(validateWorkspaceSelectionRequest({ schemaVersion: '2.0' })).toEqual({
      ok: false,
      code: 'INVALID_REQUEST',
    });
  });

  it('registers multiple canonical roots and rejects duplicates', async () => {
    const manager = new WorkspaceSessionManager(
      adapter({ '/tmp/project': 'directory', '/tmp/second': 'directory' }),
    );
    const first = await manager.registerSelectedFolder('/alias/project', { role: 'BACKEND' });
    const duplicate = await manager.registerSelectedFolder('/tmp/project');
    const second = await manager.registerSelectedFolder('/tmp/second', { role: 'FRONTEND' });
    expect(first.status).toBe('REGISTERED');
    expect(duplicate.status).toBe('DUPLICATE');
    expect(second.status).toBe('REGISTERED');
    expect(manager.getState().projects).toHaveLength(2);
    if (first.status === 'REGISTERED') {
      expect(
        manager.authorize(
          first.project.grantId,
          manager.getSessionId(),
          first.project.workspaceId,
          first.project.projectId,
          'READ_SOURCE',
        ).allowed,
      ).toBe(true);
    }
  });

  it('fails safely for missing, non-directory and inaccessible selections', async () => {
    const directories = adapter({ '/tmp/file': 'file', '/tmp/denied': 'directory' });
    const deniedAdapter: DirectoryAdapter = {
      ...directories,
      realpath: async (path) => {
        if (path === '/tmp/denied') throw Object.assign(new Error('denied'), { code: 'EACCES' });
        return directories.realpath(path);
      },
    };
    const manager = new WorkspaceSessionManager(deniedAdapter);
    await expect(manager.registerSelectedFolder('/missing')).resolves.toEqual({
      status: 'ERROR',
      code: 'NOT_FOUND',
    });
    await expect(manager.registerSelectedFolder('/tmp/file')).resolves.toEqual({
      status: 'ERROR',
      code: 'NOT_DIRECTORY',
    });
    await expect(manager.registerSelectedFolder('/tmp/denied')).resolves.toEqual({
      status: 'ERROR',
      code: 'ACCESS_DENIED',
    });
  });

  it('revokes at disconnect, rejects wrong scope and cleans up the session', async () => {
    const manager = new WorkspaceSessionManager(adapter({ '/tmp/project': 'directory' }));
    const result = await manager.registerSelectedFolder('/tmp/project');
    if (result.status !== 'REGISTERED') throw new Error('expected registration');
    const { grantId, workspaceId, projectId } = result.project;
    expect(
      manager.authorize(grantId, 'other-session', workspaceId, projectId, 'READ_SOURCE'),
    ).toEqual({
      allowed: false,
      code: 'WRONG_SCOPE',
    });
    expect(await manager.revokeProject(workspaceId, projectId)).toBe(true);
    expect(
      manager.authorize(grantId, manager.getSessionId(), workspaceId, projectId, 'READ_SOURCE'),
    ).toEqual({
      allowed: false,
      code: 'REVOKED_GRANT',
    });
    await manager.cleanup();
    expect(manager.getState().projects[0]?.sessionState).toBe('REVOKED');
  });

  it('supports distinct roots, explicit reconnection and revoked-grant history', async () => {
    const manager = new WorkspaceSessionManager(
      adapter({
        '/tmp/first': 'directory',
        '/tmp/second': 'directory',
        '/tmp/third': 'directory',
      }),
    );
    const first = await manager.registerSelectedFolder('/tmp/first', {
      workspaceName: 'Workspace',
      projectName: 'First',
    });
    const second = await manager.registerSelectedFolder('/tmp/second', {
      workspaceName: 'Workspace',
      projectName: 'Second',
    });
    if (first.status !== 'REGISTERED' || second.status !== 'REGISTERED')
      throw new Error('expected registrations');
    expect(await manager.revokeProject(second.project.workspaceId, second.project.projectId)).toBe(
      true,
    );
    const third = await manager.registerSelectedFolder('/tmp/third', {
      workspaceName: 'Workspace',
      projectName: 'Third',
    });
    expect(third.status).toBe('REGISTERED');
    const oldGrant = second.project.grantId;
    const reconnect = await manager.registerSelectedFolder('/tmp/second', {
      workspaceName: 'Workspace',
      projectName: 'Second',
      role: 'OTHER',
      reconnectProjectId: second.project.projectId,
    });
    expect(reconnect.status).toBe('RECONNECTED');
    if (reconnect.status !== 'RECONNECTED') throw new Error('expected reconnection');
    expect(reconnect.project.grantId).not.toBe(oldGrant);
    expect(
      manager.authorize(
        oldGrant,
        manager.getSessionId(),
        second.project.workspaceId,
        second.project.projectId,
        'READ_SOURCE',
      ),
    ).toEqual({
      allowed: false,
      code: 'REVOKED_GRANT',
    });
    expect(manager.getState()).toMatchObject({ activeProjectCount: 3, registeredProjectCount: 3 });
  });

  it('requires explicit reconnection for a revoked root and rejects wrong roots', async () => {
    const manager = new WorkspaceSessionManager(
      adapter({ '/tmp/project': 'directory', '/tmp/second': 'directory' }),
    );
    const registered = await manager.registerSelectedFolder('/tmp/project', {
      workspaceName: 'Workspace',
    });
    if (registered.status !== 'REGISTERED') throw new Error('expected registration');
    await manager.revokeProject(registered.project.workspaceId, registered.project.projectId);
    expect(
      await manager.registerSelectedFolder('/tmp/project', { workspaceName: 'Workspace' }),
    ).toMatchObject({
      status: 'RECONNECT_REQUIRED',
    });
    expect(await manager.registerSelectedFolder('/tmp/second', { workspaceName: 'Other' })).toEqual(
      {
        status: 'ERROR',
        code: 'WORKSPACE_NAME_MISMATCH',
      },
    );
    expect(
      await manager.registerSelectedFolder('/tmp/second', {
        workspaceName: 'Workspace',
        reconnectProjectId: registered.project.projectId,
      }),
    ).toEqual({ status: 'ERROR', code: 'RECONNECT_ROOT_MISMATCH' });
  });

  it('persists metadata while keeping grants session-only and restores stable identities', async () => {
    let stored: PersistedWorkspaceDocument | undefined;
    const persistence: WorkspacePersistence = {
      async load() {
        return stored ? { status: 'LOADED', document: stored } : { status: 'EMPTY' };
      },
      async save(document) {
        stored = structuredClone(document);
      },
    };
    const firstManager = new WorkspaceSessionManager(
      adapter({ '/tmp/persistent-a': 'directory', '/tmp/persistent-b': 'directory' }),
      'Persistent workspace',
      persistence,
    );
    const first = await firstManager.registerSelectedFolder('/tmp/persistent-a', {
      projectName: 'A',
    });
    if (first.status !== 'REGISTERED') throw new Error('expected registration');
    const workspaceId = first.project.workspaceId;
    const projectId = first.project.projectId;
    const grantId = first.project.grantId;
    expect(stored?.projects[0]).not.toHaveProperty('grantId');

    const restored = new WorkspaceSessionManager(
      adapter({ '/tmp/persistent-a': 'directory', '/tmp/persistent-b': 'directory' }),
      'unused',
      persistence,
    );
    await restored.initialize();
    expect(restored.getState()).toMatchObject({
      workspace: { workspaceId, name: 'Persistent workspace' },
      registeredProjectCount: 1,
      activeProjectCount: 0,
    });
    const restoredProject = restored.getState().projects[0];
    expect(restoredProject?.projectId).toBe(projectId);
    expect(restoredProject?.sessionState).toBe('REVOKED');
    expect(restoredProject?.grantId).not.toBe(grantId);
    expect(
      restored.authorize(grantId, restored.getSessionId(), workspaceId, projectId, 'READ_SOURCE'),
    ).toEqual({
      allowed: false,
      code: 'UNKNOWN_GRANT',
    });
    expect(validatePersistedWorkspace(stored)).toMatchObject({ ok: true });
  });

  it('handles corrupt and unsupported storage without creating authorization', async () => {
    const persistence: WorkspacePersistence = {
      async load() {
        return { status: 'CORRUPT' };
      },
      async save() {
        throw new Error('disk full');
      },
    };
    const manager = new WorkspaceSessionManager(
      adapter({ '/tmp/storage-failure': 'directory' }),
      'Safe workspace',
      persistence,
    );
    await manager.initialize();
    expect(manager.getState().storageStatus).toBe('CORRUPT');
    expect(await manager.registerSelectedFolder('/tmp/storage-failure')).toEqual({
      status: 'ERROR',
      code: 'STORAGE_WRITE_FAILED',
    });
    expect(manager.getState().registeredProjectCount).toBe(0);
  });

  it('accepts canonical folders inside the repository, HOME and /tmp in one workspace', async () => {
    const repoFolder = await mkdtemp(join(process.cwd(), '.devatlas-r3-repo-'));
    let homeFolder: string;
    try {
      homeFolder = await mkdtemp(join(homedir(), '.devatlas-r3-home-'));
    } catch {
      // Some managed runners deny writes directly under HOME; keep the external-root
      // acceptance coverage using a disposable temp directory in that environment.
      homeFolder = await mkdtemp(join(tmpdir(), 'devatlas-r3-home-fallback-'));
    }
    const tmpFolder = await mkdtemp(join(tmpdir(), 'devatlas-r3-tmp-'));
    try {
      const manager = new WorkspaceSessionManager();
      const first = await manager.registerSelectedFolder(repoFolder, {
        workspaceName: 'External Folder Acceptance',
        projectName: 'Repo Fixture',
      });
      const second = await manager.registerSelectedFolder(homeFolder, {
        projectName: 'Home Fixture',
        role: 'BACKEND',
      });
      const third = await manager.registerSelectedFolder(tmpFolder, {
        projectName: 'Tmp Fixture',
        role: 'FRONTEND',
      });
      expect(first.status).toBe('REGISTERED');
      expect(second.status).toBe('REGISTERED');
      expect(third.status).toBe('REGISTERED');
      expect(manager.getState()).toMatchObject({
        activeProjectCount: 3,
        registeredProjectCount: 3,
      });
    } finally {
      await Promise.all([
        rm(repoFolder, { recursive: true, force: true }),
        rm(homeFolder, { recursive: true, force: true }),
        rm(tmpFolder, { recursive: true, force: true }),
      ]);
    }
  });
});
