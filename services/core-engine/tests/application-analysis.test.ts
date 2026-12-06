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
          'const authenticate = (req: unknown, res: unknown, next: unknown) => next();',
          "router.get('/users', authenticate, getUsersController);",
          "router.post('/users', validateUser, createUserController);",
          "app.use('/api', router);",
          "app.post('/health', health);",
          "app.get('/admin/status', authenticate, getUsersController);",
          'class UserController {}',
          'class UserService {}',
          'app.get(dynamicPath, handler);',
          "cache.get('/not-an-express-route');",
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
        result.routes.map((route) => [
          route.method,
          route.declaredPath,
          route.composedPath,
          route.handler,
        ]),
      ).toEqual([
        ['GET', '/users', '/api/users', 'getUsersController'],
        ['POST', '/users', '/api/users', 'createUserController'],
        ['POST', '/health', '/health', 'health'],
        ['GET', '/admin/status', '/admin/status', 'getUsersController'],
      ]);
      expect(result.middleware.map((item) => [item.handler, item.method, item.routePath])).toEqual([
        ['authenticate', 'GET', '/users'],
        ['validateUser', 'POST', '/users'],
        ['authenticate', 'GET', '/admin/status'],
      ]);
      expect(result.controllers.map((item) => item.name)).toEqual(['UserController']);
      expect(result.services.map((item) => item.name)).toEqual(['UserService']);
      expect(result.frontendComponents.map((item) => item.name)).toEqual(['UserCard']);
      expect(result.mounts.map((mount) => [mount.mountPath, mount.target])).toEqual([
        ['/api', 'router'],
      ]);
      expect(result.routeRegistrationCount).toBe(4);
      expect(result.uniqueEndpointCount).toBe(4);
      expect(JSON.stringify(result)).not.toContain('dynamicPath');
      expect(JSON.stringify(result)).not.toContain('not-an-express-route');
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
