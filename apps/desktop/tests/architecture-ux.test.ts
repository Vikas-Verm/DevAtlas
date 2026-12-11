import { describe, expect, it } from 'vitest';
import {
  buildArchitectureProjection,
  type ArchitectureEdge,
  type ArchitectureNode,
} from '../src/renderer/architecture-graph';
import {
  buildModuleProjection,
  summarizeArchitectureAreas,
} from '../src/renderer/architecture-modules';
import {
  fitGraph,
  layoutModules,
  MIN_USER_ZOOM,
  NODE_HEIGHT,
  NODE_WIDTH,
  READABLE_ZOOM,
} from '../src/renderer/architecture-layout';
import { paginateProjects } from '../src/renderer/workspace-pagination';

const source = (relativePath: string) => ({ relativePath, startLine: 1, startColumn: 1 });

function realisticGraph() {
  const paths = [
    'src/orders/routes.ts',
    'src/orders/controller.ts',
    'src/orders/service.ts',
    'src/orders/model.ts',
    'src/orders/middleware/auth.ts',
    'src/orders/utils/money.ts',
    'src/orders/config/settings.ts',
    'src/billing/routes.ts',
    'src/billing/controller.ts',
    'src/billing/service.ts',
    'src/unrelated.ts',
    'src/dynamic.ts',
  ];
  const imports = [
    [paths[0], paths[1]],
    [paths[1], paths[2]],
    [paths[2], paths[3]],
    [paths[0], paths[4]],
    [paths[2], paths[5]],
    [paths[2], paths[6]],
    [paths[7], paths[8]],
    [paths[8], paths[9]],
    [paths[2], paths[9]],
  ];
  return buildModuleProjection(
    buildArchitectureProjection({
      workspaceId: 'w',
      projectId: 'p',
      projectName: 'Synthetic',
      snapshotId: 's',
      sourceRevision: 'r',
      status: 'COMPLETED',
      files: paths.map((relativePath) => ({ relativePath, symbols: [] })),
      dependencies: imports.map(([relativeSourcePath, resolvedTarget]) => ({
        relativeSourcePath: relativeSourcePath!,
        resolvedTarget: resolvedTarget!,
        relationshipType: 'IMPORT',
        resolutionStatus: 'RESOLVED_INTERNAL',
        sourceLocation: source(relativeSourcePath!),
      })),
      routes: [],
    }),
  );
}

