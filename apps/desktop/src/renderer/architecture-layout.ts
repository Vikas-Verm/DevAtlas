import type { ArchitectureEdge, ArchitectureNode } from './architecture-graph';
import { ARCHITECTURE_LAYERS } from './architecture-modules';

export const NODE_WIDTH = 178;
export const NODE_HEIGHT = 64;
export const MIN_USER_ZOOM = 0.35;
export const READABLE_ZOOM = 0.75;
const COLUMN_GAP = 42;
const ROW_GAP = 42;
const LEFT = 28;
const TOP = 66;

export interface PlacedModule {
  node: ArchitectureNode;
  x: number;
  y: number;
}

export function layoutModules(nodes: ArchitectureNode[], edges: ArchitectureEdge[]) {
  const layers = [...new Set(nodes.map((node) => node.layer ?? 'Other'))].sort(
    (a, b) =>
      ARCHITECTURE_LAYERS.indexOf(a as (typeof ARCHITECTURE_LAYERS)[number]) -
      ARCHITECTURE_LAYERS.indexOf(b as (typeof ARCHITECTURE_LAYERS)[number]),
  );
  const areas = [...new Set(nodes.map((node) => node.label.split(' · ')[0]))].sort();
  const placed: PlacedModule[] = nodes.map((node) => ({
    node,
    x: LEFT + layers.indexOf(node.layer ?? 'Other') * (NODE_WIDTH + COLUMN_GAP),
    y: TOP + areas.indexOf(node.label.split(' · ')[0]) * (NODE_HEIGHT + ROW_GAP),
  }));
  // Dense custom projects can have many areas. These bounds remain truthful and scrollable at a
  // readable zoom; the renderer does not pretend that unacquired files were mapped.
  const width = Math.max(
    300,
    LEFT * 2 + layers.length * NODE_WIDTH + Math.max(0, layers.length - 1) * COLUMN_GAP,
  );
  const height = Math.max(
    220,
    TOP + areas.length * NODE_HEIGHT + Math.max(0, areas.length - 1) * ROW_GAP + 50,
  );
  const positions = new Map(placed.map((item) => [item.node.id, item]));
  const paths = edges
    .map((edge) => ({ edge, d: routeEdge(edge, positions, height) }))
    .filter((item) => item.d);
  return { layers, placed, width, height, paths };
}

export function routeEdge(
  edge: ArchitectureEdge,
  positions: ReadonlyMap<string, PlacedModule>,
  height: number,
): string | null {
  const source = positions.get(edge.source);
  const target = positions.get(edge.target);
  if (!source || !target) return null;
  const forward = source.x < target.x;
  const adjacent = Math.abs(source.x - target.x) <= NODE_WIDTH + COLUMN_GAP + 1;
  const same = source.x === target.x;
  const startX = forward || same ? source.x + NODE_WIDTH : source.x;
  const endX = forward ? target.x : target.x + NODE_WIDTH;
  const startY = source.y + NODE_HEIGHT / 2;
  const endY = target.y + NODE_HEIGHT / 2;
  if (forward && adjacent) {
    const gap = endX - startX;
    return `M ${startX} ${startY} C ${startX + gap / 2} ${startY}, ${endX - gap / 2} ${endY}, ${endX} ${endY}`;
  }
  if (same) {
    const outer = startX + 18;
    return `M ${startX} ${startY} L ${outer} ${startY} L ${outer} ${endY} L ${endX} ${endY}`;
  }
  const startPort = startX + (forward ? 18 : -18);
  const endPort = endX + (forward ? -18 : 18);
  // Nonadjacent edges travel through an empty corridor above or below the nodes. This
  // avoids presenting a straight line through an intermediate module as a relationship.
  const corridor = forward ? 52 : height - 25;
  return `M ${startX} ${startY} L ${startPort} ${startY} L ${startPort} ${corridor} L ${endPort} ${corridor} L ${endPort} ${endY} L ${endX} ${endY}`;
}

export function fitGraph(
  width: number,
  height: number,
  stageWidth: number,
  stageHeight: number,
  mode: 'readable' | 'overview' = 'readable',
) {
  const scale = Math.min(1, (width - 32) / stageWidth, (height - 32) / stageHeight);
  // The default view favors legibility and lets the user pan a wide map. Explicit overview
  // is allowed to go below the readable scale so every node and routed edge can be seen.
  const zoom =
    mode === 'overview' ? Math.max(MIN_USER_ZOOM, scale) : Math.max(READABLE_ZOOM, scale);
  const fullyFits = stageWidth * zoom <= width - 32 && stageHeight * zoom <= height - 32;
  return {
    zoom,
    pan: {
      x: fullyFits ? Math.max(12, (width - stageWidth * zoom) / 2) : 12,
      y: Math.max(12, (height - stageHeight * zoom) / 2),
    },
    fullyFits,
  };
}
