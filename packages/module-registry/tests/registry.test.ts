import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MODULE_REGISTRY,
  NAVIGATION_GROUPS,
  searchModules,
  validateModuleRegistry,
} from '../src/index.js';

describe('authoritative module registry', () => {
  it('matches the 45-module docs catalogue exactly', () => {
    const catalogue = JSON.parse(
      readFileSync(resolve(process.cwd(), '../../docs/modules.json'), 'utf8'),
    ) as Array<{ id: string; title: string; features: string[] }>;
    expect(MODULE_REGISTRY.map(({ id, title }) => ({ id, title }))).toEqual(
      catalogue.map(({ id, title }) => ({ id, title })),
    );
    expect(
      MODULE_REGISTRY.map(({ id, phase, requirementCount }) => ({ id, phase, requirementCount })),
    ).toEqual(
      catalogue.map(({ id, phase, features }) => ({
        id,
        phase,
        requirementCount: features.length,
      })),
    );
    expect(
      MODULE_REGISTRY.every((module) => module.requirementCount === module.features.length),
    ).toBe(true);
  });

  it('validates unique IDs, stable ordering and all seven groups', () => {
    expect(() => validateModuleRegistry()).not.toThrow();
    expect(MODULE_REGISTRY).toHaveLength(45);
    expect(new Set(MODULE_REGISTRY.map((module) => module.id)).size).toBe(45);
    expect(
      NAVIGATION_GROUPS.every((group) => MODULE_REGISTRY.some((module) => module.group === group)),
    ).toBe(true);
  });

  it('searches IDs, names and groups and preserves honest status', () => {
    expect(searchModules('01')[0]?.title).toBe('Project connectivity and workspace');
    expect(searchModules('AI Engineering').length).toBeGreaterThan(0);
    expect(searchModules('does-not-exist')).toHaveLength(0);
    expect(MODULE_REGISTRY.find((module) => module.id === '01')?.status).toBe('PARTIAL');
    expect(
      MODULE_REGISTRY.filter((module) => module.id !== '01').every(
        (module) => module.status === 'PLANNED',
      ),
    ).toBe(true);
  });
});
