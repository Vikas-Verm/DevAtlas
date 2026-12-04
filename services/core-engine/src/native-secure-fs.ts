import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';

export interface NativeWalkLimits {
  maxDepth: number;
  maxEntries: number;
  maxManifestBytes: number;
  maxTotalManifestBytes: number;
  maxRecordBytes?: number;
}

export interface NativeSourceLimits {
  maxSourceBytes: number;
  maxRecordBytes?: number;
}

export interface NativeSourceResult {
  relativePath: string;
  device: number;
  inode: number;
  bytes: number;
  content: string;
  sha256: string;
}

const MAX_NATIVE_DEPTH = 12;
const MAX_SOURCE_BYTES = 128 * 1024;

export type NativeWalkRecord =
  | { kind: 'ROOT'; dev: number; ino: number }
  | {
      kind: 'DIRECTORY' | 'FILE' | 'GIT';
      relativePath: string;
      extension?: string;
      device?: number;
      inode?: number;
    }
  | { kind: 'MANIFEST'; relativePath: string; content: string }
  | { kind: 'LIMIT'; code: 'MAX_DEPTH' | 'MAX_ENTRIES' }
  | { kind: 'ERROR'; code: string };

export function nativeHelperPath(): string {
  const defaultPath = join(dirname(fileURLToPath(import.meta.url)), '../native/secure_fs_helper');
  if (process.env.DEVATLAS_ALLOW_NATIVE_HELPER_OVERRIDE === '1') {
    const override = process.env.DEVATLAS_SECURE_FS_HELPER;
    if (override && isAbsolute(override)) return resolve(override);
  }
  return defaultPath;
}

