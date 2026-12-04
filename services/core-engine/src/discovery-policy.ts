export const DISCOVERY_DEPTH_OPTIONS = [4, 8, 12] as const;
export type DiscoveryDepth = (typeof DISCOVERY_DEPTH_OPTIONS)[number];

export function isDiscoveryDepth(value: unknown): value is DiscoveryDepth {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    DISCOVERY_DEPTH_OPTIONS.includes(value as DiscoveryDepth)
  );
}
