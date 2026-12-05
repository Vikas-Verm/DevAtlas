import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { findAvailableLoopbackPort } from './dev_desktop_port.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const electron = resolve(root, 'apps/desktop/node_modules/.bin/electron');
const coreBuild = spawnSync(pnpm, ['--filter', '@devatlas/core-engine', 'build'], {
  cwd: root,
  stdio: 'inherit',
});
if (coreBuild.status !== 0) process.exit(coreBuild.status ?? 1);
const mainBuild = spawnSync(
  pnpm,
  ['--filter', '@devatlas/desktop', 'exec', 'tsc', '-p', 'tsconfig.main.json'],
  { cwd: root, stdio: 'inherit' },
);
if (mainBuild.status !== 0) process.exit(mainBuild.status ?? 1);
const rendererPort = await findAvailableLoopbackPort();
const rendererUrl = `http://127.0.0.1:${rendererPort}`;
const vite = spawn(
  pnpm,
  [
    '--filter',
    '@devatlas/desktop',
    'exec',
    'vite',
    '--config',
    'vite.config.ts',
    '--host',
    '127.0.0.1',
    '--port',
    String(rendererPort),
    '--strictPort',
  ],
  { cwd: root, stdio: 'inherit' },
);
let desktop;
let shuttingDown = false;

async function waitForRenderer() {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(rendererUrl);
      if (response.ok) return;
    } catch {
      // The renderer is still starting; retry after the bounded delay.
    }
    await delay(250);
  }
  throw new Error(`Renderer did not become available at ${rendererUrl}`);
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (desktop && !desktop.killed) desktop.kill('SIGTERM');
  if (!vite.killed) vite.kill('SIGTERM');
  setTimeout(() => process.exit(code), 250).unref();
}

vite.once('error', () => shutdown(1));
vite.once('exit', (code) => {
  if (!shuttingDown && code !== 0) shutdown(code ?? 1);
});
process.once('SIGINT', () => shutdown());
process.once('SIGTERM', () => shutdown());

try {
  await waitForRenderer();
  desktop = spawn(electron, [resolve(root, 'apps/desktop/dist/main/main.js')], {
    cwd: root,
    env: { ...process.env, DEVATLAS_RENDERER_URL: rendererUrl },
    stdio: 'inherit',
  });
  desktop.once('error', () => shutdown(1));
  desktop.once('exit', (code) => shutdown(code ?? 0));
} catch (error) {
  console.error(error);
  shutdown(1);
}
