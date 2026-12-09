import type {
  ArchitectureEdge,
  ArchitectureNode,
  ArchitectureProjection,
} from './architecture-graph';

// Presentation grouping is rebuildable. The Phase 2 facts and their IDs remain canonical.
const GROUPING_VERSION = 'module-r1-v1';
const LAYERS = [
  'Routes',
  'Controllers',
  'Services',
  'Models',
  'Pages',
  'Components',
  'State & logic',
  'API calls',
  'Other',
] as const;

function classify(path: string, hasRoute: boolean, hasComponent: boolean): string {
  const name = path.split('/').pop()?.toLowerCase() ?? '';
  if (hasRoute || /(?:routes?|routers?|api)(?:[.\-_]|$)/.test(name)) return 'Routes';
  if (/controllers?(?:[.\-_]|$)/.test(name)) return 'Controllers';
  if (/services?(?:[.\-_]|$)/.test(name)) return 'Services';
  if (/(?:models?|schemas?)(?:[.\-_]|$)/.test(name)) return 'Models';
  if (/(?:pages?|views?)(?:[.\-_]|$)/.test(name)) return 'Pages';
  if (hasComponent || /components?(?:[.\-_]|$)/.test(name)) return 'Components';
  if (/(?:stores?|states?|composables?)(?:[.\-_]|$)/.test(name)) return 'State & logic';
  if (/(?:clients?|fetch)(?:[.\-_]|$)/.test(name)) return 'API calls';
  return 'Other';
}

function domain(path: string): string {
  const parts = path.split('/');
  const candidate = parts.length > 2 ? parts[1] : 'Other';
  return (candidate || 'Other').replace(/[-_]/g, ' ');
}

export function buildModuleProjection(
  facts: ArchitectureProjection,
  frontendFiles: ReadonlySet<string> = new Set(),
): ArchitectureProjection {
  const grouped = new Map<string, ArchitectureNode>();
  const fileGroup = new Map<string, string>();
  const files = facts.nodes.filter((node) => node.kind === 'FILE');
  for (const file of files) {
    const path = file.location?.relativePath ?? file.label;
    const hasRoute = facts.nodes.some(
      (node) => node.kind === 'API' && node.location?.relativePath === path,
    );
    const layer = classify(path, hasRoute, frontendFiles.has(path));
    const area = domain(path);
    const key = `${layer}:${area}`;
    const id = [facts.workspaceId, facts.projectId, facts.snapshotId, GROUPING_VERSION, key]
      .map(encodeURIComponent)
      .join('/');
    let module = grouped.get(key);
    if (!module) {
      module = {
        id,
        kind: 'MODULE',
        label: `${area} · ${layer}`,
        layer,
        files: [],
        projectId: facts.projectId,
        workspaceId: facts.workspaceId,
        snapshotId: facts.snapshotId,
        sourceRevision: facts.sourceRevision,
        evidenceState: 'INFERRED_STATIC',
        derivation: `Grouped by relative path/domain and detected ${layer.toLowerCase()} role; this is a presentation module, not a deployed service.`,
      };
      grouped.set(key, module);
    }
    module.files?.push(path);
    fileGroup.set(file.id, id);
  }
  const owner = new Map<string, string>(fileGroup);
  for (const node of facts.nodes) {
    if (node.kind === 'PROJECT' || node.kind === 'FILE') continue;
    const file = files.find(
      (candidate) => candidate.location?.relativePath === node.location?.relativePath,
    );
    if (file) owner.set(node.id, fileGroup.get(file.id)!);
  }
  const edgeByKey = new Map<string, ArchitectureEdge>();
  for (const fact of facts.edges) {
    if (fact.kind === 'CONTAINS') continue;
    const source = owner.get(fact.source);
    const target = owner.get(fact.target);
    if (!source || !target || source === target) continue;
    const key = `${source}:${fact.kind}:${target}`;
    let edge = edgeByKey.get(key);
    if (!edge) {
      edge = { ...fact, id: key, source, target, contributors: [] };
      edgeByKey.set(key, edge);
    }
    edge.contributors?.push(
      fact.location ? { id: fact.id, location: fact.location } : { id: fact.id },
    );
  }
  const nodes = [...grouped.values()].sort(
    (a, b) =>
      LAYERS.indexOf(a.layer as (typeof LAYERS)[number]) -
        LAYERS.indexOf(b.layer as (typeof LAYERS)[number]) || a.label.localeCompare(b.label),
  );
  const edges = [...edgeByKey.values()].sort((a, b) => a.id.localeCompare(b.id));
  return {
    ...facts,
    nodes,
    edges,
    diagnostics: [...facts.diagnostics],
    truncated:
      facts.truncated ||
      nodes.length > facts.limits.maxNodes ||
      edges.length > facts.limits.maxEdges,
  };
}
