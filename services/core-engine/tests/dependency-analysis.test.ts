import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  DependencyAnalysisService,
  ProjectStructureService,
  SourceAnalysisService,
  WorkspaceSessionManager,
} from '../src/index.js';

describe('bounded dependency analysis', () => {
  it('extracts and resolves exact static relationships without executing source', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-dependencies-'));
    try {
      await mkdir(join(root, 'src'));
      await writeFile(join(root, 'src', 'b.ts'), 'export const target = 1;\n');
      await writeFile(
        join(root, 'src', 'a.ts'),
        "import defaultThing, { target as renamed } from './b';\nimport React from 'react';\nconst pkg = require('pkg');\nexport { target } from './b';\nfunction run() { pkg.start(); }\n",
      );
      const manager = new WorkspaceSessionManager();
      const selected = await manager.registerSelectedFolder(root, { projectName: 'Deps' });
      if (selected.status !== 'REGISTERED') throw new Error('expected registered project');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new DependencyAnalysisService(source);
      const authorized = await service.authorize(
        selected.project.grantId,
        manager.getSessionId(),
        selected.project.workspaceId,
        selected.project.projectId,
      );
      expect(authorized.status).toBe('AUTHORIZED');
      if (authorized.status !== 'AUTHORIZED') return;
      const result = await service.analyze(
        authorized.authorization.authorizationId,
        authorized.authorization.sourceAuthorization.entryIds,
      );
      expect(result.status).toBe('COMPLETED');
      expect(
        result.relationships.map((relationship) => [
          relationship.relativeSourcePath,
          relationship.relationshipType,
          relationship.dependencyTarget,
          relationship.resolutionStatus,
          relationship.resolvedTarget,
        ]),
      ).toEqual([
        ['src/a.ts', 'IMPORT', './b', 'RESOLVED_INTERNAL', 'src/b.ts'],
        ['src/a.ts', 'IMPORT', 'react', 'EXTERNAL', undefined],
        ['src/a.ts', 'COMMONJS_REQUIRE', 'pkg', 'EXTERNAL', undefined],
        ['src/a.ts', 'EXPORT', './b', 'RESOLVED_INTERNAL', 'src/b.ts'],
        ['src/a.ts', 'CALL_SITE', 'pkg.start', 'UNRESOLVED', undefined],
        ['src/b.ts', 'EXPORT', 'target', 'UNRESOLVED', undefined],
      ]);
      expect(result.externalDependencyCount).toBe(2);
      expect(result.internalRelationshipCount).toBe(2);
      expect(result.unresolvedRelationshipCount).toBe(2);
      expect(JSON.stringify(result)).not.toContain('defaultThing');
      expect(JSON.stringify(result)).not.toContain('const target = 1');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('suppresses dependency evidence after grant revocation', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-dependencies-revoked-'));
    try {
      await writeFile(join(root, 'main.ts'), "import x from 'x';\n");
      const manager = new WorkspaceSessionManager();
      const selected = await manager.registerSelectedFolder(root, { projectName: 'Revoked' });
      if (selected.status !== 'REGISTERED') throw new Error('expected registered project');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new DependencyAnalysisService(source);
      const authorized = await service.authorize(
        selected.project.grantId,
        manager.getSessionId(),
        selected.project.workspaceId,
        selected.project.projectId,
      );
      if (authorized.status !== 'AUTHORIZED') throw new Error('expected authorization');
      await manager.revokeProject(selected.project.workspaceId, selected.project.projectId);
      const result = await service.analyze(
        authorized.authorization.authorizationId,
        authorized.authorization.sourceAuthorization.entryIds,
      );
      expect(result.status).toBe('CANCELLED');
      expect(result.relationships).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
