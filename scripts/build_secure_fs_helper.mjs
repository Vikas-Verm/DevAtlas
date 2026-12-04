import { access, mkdir } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, URL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = join(root, 'services/core-engine/native/secure_fs_helper.c');
const output = join(root, 'services/core-engine/native/secure_fs_helper');

if (!['darwin', 'linux'].includes(process.platform)) {
  process.stdout.write(
    `secure filesystem helper skipped on ${process.platform}; runtime will fail closed\n`,
  );
  process.exit(0);
}

try {
  await access(output, constants.X_OK);
  process.stdout.write(`secure filesystem helper already built: ${output}\n`);
  process.exit(0);
} catch {
  // Build below.
}

await mkdir(join(root, 'services/core-engine/native'), { recursive: true });
const compiler = process.env.CC || (process.platform === 'darwin' ? 'cc' : 'cc');
const child = spawn(
  compiler,
  ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', source, '-o', output],
  {
    stdio: 'inherit',
  },
);
child.on('error', (error) => {
  console.error(`secure filesystem helper unavailable: ${error.message}`);
  process.exit(0);
});
child.on('exit', (code, signal) => {
  if (code === 0) process.stdout.write(`secure filesystem helper built: ${output}\n`);
  else
    console.error(
      `secure filesystem helper build failed (${code ?? signal}); runtime will fail closed`,
    );
  process.exit(0);
});
