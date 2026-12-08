import { link, mkdir, mkdtemp, rm, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  ProjectStructureService,
  SourceAnalysisService,
  WorkspaceSessionManager,
} from '../src/index.js';

async function connectedProject(root: string) {
  const manager = new WorkspaceSessionManager();
  const selected = await manager.registerSelectedFolder(root, { projectName: 'Synthetic source' });
  if (selected.status !== 'REGISTERED') throw new Error('expected registered project');
  return { manager, project: selected.project };
}

describe('authorized synthetic source analysis', () => {
  it('accepts an authorized empty source scope without fabricating a validation failure', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-source-analysis-empty-'));
    try {
      const { manager, project } = await connectedProject(root);
      const service = new SourceAnalysisService(manager, new ProjectStructureService(manager));
      const authorization = await service.authorize(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(authorization.status).toBe('AUTHORIZED');
      if (authorization.status !== 'AUTHORIZED') return;
      expect(authorization.authorization.entryIds).toEqual([]);
      const result = await service.analyze(authorization.authorization.authorizationId, []);
      expect(result).toMatchObject({
        status: 'COMPLETED',
        files: [],
        analyzedEntryCount: 0,
        rejectedEntries: [],
        diagnostics: [],
        coverage: {
          state: 'COMPLETE_WITHIN_SCOPE',
          counts: {
            observedStructureEntries: 1,
            eligibleSourceFiles: 0,
            acquiredInputs: 0,
            parsedInputs: 0,
          },
        },
      });
      expect(result.coverage?.ratio).toBeUndefined();
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('publishes sanitized parser diagnostics for malformed TypeScript', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-source-analysis-parse-'));
    try {
      await writeFile(join(root, 'broken.ts'), 'export function broken( {\n');
      const { manager, project } = await connectedProject(root);
      const service = new SourceAnalysisService(manager, new ProjectStructureService(manager));
      const authorization = await service.authorize(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(authorization.status).toBe('AUTHORIZED');
      if (authorization.status !== 'AUTHORIZED') return;
      const result = await service.analyze(
        authorization.authorization.authorizationId,
        authorization.authorization.entryIds,
      );
      expect(result.status).toBe('PARTIAL');
      expect(result.diagnostics).toContain('PARSER_DIAGNOSTIC:broken.ts');
      expect(result.coverage?.diagnostics).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            category: 'PARSE_FAILURE',
            relativeSourcePath: 'broken.ts',
          }),
        ]),
      );
      expect(JSON.stringify(result)).not.toContain('export function broken');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('acquires and parses only selected source entries from a current structure snapshot', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-source-analysis-'));
    try {
      await mkdir(join(root, 'src'));
      await writeFile(join(root, 'src', 'server.ts'), 'export class Server { start() {} }\n');
      await writeFile(join(root, 'README.md'), 'not parseable source');
      const { manager, project } = await connectedProject(root);
      const structures = new ProjectStructureService(manager);
      const service = new SourceAnalysisService(manager, structures);
      const authorization = await service.authorize(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(authorization.status).toBe('AUTHORIZED');
      if (authorization.status !== 'AUTHORIZED') return;
      const sourceEntry = authorization.snapshot.entries.find(
        (entry) => entry.relativePath === 'src/server.ts',
      );
      expect(sourceEntry).toBeDefined();
      const result = await service.analyze(authorization.authorization.authorizationId, [
        sourceEntry!.entryId,
      ]);
      expect(result.status).toBe('COMPLETED');
      expect(result.files[0]?.relativePath).toBe('src/server.ts');
      expect(result.files[0]?.parser.symbols.map((symbol) => symbol.name)).toEqual([
        'Server',
        'start',
      ]);
      expect(JSON.stringify(result)).not.toContain('export class Server');
      expect(result.files[0]?.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(result.coverage).toMatchObject({
        analysisKind: 'SYMBOLS',
        state: 'COMPLETE_WITHIN_SCOPE',
        counts: {
          observedStructureEntries: 4,
          eligibleSourceFiles: 1,
          acquiredInputs: 1,
          parsedInputs: 1,
          excludedByPolicy: 1,
        },
      });
      expect(result.coverage?.ratio?.percent).toBe(100);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('rejects entry IDs outside the authorized snapshot and suppresses revoked results', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-source-analysis-revoked-'));
    try {
      await writeFile(join(root, 'main.js'), 'function main() {}');
      const { manager, project } = await connectedProject(root);
      const structures = new ProjectStructureService(manager);
      const service = new SourceAnalysisService(manager, structures);
      const authorization = await service.authorize(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(authorization.status).toBe('AUTHORIZED');
      if (authorization.status !== 'AUTHORIZED') return;
      const unauthorized = await service.analyze(authorization.authorization.authorizationId, [
        `${project.projectId}:outside.ts`,
      ]);
      expect(unauthorized.status).toBe('FAILED');
      expect(unauthorized.diagnostics).toContain('SOURCE_ENTRY_NOT_AUTHORIZED');
      await manager.revokeProject(project.workspaceId, project.projectId);
      const revoked = await service.analyze(
        authorization.authorization.authorizationId,
        authorization.authorization.entryIds.slice(0, 1),
      );
      expect(revoked.status).toBe('CANCELLED');
      expect(revoked.files).toEqual([]);
      expect(revoked.coverage?.state).toBe('PERMISSION_DENIED');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('rejects a changed source identity instead of publishing replacement bytes', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-source-analysis-identity-'));
    const original = join(root, 'main.ts');
    const moved = join(root, 'main.original.ts');
    try {
      await writeFile(original, 'function original() {}');
      const { manager, project } = await connectedProject(root);
      const structures = new ProjectStructureService(manager);
      const service = new SourceAnalysisService(manager, structures);
      const authorization = await service.authorize(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(authorization.status).toBe('AUTHORIZED');
      if (authorization.status !== 'AUTHORIZED') return;
      await rename(original, moved);
      await writeFile(original, 'function replacement() {}');
      const entryId = authorization.authorization.entryIds[0];
      const result = await service.analyze(authorization.authorization.authorizationId, [entryId]);
      expect(result.status).toBe('BLOCKED');
      expect(result.diagnostics).toContain('SOURCE_IDENTITY_CHANGED');
      expect(JSON.stringify(result)).not.toContain('replacement');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('returns safe symbols as partial results when an individually selected hard link is rejected', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-source-analysis-partial-'));
    const outside = await mkdtemp(join(tmpdir(), 'devatlas-source-analysis-outside-'));
    try {
      await writeFile(join(root, 'safe.ts'), 'export function safeSymbol() {}\n');
      await writeFile(join(outside, 'hardlink.ts'), 'export function hardlinkSecret() {}\n');
      await link(join(outside, 'hardlink.ts'), join(root, 'hardlink.ts'));
      const { manager, project } = await connectedProject(root);
      const structures = new ProjectStructureService(manager);
      const service = new SourceAnalysisService(manager, structures);
      const authorization = await service.authorize(
        project.grantId,
        manager.getSessionId(),
        project.workspaceId,
        project.projectId,
      );
      expect(authorization.status).toBe('AUTHORIZED');
      if (authorization.status !== 'AUTHORIZED') return;
      const selected = authorization.authorization.entryIds;
      const result = await service.analyze(authorization.authorization.authorizationId, selected);
      expect(result.status).toBe('PARTIAL');
      expect(result.files.map((file) => file.relativePath)).toEqual(['safe.ts']);
      expect(
        result.files.flatMap((file) => file.parser.symbols).map((symbol) => symbol.name),
      ).toEqual(['safeSymbol']);
      expect(result.rejectedEntries).toEqual([
        expect.objectContaining({ relativePath: 'hardlink.ts', reason: 'HARD_LINK_REJECTED' }),
      ]);
      expect(JSON.stringify(result)).not.toContain('hardlinkSecret');
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });
});
