import { describe, expect, it } from 'vitest';
import {
  acceptEvent,
  applyJobTransition,
  evaluatePermission,
  evidencePromotionAllowed,
  isLexicallyContained,
  projectionTransition,
  revisionConsistent,
  validateEvidence,
  workerResultAllowed,
} from '../src/index.js';

describe('deterministic core foundations', () => {
  it('fails closed for scope, grant and path violations', () => {
    expect(
      evaluatePermission({
        workspaceId: 'w',
        projectId: 'p1',
        requestedWorkspaceId: 'w',
        requestedProjectId: 'p2',
        capabilities: ['READ_SOURCE'],
        grantState: 'ACTIVE',
        capability: 'READ_SOURCE',
      }).decision,
    ).toBe('DENY');
    expect(
      evaluatePermission({
        workspaceId: 'w',
        projectId: 'p1',
        requestedWorkspaceId: 'w',
        requestedProjectId: 'p1',
        capabilities: ['READ_SOURCE'],
        grantState: 'REVOKED',
        capability: 'READ_SOURCE',
      }).decision,
    ).toBe('DENY');
    expect(isLexicallyContained('/workspace/project', '/workspace/project/src/index.ts')).toBe(
      true,
    );
    expect(isLexicallyContained('/workspace/project', '/workspace/project/../other')).toBe(false);
  });
  it('enforces job, event, evidence and projection invariants', () => {
    expect(applyJobTransition('QUEUED', 'RUNNING')).toEqual({ ok: true, state: 'RUNNING' });
    expect(applyJobTransition('SUCCEEDED', 'RUNNING')).toEqual({
      ok: false,
      reason: 'TERMINAL_STATE',
    });
    expect(acceptEvent(new Set(['e1']), 2, 'e1', 3)).toBe('DUPLICATE');
    expect(acceptEvent(new Set(), 2, 'e2', 2)).toBe('OUT_OF_ORDER');
    expect(workerResultAllowed('CANCELLED')).toBe(false);
    expect(
      validateEvidence({ projectId: 'p', provenance: 'INFERRED', freshness: 'CURRENT' }, 'p'),
    ).toContain('SUPPORTING_EVIDENCE_REQUIRED');
    expect(evidencePromotionAllowed('INFERRED', 'OBSERVED')).toBe(false);
    expect(projectionTransition('STALE', 'REBUILDING')).toBe(true);
    expect(revisionConsistent(['r1', 'r1'])).toBe(true);
    expect(revisionConsistent(['r1', 'r2'])).toBe(false);
  });
});
