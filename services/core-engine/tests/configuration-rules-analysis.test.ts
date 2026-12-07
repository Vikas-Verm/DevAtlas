import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  ConfigurationRulesAnalysisService,
  ProjectStructureService,
  SourceAnalysisService,
  WorkspaceSessionManager,
} from '../src/index.js';

describe('configuration and learned-rules analysis', () => {
  it('returns sanitized configuration, rule and runtime-placeholder evidence', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-configuration-rules-'));
    try {
      await writeFile(
        join(root, 'rules.ts'),
        [
          'const config = { port: process.env.PORT, node: process.env["NODE_ENV"] };',
          'const dynamic = process.env[envName];',
          "import axios from 'axios';",
          'function checkCreditLimit(order) {',
          '  if (order.total > order.creditLimit) throw new Error("SENSITIVE_SENTINEL");',
          '  if (!order.customerId) return false;',
          '  return validator.validate(order);',
          '}',
          'axios.get("https://sensitive.example.invalid");',
          'setTimeout(() => checkCreditLimit(order), 10);',
        ].join('\n'),
      );
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Rules Demo' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new ConfigurationRulesAnalysisService(source);
      const authorized = await service.authorize(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(authorized.status).toBe('AUTHORIZED');
      if (authorized.status !== 'AUTHORIZED') return;
      const result = await service.analyze(
        authorized.authorization.authorizationId,
        authorized.authorization.entryIds,
      );
      expect(result.status).toBe('COMPLETED');
      expect(result.configuration.map((item) => item.name)).toEqual(
        expect.arrayContaining(['PORT', 'NODE_ENV', 'config']),
      );
      expect(result.businessRules.map((item) => item.ruleKind)).toEqual(
        expect.arrayContaining(['CONDITIONAL_EXCEPTION', 'EARLY_RETURN', 'VALIDATION_LIBRARY']),
      );
      expect(result.runtimeDependencies.map((item) => item.dependencyKind)).toEqual(
        expect.arrayContaining(['ENVIRONMENT_CONFIGURATION', 'EXTERNAL_HTTP', 'BACKGROUND_JOB']),
      );
      expect(result.unsupportedPatterns).toEqual(
        expect.arrayContaining(['DYNAMIC_ENVIRONMENT_KEY']),
      );
      expect(JSON.stringify(result)).not.toContain('SENSITIVE_SENTINEL');
      expect(JSON.stringify(result)).not.toContain('sensitive.example.invalid');
      expect(result.runtimeDependencies.every((item) => item.notRuntimeVerified)).toBe(true);
      await manager.revokeProject(registered.project.workspaceId, registered.project.projectId);
      await expect(
        service.analyze(
          authorized.authorization.authorizationId,
          authorized.authorization.entryIds,
        ),
      ).resolves.toMatchObject({ status: 'CANCELLED', configuration: [], businessRules: [] });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
