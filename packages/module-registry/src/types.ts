export interface ModuleCatalogueEntry {
  id: string;
  title: string;
  priority: string;
  phase: number;
  features: readonly string[];
}

export const NAVIGATION_GROUPS = [
  'Workspace',
  'Intelligence',
  'Developer Tools',
  'Planning & Verification',
  'Knowledge',
  'AI Engineering',
  'Administration',
] as const;

export type NavigationGroup = (typeof NAVIGATION_GROUPS)[number];
export type ModuleStatus = 'AVAILABLE' | 'PARTIAL' | 'PLANNED';

export interface ModuleRegistryEntry extends ModuleCatalogueEntry {
  group: NavigationGroup;
  description: string;
  featureReferences: readonly string[];
  requirementCount: number;
  status: ModuleStatus;
  prerequisites: readonly string[];
  permissions: readonly string[];
}
