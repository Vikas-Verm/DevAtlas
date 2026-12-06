import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  DataBoundariesAnalysisService,
  ProjectStructureService,
  SourceAnalysisService,
  WorkspaceSessionManager,
} from '../src/index.js';

describe('bounded data and execution analysis', () => {
  it('returns evidence-backed database, auth, jobs, events and integration facts', async () => {
    const root = await mkdtemp(join(tmpdir(), 'devatlas-data-boundaries-'));
    try {
      await writeFile(
        join(root, 'data.ts'),
        [
          "import mongoose from 'mongoose';",
          "import axios from 'axios';",
          "const UserSchema = new mongoose.Schema({ owner: { type: String, ref: 'Account' } });",
          "const User = mongoose.model('User', UserSchema);",
          "const orderSchema = new mongoose.Schema({ userId: { type: String, ref: 'User' } });",
          "const Order = mongoose.model('Order', orderSchema);",
          'async function refresh() { await User.findOne({}); }',
          'User.updateOne({});',
          "axios.get('/health');",
          'setTimeout(() => User.deleteMany({}), 10);',
          "events.on('ready', onReady);",
        ].join('\n'),
      );
      const manager = new WorkspaceSessionManager();
      const registered = await manager.registerSelectedFolder(root, { projectName: 'Data Demo' });
      if (registered.status !== 'REGISTERED') throw new Error('expected registration');
      const structures = new ProjectStructureService(manager);
      const source = new SourceAnalysisService(manager, structures);
      const service = new DataBoundariesAnalysisService(source);
      const authorized = await service.authorize(
        registered.project.grantId,
        manager.getSessionId(),
        registered.project.workspaceId,
        registered.project.projectId,
      );
      expect(authorized.status).toBe('AUTHORIZED');
      if (authorized.status !== 'AUTHORIZED') return;
      expect(authorized.authorization.snapshot.snapshotId).toBe(
        authorized.authorization.snapshot.observationId,
      );
      const result = await service.analyze(
        authorized.authorization.authorizationId,
        authorized.authorization.entryIds,
      );
      expect(result.status).toBe('COMPLETED');
      expect(result.snapshotId).toBe(authorized.authorization.snapshot.snapshotId);
      expect(result.evidence[0]?.snapshotId).toBe(result.snapshotId);
      expect(result.counts.databaseLibraryReferences).toBe(1);
      expect(result.counts.databaseSchemas).toBe(2);
      expect(result.counts.databaseModels).toBe(2);
      expect(result.counts.databaseOperations).toBeGreaterThanOrEqual(2);
      expect(
        result.evidence.some(
          (item) =>
            item.evidenceKind === 'DATABASE_RELATIONSHIP' &&
            item.schemaName === 'orderSchema' &&
            item.fieldPath === 'userId' &&
            item.sourceModel === 'Order' &&
            item.target === 'User' &&
            item.resolutionStatus === 'RESOLVED',
        ),
      ).toBe(true);
      expect(result.counts.externalIntegrations).toBeGreaterThanOrEqual(1);
      expect(result.counts.jobs).toBeGreaterThan(0);
      expect(result.counts.asyncFunctions).toBe(1);
      expect(result.counts.awaitExpressions).toBe(1);
      expect(result.counts.events).toBe(1);
      expect(JSON.stringify(result)).not.toContain('mongoose.model');
      await manager.revokeProject(registered.project.workspaceId, registered.project.projectId);
      const revoked = await service.analyze(
        authorized.authorization.authorizationId,
        authorized.authorization.entryIds,
      );
      expect(revoked.status).toBe('CANCELLED');
      expect(revoked.evidence).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
