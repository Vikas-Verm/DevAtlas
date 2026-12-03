import { describe, expect, it, vi } from 'vitest';
import { WorkspaceSessionManager, type DirectoryAdapter } from '@devatlas/core-engine';
import {
  createWorkspaceIpcHandlers,
  isTrustedRendererOrigin,
  type WorkspaceIpcEvent,
} from '../src/main/workspace-ipc.js';

function event(url = 'file:///apps/desktop/index.html'): WorkspaceIpcEvent {
  const frame = { url };
  return { sender: { id: 7, mainFrame: frame }, senderFrame: frame };
}

function manager(): WorkspaceSessionManager {
  const directories: DirectoryAdapter = {
    realpath: async (value) => value,
    stat: async () => ({ isDirectory: () => true }),
  };
  return new WorkspaceSessionManager(directories);
}

describe('workspace IPC boundary', () => {
  it('uses the native dialog path and supports cancellation without registration', async () => {
    const showOpenDialog = vi.fn().mockResolvedValue({ canceled: true, filePaths: [] });
    const handlers = createWorkspaceIpcHandlers(
      manager(),
      { showOpenDialog },
      { fromWebContents: () => ({}) },
      (url) => isTrustedRendererOrigin(url, undefined, 'file:///apps/desktop/index.html'),
    );
    await expect(
      handlers.selectFolder(event(), { projectName: 'ignored path input' }),
    ).resolves.toEqual({
      status: 'CANCELLED',
    });
    expect(showOpenDialog).toHaveBeenCalledOnce();
  });

  it('never treats a renderer path as authorization and rejects untrusted frames', async () => {
    const showOpenDialog = vi.fn().mockResolvedValue({
      canceled: false,
      filePaths: ['/tmp/approved-by-native-dialog'],
    });
    const session = manager();
    const handlers = createWorkspaceIpcHandlers(
      session,
      { showOpenDialog },
      { fromWebContents: () => ({}) },
      (url) => isTrustedRendererOrigin(url, undefined, 'file:///apps/desktop/index.html'),
    );
    const result = await handlers
      .selectFolder(event(), {
        path: '/private/renderer-supplied-path',
        role: 'BACKEND',
      })
      .catch((error: Error) => error);
    expect(result).toBeInstanceOf(Error);
    expect(showOpenDialog).not.toHaveBeenCalled();
    expect(session.getState().projects).toHaveLength(0);
    expect(() =>
      handlers.list({ sender: { id: 7, mainFrame: {} }, senderFrame: { url: 'file://' } }),
    ).toThrow('PERMISSION_DENIED');
  });

  it('rejects remote origins and supports registration and revocation through allowlisted handlers', async () => {
    expect(
      isTrustedRendererOrigin('https://example.com', undefined, 'file:///apps/desktop/index.html'),
    ).toBe(false);
    expect(
      isTrustedRendererOrigin(
        'file:///tmp/other.html',
        undefined,
        'file:///apps/desktop/index.html',
      ),
    ).toBe(false);
    expect(
      isTrustedRendererOrigin(
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5173/',
        'file:///apps/desktop/index.html',
      ),
    ).toBe(true);
    const session = manager();
    const handlers = createWorkspaceIpcHandlers(
      session,
      {
        showOpenDialog: vi.fn().mockResolvedValue({ canceled: false, filePaths: ['/tmp/project'] }),
      },
      { fromWebContents: () => ({}) },
      (url) => isTrustedRendererOrigin(url, undefined, 'file:///apps/desktop/index.html'),
    );
    const registered = await handlers.selectFolder(event(), { role: 'FULL_STACK' });
    expect(registered).toMatchObject({ status: 'REGISTERED' });
    if (registered.status !== 'REGISTERED') throw new Error('expected registration');
    await expect(
      handlers.disconnect(event(), {
        workspaceId: registered.project.workspaceId,
        projectId: registered.project.projectId,
      }),
    ).resolves.toMatchObject({ projects: [{ sessionState: 'REVOKED' }] });
  });

  it('exposes core status only through the trusted renderer boundary', () => {
    const handlers = createWorkspaceIpcHandlers(
      manager(),
      { showOpenDialog: vi.fn() },
      { fromWebContents: () => ({}) },
      (url) => isTrustedRendererOrigin(url, undefined, 'file:///apps/desktop/index.html'),
      undefined,
      { getStatus: () => ({ state: 'READY', protocolVersion: '1.0' }) },
    );
    expect(handlers.coreStatus(event())).toEqual({ state: 'READY', protocolVersion: '1.0' });
    expect(() => handlers.coreStatus(event('https://example.com'))).toThrow('PERMISSION_DENIED');
  });
});
