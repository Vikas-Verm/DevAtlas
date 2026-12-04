import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

export interface NativeWalkLimits {
  maxDepth: number;
  maxEntries: number;
  maxManifestBytes: number;
  maxTotalManifestBytes: number;
}

export type NativeWalkRecord =
  | { kind: 'ROOT'; dev: number; ino: number }
  | { kind: 'DIRECTORY' | 'FILE' | 'GIT'; relativePath: string; extension?: string }
  | { kind: 'MANIFEST'; relativePath: string; content: string }
  | { kind: 'LIMIT'; code: 'MAX_DEPTH' | 'MAX_ENTRIES' }
  | { kind: 'ERROR'; code: string };

function helperPath(): string {
  return (
    process.env.DEVATLAS_SECURE_FS_HELPER ??
    join(dirname(fileURLToPath(import.meta.url)), '../native/secure_fs_helper')
  );
}

export async function nativeHelperAvailable(): Promise<boolean> {
  if (!['darwin', 'linux'].includes(process.platform)) return false;
  try {
    await access(helperPath(), constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function parseRecord(line: string): NativeWalkRecord | undefined {
  const [kind, first, second] = line.split('\t');
  if (kind === 'R' && first && second)
    return { kind: 'ROOT', dev: Number(first), ino: Number(second) };
  if (kind === 'D' && first) return { kind: 'DIRECTORY', relativePath: first };
  if (kind === 'F' && first) return { kind: 'FILE', relativePath: first, extension: second ?? '' };
  if (kind === 'G' && first) return { kind: 'GIT', relativePath: first };
  if (kind === 'M' && first && second !== undefined) {
    return {
      kind: 'MANIFEST',
      relativePath: first,
      content: Buffer.from(second, 'base64').toString('utf8'),
    };
  }
  if (kind === 'L' && (first === 'MAX_DEPTH' || first === 'MAX_ENTRIES'))
    return { kind: 'LIMIT', code: first };
  if (kind === 'E' && first) return { kind: 'ERROR', code: first };
  if (line === 'DONE') return undefined;
  throw new Error('MALFORMED_NATIVE_RECORD');
}

export async function walkNativeFilesystem(
  root: string,
  limits: NativeWalkLimits,
  signal: AbortSignal | undefined,
  onRecord: (record: NativeWalkRecord) => Promise<boolean>,
): Promise<void> {
  if (!(await nativeHelperAvailable()))
    throw Object.assign(new Error('UNSUPPORTED_SAFE_TRAVERSAL'), {
      code: 'UNSUPPORTED_SAFE_TRAVERSAL',
    });
  const child = spawn(
    helperPath(),
    [
      root,
      String(limits.maxDepth),
      String(limits.maxEntries),
      String(limits.maxManifestBytes),
      String(limits.maxTotalManifestBytes),
    ],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk: string) => {
    stderr += chunk;
  });
  let stopped = false;
  const stop = () => {
    if (!stopped) {
      stopped = true;
      child.kill('SIGTERM');
    }
  };
  signal?.addEventListener('abort', stop, { once: true });
  try {
    const lines = createInterface({ input: child.stdout });
    for await (const line of lines) {
      if (signal?.aborted) throw Object.assign(new Error('CANCELLED'), { code: 'CANCELLED' });
      const record = parseRecord(line);
      if (record && !(await onRecord(record))) {
        stop();
        throw Object.assign(new Error('OBSERVATION_STOPPED'), { code: 'OBSERVATION_STOPPED' });
      }
    }
    const exitCode = await new Promise<number>((resolve) =>
      child.once('close', (code) => resolve(code ?? 1)),
    );
    if (signal?.aborted) throw Object.assign(new Error('CANCELLED'), { code: 'CANCELLED' });
    if (exitCode !== 0)
      throw Object.assign(new Error(stderr.trim() || 'NATIVE_HELPER_FAILED'), {
        code: 'NATIVE_HELPER_FAILED',
      });
  } finally {
    signal?.removeEventListener('abort', stop);
    stop();
  }
}
