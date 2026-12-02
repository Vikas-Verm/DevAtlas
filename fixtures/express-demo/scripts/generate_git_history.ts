import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

const fixtureRoot = resolve(import.meta.dirname, '..');
const destinationArg = process.argv[2];
if (!destinationArg)
  throw new Error('Usage: pnpm fixture:git -- /absolute/path/to/disposable-repo');
const destination = resolve(destinationArg);
if (destination === fixtureRoot || destination.startsWith(`${fixtureRoot}${sep}`))
  throw new Error('Choose a disposable directory outside the tracked fixture');
if (existsSync(destination) && (await readdir(destination)).length > 0)
  throw new Error('Refusing to overwrite a non-empty directory');
await mkdir(destination, { recursive: true });

async function copyFixture(source: string, target: string): Promise<void> {
  const entries = await readdir(source, { withFileTypes: true });
  await mkdir(target, { recursive: true });
  for (const entry of entries) {
    if (['.git', 'node_modules', 'dist', 'coverage'].includes(entry.name)) continue;
    const from = resolve(source, entry.name);
    const to = resolve(target, entry.name);
    if (entry.isDirectory()) await copyFixture(from, to);
    else await cp(from, to);
  }
}

function git(...args: string[]): string {
  const result = spawnSync('git', ['-C', destination, ...args], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || `git ${args.join(' ')} failed`);
  return result.stdout.trim();
}

function commit(message: string): string {
  git('add', '.');
  git('commit', '-m', message);
  return git('rev-parse', 'HEAD');
}

await copyFixture(fixtureRoot, destination);
git('init', '-b', 'main');
git('config', 'user.name', 'DevAtlas Synthetic Fixture');
git('config', 'user.email', 'fixture@devatlas.local');
const initial = commit('fixture: initial Express backend');
await writeFile(resolve(destination, 'CHANGELOG.md'), 'Synthetic API baseline\n');
const api = commit('fixture: document API behavior');
git('switch', '-c', 'feature/audit-timing');
await writeFile(
  resolve(destination, 'AUDIT_SCENARIO.md'),
  'The timing-failure scenario is intentionally reproducible.\n',
);
const audit = commit('fixture: capture audit timing scenario');
git('switch', 'main');
console.log(
  JSON.stringify(
    { destination, branches: ['main', 'feature/audit-timing'], commits: { initial, api, audit } },
    null,
    2,
  ),
);
