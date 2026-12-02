import { describe, expect, it } from 'vitest';
import {
  WorkspaceSessionManager,
  validateWorkspaceSelectionRequest,
  type DirectoryAdapter,
} from '../src/workspace.js';

function adapter(paths: Record<string, 'directory' | 'file'>): DirectoryAdapter {
  return {
    realpath: async (path) => {
      const canonical = path === '/alias/project' ? '/tmp/project' : path;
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
      value: { workspaceName: 'Local workspace', role: 'BACKEND' },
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
    expect(manager.revokeProject(workspaceId, projectId)).toBe(true);
    expect(
      manager.authorize(grantId, manager.getSessionId(), workspaceId, projectId, 'READ_SOURCE'),
    ).toEqual({
      allowed: false,
      code: 'REVOKED_GRANT',
    });
    manager.cleanup();
    expect(manager.getState().projects[0]?.sessionState).toBe('REVOKED');
  });
});