export async function nativeHelperAvailable(): Promise<boolean> {
  if (!['darwin', 'linux'].includes(process.platform)) return false;
  try {
    await access(nativeHelperPath(), constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function parseRecord(line: string): NativeWalkRecord | undefined {
  const [kind, first, second] = line.split('\t');
  if (kind === 'R' && first && second) {
    const dev = Number(first);
    const ino = Number(second);
    if (Number.isSafeInteger(dev) && Number.isSafeInteger(ino) && dev >= 0 && ino >= 0)
      return { kind: 'ROOT', dev, ino };
    throw new Error('MALFORMED_NATIVE_RECORD');
  }
  if (kind === 'D' && first) {
    const device = second === undefined ? undefined : Number(second);
    const inode = line.split('\t')[3] === undefined ? undefined : Number(line.split('\t')[3]);
    if (
      (device !== undefined && !Number.isSafeInteger(device)) ||
      (inode !== undefined && !Number.isSafeInteger(inode))
    )
      throw new Error('MALFORMED_NATIVE_RECORD');
    return {
      kind: 'DIRECTORY',
      relativePath: first,
      ...(device !== undefined ? { device } : {}),
      ...(inode !== undefined ? { inode } : {}),
    };
  }
  if (kind === 'F' && first) {
    const fields = line.split('\t');
    const device = fields[3] === undefined ? undefined : Number(fields[3]);
    const inode = fields[4] === undefined ? undefined : Number(fields[4]);
    if (
      (device !== undefined && !Number.isSafeInteger(device)) ||
      (inode !== undefined && !Number.isSafeInteger(inode))
    )
      throw new Error('MALFORMED_NATIVE_RECORD');
    return {
      kind: 'FILE',
      relativePath: first,
      extension: second ?? '',
      ...(device !== undefined ? { device } : {}),
      ...(inode !== undefined ? { inode } : {}),
    };
  }
  if (kind === 'G' && first) return { kind: 'GIT', relativePath: first };
  if (kind === 'M' && first && second !== undefined) {
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(second))
      throw new Error('MALFORMED_NATIVE_RECORD');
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

function validSourcePath(value: string): boolean {
  return (
    value.length > 0 &&
    !isAbsolute(value) &&
    !value.includes('\\') &&
    value.split('/').every((part) => part.length > 0 && part !== '.' && part !== '..') &&
    ['.js', '.jsx', '.ts', '.tsx'].some((extension) => value.endsWith(extension))
  );
}

function parseSourceRecord(line: string): NativeSourceResult {
  const [kind, relativePath, device, inode, bytes, encoded] = line.split('\t');
  if (kind !== 'S' || !relativePath || !device || !inode || !bytes || encoded === undefined)
    throw Object.assign(new Error('MALFORMED_NATIVE_SOURCE_RECORD'), {
      code: 'MALFORMED_NATIVE_SOURCE_RECORD',
    });
  if (!validSourcePath(relativePath))
    throw Object.assign(new Error('SOURCE_ENTRY_REJECTED'), { code: 'SOURCE_ENTRY_REJECTED' });
  const parsedDevice = Number(device);
  const parsedInode = Number(inode);
  const parsedBytes = Number(bytes);
  if (
    !Number.isSafeInteger(parsedDevice) ||
    !Number.isSafeInteger(parsedInode) ||
    !Number.isSafeInteger(parsedBytes) ||
    parsedDevice < 0 ||
    parsedInode < 0 ||
    parsedBytes < 0
  )
    throw Object.assign(new Error('MALFORMED_NATIVE_SOURCE_RECORD'), {
      code: 'MALFORMED_NATIVE_SOURCE_RECORD',
    });
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded))
    throw Object.assign(new Error('MALFORMED_NATIVE_SOURCE_RECORD'), {
      code: 'MALFORMED_NATIVE_SOURCE_RECORD',
    });
  const buffer = Buffer.from(encoded, 'base64');
  if (buffer.byteLength !== parsedBytes)
    throw Object.assign(new Error('MALFORMED_NATIVE_SOURCE_RECORD'), {
      code: 'MALFORMED_NATIVE_SOURCE_RECORD',
    });
  return {
    relativePath,
    device: parsedDevice,
    inode: parsedInode,
    bytes: parsedBytes,
    content: buffer.toString('utf8'),
    sha256: createHash('sha256').update(buffer).digest('hex'),
  };
}

export async function acquireNativeSource(
  root: string,
  relativePath: string,
  limits: NativeSourceLimits,
  signal?: AbortSignal,
): Promise<NativeSourceResult> {
  if (!validSourcePath(relativePath))
    throw Object.assign(new Error('SOURCE_ENTRY_REJECTED'), { code: 'SOURCE_ENTRY_REJECTED' });
  if (
    !Number.isInteger(limits.maxSourceBytes) ||
    limits.maxSourceBytes <= 0 ||
    limits.maxSourceBytes > MAX_SOURCE_BYTES
  )
    throw Object.assign(new Error('INVALID_SOURCE_LIMIT'), { code: 'INVALID_SOURCE_LIMIT' });
  if (!(await nativeHelperAvailable()))
    throw Object.assign(new Error('UNSUPPORTED_SAFE_SOURCE_ACQUISITION'), {
      code: 'UNSUPPORTED_SAFE_SOURCE_ACQUISITION',
    });
  const child = spawn(
    nativeHelperPath(),
    ['--source', root, relativePath, String(limits.maxSourceBytes)],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  let stderr = '';
  const maxStderrBytes = 16 * 1024;
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk: string) => {
    if (Buffer.byteLength(stderr) < maxStderrBytes)
      stderr += chunk.slice(0, maxStderrBytes - Buffer.byteLength(stderr));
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
    const exitPromise = new Promise<number>((resolve, reject) => {
      child.once('error', reject);
      child.once('close', (code) => resolve(code ?? 1));
    });
    const chunks: string[] = [];
    const maxRecordBytes = limits.maxRecordBytes ?? 256 * 1024;
    for await (const chunk of child.stdout) {
      const text = chunk.toString();
      if (Buffer.byteLength(text, 'utf8') > maxRecordBytes) {
        stop();
        throw Object.assign(new Error('NATIVE_RECORD_SIZE'), { code: 'NATIVE_RECORD_SIZE' });
      }
      chunks.push(text);
    }
    const exitCode = await exitPromise;
    if (signal?.aborted) throw Object.assign(new Error('CANCELLED'), { code: 'CANCELLED' });
    const output = chunks.join('').trimEnd();
    const lines = output.split('\n');
    if (exitCode !== 0) {
      const protocolError = lines.find((line) => line.startsWith('E\t'))?.slice(2);
      const code = protocolError || 'NATIVE_HELPER_FAILED';
      throw Object.assign(new Error(code), { code });
    }
    const [line] = lines;
    if (lines.length !== 1 || !line)
      throw Object.assign(new Error('MALFORMED_NATIVE_SOURCE_RECORD'), {
        code: 'MALFORMED_NATIVE_SOURCE_RECORD',
      });
    return parseSourceRecord(line);
  } finally {
    signal?.removeEventListener('abort', stop);
    stop();
  }
}

export async function walkNativeFilesystem(
  root: string,
  limits: NativeWalkLimits,
  signal: AbortSignal | undefined,
  onRecord: (record: NativeWalkRecord) => Promise<boolean>,
): Promise<void> {
  if (
    !Number.isInteger(limits.maxDepth) ||
    limits.maxDepth < 0 ||
    limits.maxDepth > MAX_NATIVE_DEPTH
  )
    throw Object.assign(new Error('INVALID_NATIVE_DEPTH'), { code: 'INVALID_NATIVE_DEPTH' });
  if (!(await nativeHelperAvailable()))
    throw Object.assign(new Error('UNSUPPORTED_SAFE_TRAVERSAL'), {
      code: 'UNSUPPORTED_SAFE_TRAVERSAL',
    });
  const child = spawn(
    nativeHelperPath(),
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
  const maxStderrBytes = 16 * 1024;
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk: string) => {
    if (Buffer.byteLength(stderr) < maxStderrBytes) {
      stderr += chunk.slice(0, maxStderrBytes - Buffer.byteLength(stderr));
    }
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
    const exitPromise = new Promise<number>((resolve, reject) => {
      child.once('error', reject);
      child.once('close', (code) => resolve(code ?? 1));
    });
    const lines = createInterface({ input: child.stdout });
    for await (const line of lines) {
      const recordBytes = Buffer.byteLength(line, 'utf8');
      if (recordBytes > (limits.maxRecordBytes ?? 128 * 1024)) {
        stop();
        throw Object.assign(new Error('NATIVE_RECORD_SIZE'), { code: 'NATIVE_RECORD_SIZE' });
      }
      if (signal?.aborted) throw Object.assign(new Error('CANCELLED'), { code: 'CANCELLED' });
      const record = parseRecord(line);
      if (record && !(await onRecord(record))) {
        stop();
        throw Object.assign(new Error('OBSERVATION_STOPPED'), { code: 'OBSERVATION_STOPPED' });
      }
    }
    const exitCode = await exitPromise;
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
