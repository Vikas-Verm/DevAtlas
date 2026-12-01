import { cp, mkdir, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(repositoryRoot, 'specs/contracts/v1');
const destination = resolve(repositoryRoot, 'packages/contracts/dist/schemas');
await mkdir(destination, { recursive: true });
for (const file of await readdir(source)) {
  if (file.endsWith('.schema.json')) await cp(resolve(source, file), resolve(destination, file));
}
