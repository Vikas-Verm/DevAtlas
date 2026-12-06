import { describe, expect, it } from 'vitest';
import { isInspectorEvidenceCompatible } from '../src/renderer/inspector-selection.js';

describe('scoped Inspector evidence selection', () => {
  const context = {
    projectId: 'project-b',
    snapshotId: 'snapshot-b',
    analysisKind: 'dependencies' as const,
    sourceRevision: 'revision-b',
  };

  it('rejects Project A evidence when Project B is active', () => {
    expect(
      isInspectorEvidenceCompatible(
        {
          id: 'order-ref',
          projectId: 'project-a',
          snapshotId: 'snapshot-a',
          sourceRevision: 'revision-a',
        },
        context,
        'data',
      ),
    ).toBe(false);
  });

  it('requires the active analysis kind and snapshot revision', () => {
    expect(
      isInspectorEvidenceCompatible(
        {
          id: 'dep-b',
          projectId: 'project-b',
          snapshotId: 'snapshot-b',
          sourceRevision: 'revision-b',
        },
        context,
        'dependencies',
      ),
    ).toBe(true);
    expect(
      isInspectorEvidenceCompatible(
        {
          id: 'late-dep',
          projectId: 'project-b',
          snapshotId: 'snapshot-b',
          sourceRevision: 'old-revision',
        },
        context,
        'dependencies',
      ),
    ).toBe(false);
  });
});
