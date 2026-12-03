import { AUTHORITATIVE_MODULE_CATALOGUE } from './catalogue.generated.js';
import { NAVIGATION_GROUPS, type ModuleRegistryEntry, type NavigationGroup } from './types.js';

const groupById: Record<string, NavigationGroup> = {
  '01': 'Workspace',
  '06': 'Workspace',
  '31': 'Workspace',
  '02': 'Intelligence',
  '03': 'Intelligence',
  '04': 'Intelligence',
  '05': 'Intelligence',
  '08': 'Intelligence',
  '18': 'Intelligence',
  '26': 'Intelligence',
  '34': 'Intelligence',
  '07': 'Developer Tools',
  '09': 'Developer Tools',
  '10': 'Developer Tools',
  '11': 'Developer Tools',
  '12': 'Developer Tools',
  '13': 'Developer Tools',
  '14': 'Developer Tools',
  '15': 'Developer Tools',
  '16': 'Developer Tools',
  '37': 'Developer Tools',
  '17': 'Planning & Verification',
  '19': 'Planning & Verification',
  '20': 'Planning & Verification',
  '21': 'Planning & Verification',
  '22': 'Planning & Verification',
  '23': 'Planning & Verification',
  '24': 'Planning & Verification',
  '27': 'Planning & Verification',
  '29': 'Planning & Verification',
  '28': 'Knowledge',
  '30': 'Knowledge',
  '32': 'Knowledge',
  '33': 'Knowledge',
  '25': 'AI Engineering',
  '39': 'AI Engineering',
  '40': 'AI Engineering',
  '41': 'AI Engineering',
  '42': 'AI Engineering',
  '43': 'AI Engineering',
  '44': 'AI Engineering',
  '35': 'Administration',
  '36': 'Administration',
  '38': 'Administration',
  '45': 'Administration',
};
const moduleStatus: Record<string, ModuleRegistryEntry['status']> = { '01': 'PARTIAL' };

export const MODULE_REGISTRY: readonly ModuleRegistryEntry[] = AUTHORITATIVE_MODULE_CATALOGUE.map(
  (module) => ({
    ...module,
    group: groupById[module.id] ?? 'Administration',
    description: `${module.title} catalogue module; operational scope remains governed by its feature register entries.`,
    featureReferences: module.features.map(
      (_feature, index) => `${module.id}.${String(index + 1).padStart(2, '0')}`,
    ),
    requirementCount: module.features.length,
    status: moduleStatus[module.id] ?? 'PLANNED',
    prerequisites: module.id === '01' ? ['Trusted Electron workspace bridge'] : [],
    permissions: module.id === '01' ? ['READ_SOURCE'] : [],
  }),
);

export function validateModuleRegistry(): void {
  const ids = MODULE_REGISTRY.map((module) => module.id);
  if (MODULE_REGISTRY.length !== 45 || new Set(ids).size !== 45)
    throw new Error('MODULE_REGISTRY_COUNT_OR_DUPLICATE_ERROR');
  if (MODULE_REGISTRY.some((module) => !groupById[module.id]))
    throw new Error('MODULE_REGISTRY_GROUP_MAPPING_ERROR');
  if (NAVIGATION_GROUPS.some((group) => !MODULE_REGISTRY.some((module) => module.group === group)))
    throw new Error('MODULE_REGISTRY_GROUP_COVERAGE_ERROR');
}
validateModuleRegistry();

export function searchModules(query: string): readonly ModuleRegistryEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return MODULE_REGISTRY;
  return MODULE_REGISTRY.filter(
    (module) =>
      module.id.toLowerCase().includes(normalized) ||
      module.title.toLowerCase().includes(normalized) ||
      module.group.toLowerCase().includes(normalized),
  );
}

export { NAVIGATION_GROUPS } from './types.js';
export type {
  ModuleCatalogueEntry,
  ModuleRegistryEntry,
  ModuleStatus,
  NavigationGroup,
} from './types.js';