describe('architecture UX projection and geometry', () => {
  it('derives only evidenced dynamic layers and preserves provenance and unique area files', () => {
    const graph = realisticGraph();
    expect(new Set(graph.nodes.map((node) => node.layer))).toEqual(
      new Set([
        'Routes',
        'Controllers',
        'Services',
        'Models',
        'Middleware',
        'Utilities',
        'Configuration',
        'Other',
      ]),
    );
    expect(graph.edges).toHaveLength(9);
    expect(graph.edges.every((edge) => edge.contributors?.[0]?.location?.relativePath)).toBe(true);
    const areas = summarizeArchitectureAreas(graph);
    expect(areas.find((area) => area.name === 'orders')?.files).toHaveLength(7);
    expect(areas.find((area) => area.name === 'billing')?.files).toHaveLength(3);
    expect(areas.find((area) => area.name === 'Other')?.connectedTo).toEqual([]);
    expect(areas.find((area) => area.name === 'orders')?.connectedTo).toEqual(['billing']);
    expect(areas.find((area) => area.name === 'billing')?.connectedTo).toEqual(['orders']);
  });

  it('fits a small graph and routes adjacent and backward edges outside node interiors', () => {
    const graph = realisticGraph();
    const readable = graph.nodes.filter((node) =>
      ['Routes', 'Middleware', 'Controllers', 'Services', 'Models'].includes(node.layer ?? ''),
    );
    const readableIds = new Set(readable.map((node) => node.id));
    const layout = layoutModules(
      readable,
      graph.edges.filter((edge) => readableIds.has(edge.source) && readableIds.has(edge.target)),
    );
    const fit = fitGraph(1180, 680, layout.width, layout.height);
    expect(fit.fullyFits).toBe(true);
    expect(layout.width * fit.zoom + fit.pan.x).toBeLessThanOrEqual(1180);
    expect(layout.height * fit.zoom + fit.pan.y).toBeLessThanOrEqual(680);
    for (const first of layout.placed)
      for (const second of layout.placed) {
        if (first === second) continue;
        expect(
          first.x + NODE_WIDTH <= second.x ||
            second.x + NODE_WIDTH <= first.x ||
            first.y + NODE_HEIGHT <= second.y ||
            second.y + NODE_HEIGHT <= first.y,
        ).toBe(true);
      }
    const backward: ArchitectureEdge = {
      ...graph.edges[0]!,
      id: 'backward',
      source: graph.edges[0]!.target,
      target: graph.edges[0]!.source,
    };
    const backwardLayout = layoutModules(graph.nodes, [backward]);
    expect(backwardLayout.paths[0]?.d).toContain(` ${backwardLayout.height - 25}`);
  });

  it('keeps large synthetic projections readable with explicit nonfit state', () => {
    const graph = realisticGraph();
    const template = graph.nodes[0]!;
    const nodes: ArchitectureNode[] = Array.from({ length: 105 }, (_, index) => ({
      ...template,
      id: `group-${index}`,
      label: `area-${index} · Routes`,
      files: [`src/area-${index}/routes.ts`],
      layer: 'Routes',
    }));
    const layout = layoutModules(nodes, []);
    expect(layout.placed).toHaveLength(105);
    expect(fitGraph(700, 500, layout.width, layout.height).fullyFits).toBe(false);
  });

  it('keeps an eight-layer map at readable scale and starts from its left edge', () => {
    const graph = realisticGraph();
    const layout = layoutModules(graph.nodes, graph.edges);
    const fit = fitGraph(910, 530, layout.width, layout.height);
    expect(fit.fullyFits).toBe(false);
    expect(fit.zoom).toBe(READABLE_ZOOM);
    expect(fit.pan.x).toBe(12);
    expect(layout.width * fit.zoom + fit.pan.x).toBeGreaterThan(910);
  });

  it('separates readable initial fit from lower user zoom and explicit overview fit', () => {
    const graph = realisticGraph();
    const layout = layoutModules(graph.nodes, graph.edges);
    const readable = fitGraph(910, 530, layout.width, layout.height, 'readable');
    const overview = fitGraph(910, 530, layout.width, layout.height, 'overview');
    expect(readable.zoom).toBe(READABLE_ZOOM);
    expect(overview.zoom).toBeLessThan(READABLE_ZOOM);
    expect(overview.zoom).toBeGreaterThanOrEqual(MIN_USER_ZOOM);
    expect(overview.fullyFits).toBe(true);
  });

  it('places 32 groups deterministically and routes dense backward and cyclic links', () => {
    const template = realisticGraph().nodes[0]!;
    const layers = ['Routes', 'Controllers', 'Services', 'Models'];
    const nodes: ArchitectureNode[] = Array.from({ length: 32 }, (_, index) => ({
      ...template,
      id: `dense-${index}`,
      label: `area-${Math.floor(index / 4)} · ${layers[index % 4]}`,
      layer: layers[index % 4],
      files: [`src/area-${Math.floor(index / 4)}/${layers[index % 4]}.ts`],
    }));
    const edgeTemplate = realisticGraph().edges[0]!;
    const edges: ArchitectureEdge[] = nodes.map((node, index) => ({
      ...edgeTemplate,
      id: `dense-edge-${index}`,
      source: node.id,
      target: nodes[(index + (index % 3 === 0 ? 29 : 1)) % nodes.length]!.id,
    }));
    const first = layoutModules(nodes, edges);
    const second = layoutModules([...nodes].reverse(), [...edges].reverse());
    expect(first.placed.map(({ node, x, y }) => [node.id, x, y]).sort()).toEqual(
      second.placed.map(({ node, x, y }) => [node.id, x, y]).sort(),
    );
    expect(first.paths).toHaveLength(32);
    expect(first.paths.every(({ d }) => d?.startsWith('M '))).toBe(true);
  });
});

describe('bounded workspace pagination', () => {
  const projects = Array.from({ length: 101 }, (_, index) => ({
    name: `Project ${String(index).padStart(3, '0')}`,
  }));
  for (const count of [0, 1, 5, 6, 21, 100, 101]) {
    it(`clamps and reports correct ranges for ${count} registered projects`, () => {
      const first = paginateProjects(projects.slice(0, count), '', 1);
      expect(first.items.length).toBe(Math.min(5, count));
      expect(first.start).toBe(count ? 1 : 0);
      const last = paginateProjects(projects.slice(0, count), '', 999);
      expect(last.page).toBe(last.totalPages);
      expect(last.end).toBe(count);
      expect(last.items.length).toBe(count ? ((count - 1) % 5) + 1 : 0);
    });
  }
  it('searches only project names and clamps filtered pages', () => {
    const result = paginateProjects(projects, 'project 100', 21);
    expect(result.items.map((project) => project.name)).toEqual(['Project 100']);
    expect(result.page).toBe(1);
  });
});
