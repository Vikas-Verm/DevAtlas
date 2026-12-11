import { describe, expect, it } from 'vitest';
import { buildArchitectureProjection, oneHopNodeIds } from '../src/renderer/architecture-graph';

const input = () => ({
  workspaceId: 'workspace-1',
  projectId: 'project-1',
  projectName: 'Architecture Demo',
  snapshotId: 'snapshot-1',
  sourceRevision: 'revision-1',
  status: 'COMPLETED' as const,
  files: [
    {
      relativePath: 'src/routes.ts',
      symbols: [
        {
          symbolId: 'listUsers',
          name: 'listUsers',
          kind: 'FUNCTION' as const,
          span: { relativePath: 'src/routes.ts', startLine: 2, startColumn: 1 },
        },
      ],
    },
  ],
  dependencies: [],
  routes: [
    {
      relativeSourcePath: 'src/routes.ts',
      method: 'GET',
      declaredPath: '/users',
      handler: 'listUsers',
      sourceLocation: { relativePath: 'src/routes.ts', startLine: 1, startColumn: 1 },
      resolutionStatus: 'RESOLVED',
    },
  ],
});

describe('architecture graph adapter', () => {
  it('builds deterministic evidence-backed nodes and relationships', () => {
    const first = buildArchitectureProjection(input());
    const second = buildArchitectureProjection(input());
    expect(first).toEqual(second);
    expect(first.nodes.map((node) => node.kind)).toEqual(['PROJECT', 'FILE', 'FUNCTION', 'API']);
    expect(first.edges.map((edge) => edge.kind)).toEqual([
      'CONTAINS',
      'CONTAINS',
      'CONTAINS',
      'HANDLES',
    ]);
    expect(
      first.nodes.every(
        (node) => node.location?.relativePath !== undefined || node.kind === 'PROJECT',
      ),
    ).toBe(true);
  });

  it('keeps unresolved routes visible without fabricating a handler edge', () => {
    const projection = buildArchitectureProjection({
      ...input(),
      routes: [{ ...input().routes[0], handler: 'dynamicHandler', resolutionStatus: 'UNRESOLVED' }],
    });
    const api = projection.nodes.find((node) => node.kind === 'API');
    expect(api?.evidenceState).toBe('UNRESOLVED');
    expect(projection.edges.some((edge) => edge.kind === 'HANDLES')).toBe(false);
  });

  it('bounds one-hop expansion to the selected node and its direct relationships', () => {
    const projection = buildArchitectureProjection(input());
    const functionNode = projection.nodes.find((node) => node.kind === 'FUNCTION');
    expect(functionNode).toBeDefined();
    const ids = oneHopNodeIds(projection, functionNode!.id);
    expect(ids.has(functionNode!.id)).toBe(true);
    expect(ids.size).toBe(3);
  });
});
