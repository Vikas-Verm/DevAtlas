import { mkdir, mkdtemp, rm, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  CrossRepositoryRelationshipService,
  IncrementalKnowledgeService,
  ProjectStructureService,
  SourceAnalysisService,
  WorkspaceSessionManager,
} from '../src/index.js';

describe('session-scoped incremental knowledge', () => {
  it('coalesces same-project refreshes and reports bounded cache capacity', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-incremental-cache-'));
    const projectRoots: string[] = [root];
    try {
      await writeFile(join(root, 'main.ts'), 'export function cache() {}');
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Cache-0' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new IncrementalKnowledgeService(manager, source);
      const input = {
        grantId: registered.project.grantId,
        sessionId: manager.getSessionId(),
        workspaceId: registered.project.workspaceId,
        projectId: registered.project.projectId,
      };

      const first = service.update(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
      );
      const coalesced = service.update(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
      );
      expect(coalesced).toBe(first);
      expect((await first).state).toBe('CURRENT');

      for (let index = 1; index < 9; index += 1) {
        const projectRoot = await mkdtemp(join(tmpdir(), `devatlas-incremental-cache-${index}-`));
        projectRoots.push(projectRoot);
        const project = await manager.registerSelectedFolder(projectRoot, {
          projectName: `Cache-${index}`,
        });
        if (project.status !== 'REGISTERED') throw new Error('expected registration');
        await service.update(
          project.project.grantId,
          manager.getSessionId(),
          project.project.workspaceId,
          project.project.projectId,
        );
      }

      const oldest = service.getStatus(
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(oldest.state).toBe('NOT_ANALYZED');
      expect(oldest.cachedProjects).toBeLessThanOrEqual(oldest.cachedProjectLimit);
      expect(oldest.cacheBytes).toBeLessThanOrEqual(oldest.cacheByteLimit);

      const reacquired = await service.update(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
      );
      expect(reacquired.state).toBe('CURRENT');
      expect(reacquired.cacheEntries).toBeLessThanOrEqual(reacquired.cacheLimit);
      expect(reacquired.cacheBytes).toBeLessThanOrEqual(reacquired.cacheByteLimit);
    } finally {
      await Promise.all(
        projectRoots.map((projectRoot) => rm(projectRoot, { recursive: true, force: true })),
      );
    }
  });

  it('preserves parser facts across clean and incremental analysis for all source views', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-incremental-equivalence-'));
    try {
      await mkdir(join(root, 'src'));
      await writeFile(
        join(root, 'src', 'routes.ts'),
        "import { User } from './user'; export function route() { return User.findOne({}); }",
      );
      await writeFile(join(root, 'src', 'user.ts'), 'export class User {}');
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Equivalence' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const authorized = await source.authorize(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      if (authorized.status !== 'AUTHORIZED') throw new Error('expected authorization');
      const kinds = [
        'SYMBOLS',
        'DEPENDENCIES',
        'APPLICATION',
        'DATA_BOUNDARIES',
        'CONFIGURATION_RULES',
      ] as const;
      const entryIds = authorized.authorization.entryIds;
      for (const kind of kinds) {
        const clean = await source.analyze(
          authorized.authorization.authorizationId,
          entryIds,
          undefined,
          undefined,
          kind,
        );
        const reusable = new Map(
          clean.files.map((file) => [
            file.relativePath,
            { sha256: file.sha256, parser: file.parser },
          ]),
        );
        const incremental = await source.analyze(
          authorized.authorization.authorizationId,
          entryIds,
          undefined,
          reusable,
          kind,
        );
        expect(incremental.status).toBe(clean.status);
        expect(incremental.files).toEqual(clean.files);
        const normalizeCoverage = (coverage: typeof clean.coverage) => {
          if (!coverage) return coverage;
          const counts = Object.fromEntries(
            Object.entries(coverage.counts).filter(([key]) => key !== 'reusedCompatibleFacts'),
          );
          return { ...coverage, counts };
        };
        const cleanCoverage = normalizeCoverage(clean.coverage);
        const incrementalCoverage = normalizeCoverage(incremental.coverage);
        expect(incrementalCoverage).toEqual(cleanCoverage);
        expect(incremental.diagnostics).toEqual(clean.diagnostics);
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('reuses unchanged facts, reparses changes and confirms complete deletions', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-incremental-'));
    try {
      await mkdir(join(root, 'src'));
      await writeFile(join(root, 'src', 'stable.ts'), 'export function stable() {}');
      await writeFile(join(root, 'src', 'changed.ts'), 'export function before() {}');
      await writeFile(join(root, 'src', 'removed.ts'), 'export function removed() {}');
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Incremental' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new IncrementalKnowledgeService(manager, source);
      const input = {
        grantId: registered.project.grantId,
        sessionId: manager.getSessionId(),
        workspaceId: registered.project.workspaceId,
        projectId: registered.project.projectId,
      };
      const first = await service.update(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
      );
      expect(first.state).toBe('CURRENT');
      expect(first.reparsedFiles).toBe(3);
      expect(first.invalidatedFacts).toBe(0);
      expect(first.changeDetails).toHaveLength(3);
      expect(first.changeDetails.every((detail) => detail.classification === 'BASELINE')).toBe(
        true,
      );
      await writeFile(join(root, 'src', 'changed.ts'), 'export function after() {}');
      await unlink(join(root, 'src', 'removed.ts'));
      const second = await service.update(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
      );
      expect(second.state).toBe('CURRENT');
      expect(second.reusedFiles).toBe(1);
      expect(second.reparsedFiles).toBe(1);
      expect(second.changedFiles).toBe(1);
      expect(second.confirmedRemovedFiles).toBe(1);
      expect(second.invalidatedFacts).toBe(2);
      expect(second.previousSnapshotId).toBeDefined();
      expect(second.currentSnapshotId).not.toBe(second.previousSnapshotId);
      expect(second.changeDetails).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            relativePath: 'src/stable.ts',
            classification: 'UNCHANGED',
            processing: 'REUSED',
          }),
          expect.objectContaining({
            relativePath: 'src/changed.ts',
            classification: 'CHANGED',
            processing: 'REPARSED',
          }),
          expect.objectContaining({
            relativePath: 'src/removed.ts',
            classification: 'CONFIRMED_REMOVED',
            processing: 'NOT_OBSERVED',
          }),
        ]),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('distinguishes additions, renames and dependent edits without publishing stale facts', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-incremental-rename-'));
    try {
      await mkdir(join(root, 'src'));
      await writeFile(join(root, 'src', 'user.ts'), 'export class User {}');
      await writeFile(
        join(root, 'src', 'order.ts'),
        "import { User } from './user'; export function order() { return User; }",
      );
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Rename' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new IncrementalKnowledgeService(manager, source);
      const input = {
        grantId: registered.project.grantId,
        sessionId: manager.getSessionId(),
        workspaceId: registered.project.workspaceId,
        projectId: registered.project.projectId,
      };
      expect(
        (await service.update(input.grantId, input.sessionId, input.workspaceId, input.projectId))
          .state,
      ).toBe('CURRENT');

      await writeFile(join(root, 'src', 'account.ts'), 'export class Account {}');
      await unlink(join(root, 'src', 'user.ts'));
      await writeFile(
        join(root, 'src', 'order.ts'),
        "import { Account } from './account'; export function order() { return Account; }",
      );
      await writeFile(join(root, 'src', 'audit.ts'), 'export function audit() {}');

      const second = await service.update(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
      );
      expect(second.state).toBe('CURRENT');
      expect(second.addedFiles).toBe(2);
      expect(second.changedFiles).toBe(1);
      expect(second.confirmedRemovedFiles).toBe(1);
      expect(second.changeDetails).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ relativePath: 'src/account.ts', classification: 'ADDED' }),
          expect.objectContaining({ relativePath: 'src/audit.ts', classification: 'ADDED' }),
          expect.objectContaining({ relativePath: 'src/order.ts', classification: 'CHANGED' }),
          expect.objectContaining({
            relativePath: 'src/user.ts',
            classification: 'CONFIRMED_REMOVED',
          }),
        ]),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('returns a cancellation result without publishing a cache entry', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-incremental-cancel-'));
    try {
      await writeFile(join(root, 'main.ts'), 'export function cancel() {}');
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Cancel' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new IncrementalKnowledgeService(manager, source);
      const controller = new AbortController();
      controller.abort();
      const result = await service.update(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
        controller.signal,
      );
      expect(result.state).toBe('CANCELLED');
      expect(
        service.getStatus(registered.project.workspaceId, registered.project.projectId).state,
      ).toBe('NOT_ANALYZED');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('does not publish an unauthorized update or expose cached source content', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-incremental-revoke-'));
    try {
      await writeFile(join(root, 'main.ts'), 'export function safe() {}');
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Revoked' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new IncrementalKnowledgeService(manager, source);
      const first = await service.update(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(first.state).toBe('CURRENT');
      await manager.revokeProject(registered.project.workspaceId, registered.project.projectId);
      const denied = await service.update(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(denied.state).toBe('PERMISSION_DENIED');
      expect(JSON.stringify(denied)).not.toContain('export function safe');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('links independently authorized projects only through explicit package identity', async () => {
    const manager = new WorkspaceSessionManager();
    const leftRoot = await mkdtemp(join(tmpdir(), 'devatlas-cross-left-'));
    const rightRoot = await mkdtemp(join(tmpdir(), 'devatlas-cross-right-'));
    const duplicateRoot = await mkdtemp(join(tmpdir(), 'devatlas-cross-duplicate-'));
    try {
      const left = await manager.registerSelectedFolder(leftRoot, { projectName: 'Consumer' });
      const right = await manager.registerSelectedFolder(rightRoot, { projectName: 'Library' });
      if (left.status !== 'REGISTERED' || right.status !== 'REGISTERED')
        throw new Error('expected registrations');
      const service = new CrossRepositoryRelationshipService(manager);
      service.registerObservation({
        observationId: 'consumer-revision',
        projectId: left.project.projectId,
        status: 'COMPLETED',
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        fileCount: 1,
        directoryCount: 0,
        extensionDistribution: {},
        languageHints: ['TypeScript'],
        manifests: [],
        declaredFrameworks: [],
        gitMarkerPresent: false,
        evidence: [],
        adapterEvidence: [],
        extensionEvidence: {},
        limits: {
          maxDepth: 8,
          maxEntries: 2000,
          maxManifestBytes: 1,
          maxTotalManifestBytes: 1,
          deadlineMs: 1,
        },
        errors: [],
      });
      service.registerObservation({
        observationId: 'library-revision',
        projectId: right.project.projectId,
        status: 'COMPLETED',
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        fileCount: 1,
        directoryCount: 0,
        extensionDistribution: {},
        languageHints: ['TypeScript'],
        manifests: [
          {
            path: 'package.json',
            kind: 'package.json',
            packageIdentity: '@demo/library',
            declaredFrameworks: [],
            declaredLanguages: [],
          },
        ],
        declaredFrameworks: [],
        gitMarkerPresent: false,
        evidence: [],
        adapterEvidence: [],
        extensionEvidence: {},
        limits: {
          maxDepth: 8,
          maxEntries: 2000,
          maxManifestBytes: 1,
          maxTotalManifestBytes: 1,
          deadlineMs: 1,
        },
        errors: [],
      });
      service.registerDependencies({
        schemaVersion: '1.0',
        authorizationId: 'synthetic',
        workspaceId: left.project.workspaceId,
        projectId: left.project.projectId,
        snapshotId: 'consumer-source-revision',
        status: 'COMPLETED',
        relationships: [
          {
            projectId: left.project.projectId,
            snapshotId: 'consumer-source-revision',
            sourceRevision: 'sha',
            relativeSourcePath: 'src/main.ts',
            relationshipType: 'IMPORT',
            dependencyTarget: '@demo/library',
            sourceLocation: {
              startLine: 1,
              startColumn: 1,
              endLine: 1,
              endColumn: 2,
              startOffset: 0,
              endOffset: 1,
            },
            resolutionStatus: 'EXTERNAL',
            detectionReason: 'synthetic',
            limitations: [],
          },
        ],
        internalRelationshipCount: 0,
        externalDependencyCount: 1,
        unresolvedRelationshipCount: 0,
        analyzedFileCount: 1,
        rejectedEntries: [],
        diagnostics: [],
        limitations: [],
      });
      expect(service.list(left.project.workspaceId, left.project.projectId)).toMatchObject([
        {
          targetProjectId: right.project.projectId,
          packageIdentity: '@demo/library',
          status: 'SUPPORTED',
        },
      ]);
      const duplicate = await manager.registerSelectedFolder(duplicateRoot, {
        projectName: 'Duplicate Library',
      });
      if (duplicate.status !== 'REGISTERED') throw new Error('expected duplicate registration');
      service.registerObservation({
        observationId: 'duplicate-revision',
        projectId: duplicate.project.projectId,
        status: 'COMPLETED',
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        fileCount: 1,
        directoryCount: 0,
        extensionDistribution: {},
        languageHints: [],
        manifests: [
          {
            path: 'package.json',
            kind: 'package.json',
            packageIdentity: '@demo/library',
            declaredFrameworks: [],
            declaredLanguages: [],
          },
        ],
        declaredFrameworks: [],
        gitMarkerPresent: false,
        evidence: [],
        adapterEvidence: [],
        extensionEvidence: {},
        limits: {
          maxDepth: 8,
          maxEntries: 2000,
          maxManifestBytes: 1,
          maxTotalManifestBytes: 1,
          deadlineMs: 1,
        },
        errors: [],
      });
      expect(service.list(left.project.workspaceId, left.project.projectId)).toEqual([]);
      await manager.revokeProject(duplicate.project.workspaceId, duplicate.project.projectId);
      expect(service.list(left.project.workspaceId, left.project.projectId)).toMatchObject([
        expect.objectContaining({ status: 'SUPPORTED', targetProjectId: right.project.projectId }),
      ]);
      await manager.revokeProject(right.project.workspaceId, right.project.projectId);
      expect(service.list(left.project.workspaceId, left.project.projectId)).toEqual([]);
    } finally {
      await rm(leftRoot, { recursive: true, force: true });
      await rm(rightRoot, { recursive: true, force: true });
      await rm(duplicateRoot, { recursive: true, force: true });
    }
  });
});
