export type ArchitectureNodeKind = 'PROJECT' | 'FILE' | 'FUNCTION' | 'API' | 'MODULE';
export type ArchitectureEvidenceState =
  'OBSERVED_STATIC' | 'INFERRED_STATIC' | 'UNRESOLVED' | 'UNKNOWN';

export interface ArchitectureLocation {
  relativePath: string;
  startLine: number;
  startColumn: number;
  endLine?: number;
  endColumn?: number;
}

export interface ArchitectureNode {
  id: string;
  kind: ArchitectureNodeKind;
  label: string;
  projectId: string;
  workspaceId: string;
  snapshotId: string;
  sourceRevision: string;
  evidenceState: ArchitectureEvidenceState;
  location?: ArchitectureLocation;
  derivation?: string;
  layer?: string;
  files?: string[];
}

export interface ArchitectureEdge {
  id: string;
  source: string;
  target: string;
  kind: 'CONTAINS' | 'IMPORTS' | 'HANDLES';
  projectId: string;
  workspaceId: string;
  snapshotId: string;
  sourceRevision: string;
  evidenceState: ArchitectureEvidenceState;
  location?: ArchitectureLocation;
  derivation?: string;
  contributors?: Array<{ id: string; location?: ArchitectureLocation }>;
}

export interface ArchitectureProjection {
  projectId: string;
  workspaceId: string;
  snapshotId: string;
  sourceRevision: string;
  status: 'COMPLETED' | 'PARTIAL' | 'UNKNOWN' | 'STALE' | 'UNAVAILABLE';
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  diagnostics: string[];
  truncated: boolean;
  limits: { maxNodes: number; maxEdges: number; maxExpansionHops: 1 };
}

export interface ArchitectureProjectionInput {
  workspaceId: string;
  projectId: string;
  projectName: string;
  snapshotId: string;
  sourceRevision: string;
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'BLOCKED';
  files: Array<{
    relativePath: string;
    symbols: Array<{
      symbolId: string;
      name: string;
      kind: 'FUNCTION' | 'CLASS' | 'METHOD';
      span: ArchitectureLocation;
    }>;
  }>;
  dependencies: Array<{
    relativeSourcePath: string;
    resolvedTarget?: string;
    relationshipType: string;
    sourceLocation: ArchitectureLocation;
    resolutionStatus: string;
  }>;
  routes: Array<{
    relativeSourcePath: string;
    method?: string;
    declaredPath?: string;
    composedPath?: string;
    handler?: string;
    sourceLocation: ArchitectureLocation;
    resolutionStatus?: string;
  }>;
}

const MAX_NODES = 200;
const MAX_EDGES = 400;

function stablePart(value: string): string {
  return encodeURIComponent(value || 'unknown');
}

function scopedId(scope: ArchitectureProjectionInput, kind: string, identity: string): string {
  return [scope.workspaceId, scope.projectId, scope.snapshotId, kind, identity]
    .map(stablePart)
    .join('/');
}

function locationOf(relativePath: string, location: ArchitectureLocation): ArchitectureLocation {
  const result: ArchitectureLocation = {
    relativePath,
    startLine: location.startLine,
    startColumn: location.startColumn,
  };
  if (location.endLine !== undefined) result.endLine = location.endLine;
  if (location.endColumn !== undefined) result.endColumn = location.endColumn;
  return result;
}

