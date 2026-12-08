import { mkdir, mkdtemp, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it, vi } from 'vitest';
import {
  ProjectObservationService,
  ProjectStructureService,
  SourceAnalysisService,
  DependencyAnalysisService,
  ApplicationAnalysisService,
  DataBoundariesAnalysisService,
  ConfigurationRulesAnalysisService,
  WorkspaceSessionManager,
  type DirectoryAdapter,
} from '@devatlas/core-engine';
import {
  createWorkspaceIpcHandlers,
  isTrustedRendererOrigin,
  type WorkspaceIpcEvent,
} from '../src/main/workspace-ipc.js';
import { buildDependencyAnalysisRequest } from '../src/renderer/dependency-contract.js';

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

  it('keeps observe and structure request contracts compatible with the native services', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-ipc-runtime-'));
    try {
      await writeFile(join(root, 'package.json'), '{}');
      await mkdir(join(root, 'src'), { recursive: true });
      await writeFile(join(root, 'src', 'main.ts'), 'export const main = true;');
      const session = new WorkspaceSessionManager({ realpath, stat });
      const registered = await session.registerSelectedFolder(root, { projectName: 'IPC runtime' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const handlers = createWorkspaceIpcHandlers(
        session,
        { showOpenDialog: vi.fn() },
        { fromWebContents: () => ({}) },
        (url) => isTrustedRendererOrigin(url, undefined, 'file:///apps/desktop/index.html'),
        new ProjectObservationService(session),
        undefined,
        new ProjectStructureService(session),
      );
      const input = {
        workspaceId: registered.project.workspaceId,
        projectId: registered.project.projectId,
        grantId: registered.project.grantId,
      };
      const observation = await handlers.observe(event(), input);
      const structure = await handlers.discoverStructure(event(), { ...input, maxDepth: 8 });
      expect(observation).toMatchObject({ status: 'COMPLETED' });
      expect(structure).toMatchObject({ status: 'COMPLETED' });
      if (
        typeof observation !== 'object' ||
        observation === null ||
        typeof structure !== 'object' ||
        structure === null
      )
        throw new Error('expected observation and structure results');
      const observationResult = observation as { fileCount: number; directoryCount: number };
      const structureResult = structure as {
        entries: Array<{ kind: string; relativePath: string }>;
      };
      expect(observationResult.fileCount).toBe(
        structureResult.entries.filter((entry) => entry.kind === 'FILE').length,
      );
      expect(observationResult.directoryCount).toBe(
        structureResult.entries.filter(
          (entry) => entry.kind === 'DIRECTORY' && entry.relativePath !== '',
        ).length,
      );
      await expect(handlers.discoverStructure(event(), input)).rejects.toThrow('VALIDATION_ERROR');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('requires explicit source authorization and accepts only trusted entry IDs', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-ipc-source-'));
    try {
      await writeFile(join(root, 'main.ts'), 'function main() {}');
      const session = new WorkspaceSessionManager({ realpath, stat });
      const registered = await session.registerSelectedFolder(root, { projectName: 'IPC source' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(session);
      const handlers = createWorkspaceIpcHandlers(
        session,
        { showOpenDialog: vi.fn() },
        { fromWebContents: () => ({}) },
        (url) => isTrustedRendererOrigin(url, undefined, 'file:///apps/desktop/index.html'),
        undefined,
        undefined,
        structures,
        new SourceAnalysisService(session, structures),
        new DependencyAnalysisService(new SourceAnalysisService(session, structures)),
        new ApplicationAnalysisService(new SourceAnalysisService(session, structures)),
        new DataBoundariesAnalysisService(new SourceAnalysisService(session, structures)),
        new ConfigurationRulesAnalysisService(new SourceAnalysisService(session, structures)),
      );
      const input = {
        workspaceId: registered.project.workspaceId,
        projectId: registered.project.projectId,
        grantId: registered.project.grantId,
      };
      const authorization = await handlers.authorizeSourceAnalysis(event(), input);
      expect(authorization).toMatchObject({ status: 'AUTHORIZED' });
      if (
        typeof authorization !== 'object' ||
        authorization === null ||
        !('authorization' in authorization) ||
        typeof authorization.authorization !== 'object' ||
        authorization.authorization === null
      )
        throw new Error('expected source authorization');
      const token = authorization.authorization as { authorizationId: string; entryIds: string[] };
      const analysis = await handlers.analyzeSymbols(event(), {
        authorizationId: token.authorizationId,
        entryIds: token.entryIds,
      });
      expect(analysis).toMatchObject({ status: 'COMPLETED' });
      const emptySelection = await handlers.analyzeSymbols(event(), {
        authorizationId: token.authorizationId,
        entryIds: [],
      });
      if (token.entryIds.length === 0) {
        expect(emptySelection).toMatchObject({ status: 'COMPLETED' });
      } else {
        expect(emptySelection).toMatchObject({
          status: 'FAILED',
          diagnostics: expect.arrayContaining(['SOURCE_ENTRY_NOT_AUTHORIZED']),
        });
      }
      await expect(
        handlers.analyzeSymbols(event(), {
          authorizationId: token.authorizationId,
          entryIds: [`${registered.project.projectId}:outside.ts`],
        }),
      ).resolves.toMatchObject({
        status: 'FAILED',
        diagnostics: ['SOURCE_ENTRY_NOT_AUTHORIZED'],
      });
      const dependencyAuthorization = await handlers.authorizeDependencyAnalysis(event(), input);
      expect(dependencyAuthorization).toMatchObject({ status: 'AUTHORIZED' });
      if (
        typeof dependencyAuthorization !== 'object' ||
        dependencyAuthorization === null ||
        !('authorization' in dependencyAuthorization)
      )
        throw new Error('expected dependency authorization');
      const dependencyToken = dependencyAuthorization.authorization as {
        authorizationId: string;
        entryIds: string[];
        sourceAuthorization: { entryIds: string[] };
      };
      const rendererRequest = buildDependencyAnalysisRequest(dependencyToken);
      expect(rendererRequest).toEqual({
        authorizationId: dependencyToken.authorizationId,
        entryIds: dependencyToken.entryIds,
      });
      await expect(handlers.analyzeDependencies(event(), rendererRequest)).resolves.toMatchObject({
        status: 'COMPLETED',
      });
      const applicationAuthorization = await handlers.authorizeApplicationAnalysis(event(), input);
      expect(applicationAuthorization).toMatchObject({ status: 'AUTHORIZED' });
      if (
        typeof applicationAuthorization !== 'object' ||
        applicationAuthorization === null ||
        !('authorization' in applicationAuthorization)
      )
        throw new Error('expected application authorization');
      const applicationToken = applicationAuthorization.authorization as {
        authorizationId: string;
        entryIds: string[];
      };
      await expect(
        handlers.analyzeApplication(event(), {
          authorizationId: applicationToken.authorizationId,
          entryIds: applicationToken.entryIds,
        }),
      ).resolves.toMatchObject({ status: 'COMPLETED' });
      const dataAuthorization = await handlers.authorizeDataBoundaries(event(), input);
      expect(dataAuthorization).toMatchObject({ status: 'AUTHORIZED' });
      if (
        typeof dataAuthorization !== 'object' ||
        dataAuthorization === null ||
        !('authorization' in dataAuthorization)
      )
        throw new Error('expected data boundaries authorization');
      const dataToken = dataAuthorization.authorization as {
        authorizationId: string;
        entryIds: string[];
      };
      await expect(
        handlers.analyzeDataBoundaries(event(), {
          authorizationId: dataToken.authorizationId,
          entryIds: dataToken.entryIds,
        }),
      ).resolves.toMatchObject({ status: 'COMPLETED' });
      const configurationRulesAuthorization = await handlers.authorizeConfigurationRules(
        event(),
        input,
      );
      expect(configurationRulesAuthorization).toMatchObject({ status: 'AUTHORIZED' });
      if (
        typeof configurationRulesAuthorization !== 'object' ||
        configurationRulesAuthorization === null ||
        !('authorization' in configurationRulesAuthorization)
      )
        throw new Error('expected configuration and rules authorization');
      const configurationRulesToken = configurationRulesAuthorization.authorization as {
        authorizationId: string;
        entryIds: string[];
      };
      await expect(
        handlers.analyzeConfigurationRules(event(), {
          authorizationId: configurationRulesToken.authorizationId,
          entryIds: configurationRulesToken.entryIds,
        }),
      ).resolves.toMatchObject({ status: 'COMPLETED' });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
