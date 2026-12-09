import { describe, expect, it } from 'vitest';
import { buildArchitectureProjection, traceArchitecture } from '../src/renderer/architecture-graph';
import { buildModuleProjection } from '../src/renderer/architecture-modules';

const location = (relativePath: string, startLine = 1) => ({
  relativePath,
  startLine,
  startColumn: 1,
});
const files = [
  'src/orders/routes.ts',
  'src/orders/controller.ts',
  'src/orders/service.ts',
  'src/orders/service-extra.ts',
  'src/orders/model.ts',
  'src/billing/routes.ts',
  'src/billing/service.ts',
  'src/unrelated.ts',
];

function projection() {
  return buildModuleProjection(
    buildArchitectureProjection({
      workspaceId: 'workspace',
      projectId: 'project',
      projectName: 'Shop',
      snapshotId: 'snapshot',
      sourceRevision: 'revision',
      status: 'COMPLETED',
      files: files.map((relativePath) => ({ relativePath, symbols: [] })),
      dependencies: [
        ['src/orders/routes.ts', 'src/orders/controller.ts'],
        ['src/orders/controller.ts', 'src/orders/service.ts'],
        ['src/orders/service-extra.ts', 'src/orders/model.ts'],
        ['src/billing/routes.ts', 'src/billing/service.ts'],
        ['src/orders/service.ts', 'src/orders/model.ts'],
      ].map(([relativeSourcePath, resolvedTarget], index) => ({
        relativeSourcePath: relativeSourcePath!,
        resolvedTarget: resolvedTarget!,
        relationshipType: 'IMPORT',
        resolutionStatus: 'RESOLVED_INTERNAL',
        sourceLocation: location(relativeSourcePath!, index + 1),
      })),
      routes: [],
    }),
  );
}

describe('logical architecture module projection', () => {
  it('groups deterministic domains and roles while retaining actual edge provenance', () => {
    const graph = projection();
    expect(graph).toEqual(projection());
    expect(graph.nodes).toHaveLength(7);
    expect(graph.nodes.map((node) => node.label)).toContain('orders · Services');
    expect(graph.edges).toHaveLength(4);
    expect(graph.edges.every((edge) => edge.kind === 'IMPORTS')).toBe(true);
    const serviceToModel = graph.edges.find(
      (edge) =>
        graph.nodes.find((node) => node.id === edge.source)?.label === 'orders · Services' &&
        graph.nodes.find((node) => node.id === edge.target)?.label === 'orders · Models',
    );
    expect(serviceToModel?.contributors).toHaveLength(2);
    expect(serviceToModel?.contributors?.map((item) => item.location?.relativePath).sort()).toEqual(
      ['src/orders/service-extra.ts', 'src/orders/service.ts'],
    );
    expect(graph.edges.some((edge) => edge.source === edge.target)).toBe(false);
  });

  it('traces only supported transitive dependencies and excludes unrelated modules', () => {
    const graph = projection();
    const routes = graph.nodes.find((node) => node.label === 'orders · Routes')!;
    const trace = traceArchitecture(graph, routes.id);
    expect(trace.downstream.size).toBe(4);
    expect(trace.upstream.size).toBe(1);
    expect(
      trace.downstream.has(graph.nodes.find((node) => node.label === 'Other · Other')!.id),
    ).toBe(false);
    const controller = graph.nodes.find((node) => node.label === 'orders · Controllers')!;
    graph.edges.push({ ...graph.edges[0]!, id: 'cycle', source: controller.id, target: routes.id });
    expect(traceArchitecture(graph, routes.id).downstream.size).toBe(4);
  });
});