export function buildArchitectureProjection(
  input: ArchitectureProjectionInput,
): ArchitectureProjection {
  const status =
    input.status === 'FAILED' || input.status === 'CANCELLED' || input.status === 'BLOCKED'
      ? 'UNAVAILABLE'
      : input.status;
  const nodes: ArchitectureNode[] = [];
  const edges: ArchitectureEdge[] = [];
  const nodeByIdentity = new Map<string, ArchitectureNode>();
  const fileIds = new Map<string, string>();

  const addNode = (node: ArchitectureNode): boolean => {
    if (nodeByIdentity.has(node.id)) return true;
    if (nodes.length >= MAX_NODES) return false;
    nodes.push(node);
    nodeByIdentity.set(node.id, node);
    return true;
  };
  const addEdge = (edge: ArchitectureEdge): boolean => {
    if (edges.some((candidate) => candidate.id === edge.id)) return true;
    if (edges.length >= MAX_EDGES) return false;
    edges.push(edge);
    return true;
  };

  const projectId = scopedId(input, 'project', input.projectId);
  addNode({
    id: projectId,
    kind: 'PROJECT',
    label: input.projectName,
    projectId: input.projectId,
    workspaceId: input.workspaceId,
    snapshotId: input.snapshotId,
    sourceRevision: input.sourceRevision,
    evidenceState: 'OBSERVED_STATIC',
    derivation: 'Authorized project metadata and analysis snapshot.',
  });

  for (const file of input.files) {
    const fileId = scopedId(input, 'file', file.relativePath);
    if (
      !addNode({
        id: fileId,
        kind: 'FILE',
        label: file.relativePath,
        projectId: input.projectId,
        workspaceId: input.workspaceId,
        snapshotId: input.snapshotId,
        sourceRevision: input.sourceRevision,
        evidenceState: 'OBSERVED_STATIC',
        location: { relativePath: file.relativePath, startLine: 1, startColumn: 1 },
      })
    )
      break;
    fileIds.set(file.relativePath, fileId);
    addEdge({
      id: `${projectId}:contains:${fileId}`,
      source: projectId,
      target: fileId,
      kind: 'CONTAINS',
      projectId: input.projectId,
      workspaceId: input.workspaceId,
      snapshotId: input.snapshotId,
      sourceRevision: input.sourceRevision,
      evidenceState: 'OBSERVED_STATIC',
    });
    for (const symbol of file.symbols) {
      if (symbol.kind === 'CLASS') continue;
      const symbolId = scopedId(input, 'function', `${file.relativePath}:${symbol.symbolId}`);
      if (
        !addNode({
          id: symbolId,
          kind: 'FUNCTION',
          label: symbol.name,
          projectId: input.projectId,
          workspaceId: input.workspaceId,
          snapshotId: input.snapshotId,
          sourceRevision: input.sourceRevision,
          evidenceState: 'OBSERVED_STATIC',
          location: locationOf(file.relativePath, symbol.span),
        })
      )
        break;
      addEdge({
        id: `${fileId}:contains:${symbolId}`,
        source: fileId,
        target: symbolId,
        kind: 'CONTAINS',
        projectId: input.projectId,
        workspaceId: input.workspaceId,
        snapshotId: input.snapshotId,
        sourceRevision: input.sourceRevision,
        evidenceState: 'OBSERVED_STATIC',
        location: locationOf(file.relativePath, symbol.span),
      });
    }
  }

  for (const dependency of input.dependencies) {
    const source = fileIds.get(dependency.relativeSourcePath);
    const target = dependency.resolvedTarget ? fileIds.get(dependency.resolvedTarget) : undefined;
    if (!source || !target || dependency.resolutionStatus !== 'RESOLVED_INTERNAL') continue;
    addEdge({
      id: `${source}:imports:${target}:${dependency.relationshipType}`,
      source,
      target,
      kind: 'IMPORTS',
      projectId: input.projectId,
      workspaceId: input.workspaceId,
      snapshotId: input.snapshotId,
      sourceRevision: input.sourceRevision,
      evidenceState: 'OBSERVED_STATIC',
      location: locationOf(dependency.relativeSourcePath, dependency.sourceLocation),
    });
  }

  const functionsByFileAndName = new Map<string, string>();
  for (const node of nodes) {
    if (node.kind === 'FUNCTION' && node.location) {
      functionsByFileAndName.set(`${node.location.relativePath}:${node.label}`, node.id);
    }
  }
  const functionsByName = new Map<string, ArchitectureNode[]>();
  for (const node of nodes) {
    if (node.kind !== 'FUNCTION') continue;
    const matches = functionsByName.get(node.label) ?? [];
    matches.push(node);
    functionsByName.set(node.label, matches);
  }
  for (const route of input.routes) {
    const routePath = route.composedPath ?? route.declaredPath ?? 'unresolved route';
    const routeId = scopedId(
      input,
      'api',
      `${route.relativeSourcePath}:${route.method ?? 'ANY'}:${routePath}:${route.sourceLocation.startLine}`,
    );
    const routeState: ArchitectureEvidenceState =
      route.resolutionStatus === 'UNRESOLVED' ? 'UNRESOLVED' : 'OBSERVED_STATIC';
    if (
      !addNode({
        id: routeId,
        kind: 'API',
        label: `${route.method ?? 'ANY'} ${routePath}`,
        projectId: input.projectId,
        workspaceId: input.workspaceId,
        snapshotId: input.snapshotId,
        sourceRevision: input.sourceRevision,
        evidenceState: routeState,
        location: locationOf(route.relativeSourcePath, route.sourceLocation),
      })
    )
      continue;
    const fileId = fileIds.get(route.relativeSourcePath);
    if (fileId)
      addEdge({
        id: `${fileId}:contains:${routeId}`,
        source: fileId,
        target: routeId,
        kind: 'CONTAINS',
        projectId: input.projectId,
        workspaceId: input.workspaceId,
        snapshotId: input.snapshotId,
        sourceRevision: input.sourceRevision,
        evidenceState: routeState,
        location: locationOf(route.relativeSourcePath, route.sourceLocation),
      });
    if (fileId && route.handler) {
      const functionId =
        functionsByFileAndName.get(`${route.relativeSourcePath}:${route.handler}`) ??
        functionsByName
          .get(route.handler)
          ?.find((candidate) => candidate.location?.relativePath === route.relativeSourcePath)?.id;
      if (functionId)
        addEdge({
          id: `${routeId}:handles:${functionId}`,
          source: routeId,
          target: functionId,
          kind: 'HANDLES',
          projectId: input.projectId,
          workspaceId: input.workspaceId,
          snapshotId: input.snapshotId,
          sourceRevision: input.sourceRevision,
          evidenceState: routeState,
          location: locationOf(route.relativeSourcePath, route.sourceLocation),
          derivation: 'Exact static handler name matched within the same authorized source file.',
        });
    }
  }

  const truncated = nodes.length >= MAX_NODES || edges.length >= MAX_EDGES;
  return {
    projectId: input.projectId,
    workspaceId: input.workspaceId,
    snapshotId: input.snapshotId,
    sourceRevision: input.sourceRevision,
    status,
    nodes,
    edges,
    diagnostics: truncated ? ['ARCHITECTURE_GRAPH_LIMIT_REACHED'] : [],
    truncated,
    limits: { maxNodes: MAX_NODES, maxEdges: MAX_EDGES, maxExpansionHops: 1 },
  };
}

export function oneHopNodeIds(projection: ArchitectureProjection, nodeId: string): Set<string> {
  const visible = new Set([nodeId]);
  for (const edge of projection.edges) {
    if (edge.source === nodeId) visible.add(edge.target);
    if (edge.target === nodeId) visible.add(edge.source);
  }
  return visible;
}

export function traceArchitecture(
  projection: ArchitectureProjection,
  nodeId: string,
): { upstream: Set<string>; downstream: Set<string> } {
  function walk(reverse: boolean): Set<string> {
    const visited = new Set<string>([nodeId]);
    const queue = [nodeId];
    while (queue.length && visited.size <= projection.limits.maxNodes) {
      const current = queue.shift()!;
      for (const edge of projection.edges) {
        const next = reverse
          ? edge.target === current
            ? edge.source
            : null
          : edge.source === current
            ? edge.target
            : null;
        if (next && !visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    return visited;
  }
  return { upstream: walk(true), downstream: walk(false) };
}
