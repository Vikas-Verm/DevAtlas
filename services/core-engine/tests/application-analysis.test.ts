import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  ApplicationAnalysisService,
  ProjectStructureService,
  SourceAnalysisService,
  WorkspaceSessionManager,
} from '../src/index.js';
import { describe, expect, it } from 'vitest';

describe('bounded application analysis', () => {
  it('extracts exact Express, middleware, controller, service and TSX evidence', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-application-'));
    try {
      await mkdir(join(root, 'src'));
      await writeFile(
        join(root, 'src', 'server.ts'),
        [
          "import express from 'express';",
          'const app = express();',
          'const router = express.Router();',
          'const auth = (req: unknown, res: unknown, next: unknown) => next();',
          "router.get('/users', auth, listUsers);",
          "app.use('/api', router);",
          "app.post('/health', health);",
          'class UserController {}',
          'class UserService {}',
          'app.get(dynamicPath, handler);',
        ].join('\n'),
      );
      await writeFile(
        join(root, 'src', 'view.tsx'),
        'export function UserCard() { return <div />; }\n',
      );
      const manager = new WorkspaceSessionManager();
      const selected = await manager.registerSelectedFolder(root, { projectName: 'App' });
      if (selected.status !== 'REGISTERED') throw new Error('expected registered project');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new ApplicationAnalysisService(source);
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
        authorized.authorization.entryIds,
      );
      expect(result.status).toBe('COMPLETED');
      expect(
        result.routes.map((route) => [route.method, route.declaredPath, route.composedPath]),
      ).toEqual([
        ['GET', '/users', '/api/users'],
        ['POST', '/health', undefined],
      ]);
      expect(result.middleware.map((item) => item.handler)).toEqual(['auth']);
      expect(result.controllers.map((item) => item.name)).toEqual(['UserController']);
      expect(result.services.map((item) => item.name)).toEqual(['UserService']);
      expect(result.frontendComponents.map((item) => item.name)).toEqual(['UserCard']);
      expect(result.routeRegistrationCount).toBe(2);
      expect(result.uniqueEndpointCount).toBe(2);
      expect(JSON.stringify(result)).not.toContain('dynamicPath');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('fails closed after source authorization is revoked', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-application-revoked-'));
    try {
      await writeFile(
        join(root, 'server.ts'),
        "import express from 'express';\nconst app = express();\n",
      );
      const manager = new WorkspaceSessionManager();
      const selected = await manager.registerSelectedFolder(root, { projectName: 'Revoked App' });
      if (selected.status !== 'REGISTERED') throw new Error('expected registered project');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new ApplicationAnalysisService(source);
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
        authorized.authorization.entryIds,
      );
      expect(result.status).toBe('CANCELLED');
      expect(result.routes).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
