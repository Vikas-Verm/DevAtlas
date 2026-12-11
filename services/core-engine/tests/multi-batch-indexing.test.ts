import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  MultiBatchIndexingService,
  ProjectStructureService,
  SourceAnalysisService,
  WorkspaceSessionManager,
} from '../src/index.js';

describe('bounded multi-batch indexing', () => {
  it('indexes a fair, cross-domain 450-file project and publishes one revision', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-multi-batch-'));
    try {
      const domains = ['billing', 'orders', 'catalog', 'identity', 'notifications'];
      const layers = [
        'routes',
        'middleware',
        'controllers',
        'services',
        'models',
        'utilities',
        'helpers',
        'configuration',
        'adapters',
      ];
      for (const domain of domains)
        for (const layer of layers)
          for (let index = 0; index < 10; index += 1) {
            const directory = join(root, 'src', domain, layer);
            await mkdir(directory, { recursive: true });
            const next = domains[(domains.indexOf(domain) + 1) % domains.length];
            await writeFile(
              join(directory, `${layer}-${index}.ts`),
              `import { shared } from '../../${next}/services/services-0'; export const value = shared;`,
            );
          }
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, {
        projectName: 'Synthetic 450',
      });
      if (registered.status !== 'REGISTERED') throw new Error('registration failed');
      const source = new SourceAnalysisService(manager, new ProjectStructureService(manager));
      const service = new MultiBatchIndexingService(manager, source);
      const input = {
        grantId: registered.project.grantId,
        sessionId: manager.getSessionId(),
        workspaceId: registered.project.workspaceId,
        projectId: registered.project.projectId,
      };
      const authorized = await service.authorize(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
        {
          batchSize: 32,
          maxFiles: 450,
          maxBatches: 15,
          maxTotalBytes: 8 * 1024 * 1024,
          maxDurationMs: 120_000,
        },
      );
      if (!('jobId' in authorized)) throw new Error('authorization failed');
      service.start(authorized.jobId);
      let status = service.getStatus(authorized.jobId);
      for (let attempt = 0; attempt < 400 && status?.state === 'RUNNING'; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 25));
        status = service.getStatus(authorized.jobId);
      }
      expect(status?.state).toBe('COMPLETED');
      expect(status?.eligibleFiles).toBe(450);
      expect(status?.analyzedFiles).toBe(450);
      expect(status?.totalBatches).toBe(15);
      expect(status?.publication?.files).toHaveLength(450);
      expect(
        status?.publication?.dependencies.some((dependency) => dependency.status === 'RESOLVED'),
      ).toBe(true);
      expect(
        status?.publication?.dependencies.every((dependency) =>
          dependency.sourceLocation.includes(':'),
        ),
      ).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);

  it('does not publish after cancellation and reports bounded authorization errors', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-multi-batch-cancel-'));
    try {
      await mkdir(join(root, 'src', 'orders', 'services'), { recursive: true });
      await writeFile(
        join(root, 'src', 'orders', 'services', 'orders.ts'),
        'export const orders = true;',
      );
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, {
        projectName: 'Synthetic cancel',
      });
      if (registered.status !== 'REGISTERED') throw new Error('registration failed');
      const source = new SourceAnalysisService(manager, new ProjectStructureService(manager));
      const service = new MultiBatchIndexingService(manager, source);
      const input = {
        grantId: registered.project.grantId,
        sessionId: manager.getSessionId(),
        workspaceId: registered.project.workspaceId,
        projectId: registered.project.projectId,
      };
      const invalid = await service.authorize(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
        { batchSize: 64, maxFiles: 1, maxBatches: 1, maxTotalBytes: 100, maxDurationMs: 100 },
      );
      expect('diagnostics' in invalid && invalid.diagnostics).toContain('INVALID_BATCH_SIZE');
      const authorized = await service.authorize(
        input.grantId,
        input.sessionId,
        input.workspaceId,
        input.projectId,
        {
          batchSize: 1,
          maxFiles: 1,
          maxBatches: 1,
          maxTotalBytes: 100_000,
          maxDurationMs: 120_000,
        },
      );
      if (!('jobId' in authorized)) throw new Error('authorization failed');
      service.start(authorized.jobId);
      service.cancel(authorized.jobId);
      await new Promise((resolve) => setTimeout(resolve, 25));
      expect(service.getPublication(input.workspaceId, input.projectId)).toBeUndefined();
      expect(['CANCELLED', 'PARTIAL', 'COMPLETED']).toContain(
        service.getStatus(authorized.jobId)?.state,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
