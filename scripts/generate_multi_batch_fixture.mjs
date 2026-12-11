import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.argv[2] ?? '/Users/apple/DevAtlas-Test/phase3/multi-batch-indexing';
const domains = ['billing', 'orders', 'catalog', 'identity', 'notifications'];
const layers = [
  'routes',
  'middleware',
  'controllers',
  'services',
  'models',
  'utilities',
  'helpers',
  'configuration',
  'adapters',
];
let count = 0;
for (const domain of domains) {
  for (const layer of layers) {
    for (let index = 0; index < 10; index += 1) {
      const path = join(
        root,
        'src',
        domain,
        layer,
        `${layer}-${String(index).padStart(2, '0')}.ts`,
      );
      const nextDomain = domains[(domains.indexOf(domain) + 1) % domains.length];
      const target = `../../${nextDomain}/services/services-00`;
      const content = `// Synthetic authorized fixture: ${domain}/${layer}/${index}\nimport { ${nextDomain}Dependency } from '${target}';\nexport const ${domain}${layer}${index} = { domain: '${domain}', layer: '${layer}', dependency: ${nextDomain}Dependency };\n`;
      await mkdir(join(root, 'src', domain, layer), { recursive: true });
      await writeFile(path, content, 'utf8');
      count += 1;
    }
  }
}
await mkdir(join(root, 'docs'), { recursive: true });
await writeFile(
  join(root, 'docs', 'README.md'),
  `Synthetic DevAtlas multi-batch fixture\nEligible supported source files: ${count}\nDomains: ${domains.join(', ')}\nLayers: ${layers.join(', ')}\n`,
  'utf8',
);
await writeFile(join(root, '.env.example'), 'SYNTHETIC_FIXTURE=true\n', 'utf8');
console.log(
  JSON.stringify({
    root,
    eligibleSourceFiles: count,
    domains: domains.length,
    layers: layers.length,
  }),
);
