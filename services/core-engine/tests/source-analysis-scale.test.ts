import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  ProjectStructureService,
  SourceAnalysisService,
  WorkspaceSessionManager,
} from '../src/index.js';

async function createScaleFixture(root: string): Promise<void> {
  const domains = ['billing', 'catalog', 'orders', 'users'];
  const layers = ['routes', 'controllers', 'middleware', 'services', 'models', 'utils', 'config'];
  for (let index = 0; index < 450; index += 1) {
    const domain = index < 400 ? domains[index % domains.length] : 'shared';
    const layer = layers[index % layers.length];
    const relativePath = `src/${domain}/${layer}-${String(index).padStart(3, '0')}.ts`;
    const path = join(root, relativePath);
    await mkdir(join(path, '..'), { recursive: true });
    const dependency =
      index === 0
        ? ''
        : `import { module${index - 1} } from './${layers[(index + 6) % layers.length]}-${String(index - 1).padStart(3, '0')}';\n`;
    await writeFile(
      path,
      `${dependency}export function module${index}() { return ${index}; }\nexport const domain = '${domain}';\n`,
    );
  }
  await writeFile(join(root, '.env'), 'SYNTHETIC_SECRET_SENTINEL=must-not-be-acquired\n');
  await writeFile(join(root, 'package.json'), '{"name":"synthetic-scale-backend"}\n');
}

describe('bounded source-analysis scale readiness', () => {
  it('records the 450-file scope without widening the 32-file authorization cap', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-source-scale-'));
    try {
      await createScaleFixture(root);
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, {
        projectName: 'Synthetic scale backend',
        role: 'BACKEND',
      });
      expect(registered.status).toBe('REGISTERED');
      if (registered.status !== 'REGISTERED') return;
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const authorization = await source.authorize(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(authorization.status).toBe('AUTHORIZED');
      if (authorization.status !== 'AUTHORIZED') return;
      const eligible = authorization.snapshot.entries.filter(
        (entry) => entry.kind === 'FILE' && /\.(?:js|jsx|ts|tsx)$/.test(entry.relativePath),
      );
      expect(eligible).toHaveLength(450);
      expect(authorization.authorization.entryIds).toHaveLength(32);
      expect(authorization.snapshot.entries.some((entry) => entry.relativePath === '.env')).toBe(
        false,
      );
      const result = await source.analyze(
        authorization.authorization.authorizationId,
        authorization.authorization.entryIds.slice(0, 4),
      );
      expect(result.coverage).toMatchObject({
        state: 'COMPLETE_WITHIN_SCOPE',
        counts: {
          eligibleSourceFiles: 450,
          acquiredInputs: 4,
          parsedInputs: 4,
          unobservedInputs: 446,
        },
      });
      expect(JSON.stringify(result)).not.toContain('SYNTHETIC_SECRET_SENTINEL');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
