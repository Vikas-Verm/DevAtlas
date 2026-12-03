import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const catalogue = JSON.parse(readFileSync(resolve(root, 'docs/modules.json'), 'utf8'));
const contents = [
  '// Generated from docs/modules.json by scripts/generate_module_registry.mjs. Do not edit manually.',
  'import type { ModuleCatalogueEntry } from "./types.js";',
  '',
  'export const AUTHORITATIVE_MODULE_CATALOGUE: readonly ModuleCatalogueEntry[] = ',
  `${JSON.stringify(catalogue, null, 2)} as const;`,
  '',
].join('\n');
writeFileSync(resolve(root, 'packages/module-registry/src/catalogue.generated.ts'), contents);
