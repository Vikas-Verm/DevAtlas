import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CORE_ENGINE_PROTOCOL_VERSION,
  MAX_CORE_ENGINE_IN_FLIGHT_REQUESTS,
  MAX_CORE_ENGINE_MESSAGE_BYTES,
  parseCoreEngineMessage,
  serializeCoreEngineMessage,
  type CoreEngineResponse,
} from './managed-protocol.js';

export type CoreEngineLifecycle = 'STARTING' | 'READY' | 'FAILED' | 'STOPPED';
export interface CoreEngineStatus {
  state: CoreEngineLifecycle;
  protocolVersion: string;
  engineVersion?: string;
  pid?: number;
  lastError?: string;
}

interface PendingRequest {
  resolve: (value: NonNullable<CoreEngineResponse['payload']>) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
  signal: AbortSignal | undefined;
  onAbort: (() => void) | undefined;
}

function runtimeEntry(): string {
  const currentDirectory = dirname(fileURLToPath(import.meta.url));
  const compiled = resolve(currentDirectory, 'managed-process.js');
  if (existsSync(compiled)) return compiled;
  return resolve(currentDirectory, '../dist/managed-process.js');
}

export class ManagedCoreEngineClient {
  private child: ChildProcessWithoutNullStreams | undefined;
  private buffer = '';
  private readonly pending = new Map<string, PendingRequest>();
  private startPromise: Promise<void> | undefined;
  private status: CoreEngineStatus = {
    state: 'STOPPED',
    protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
  };

  getStatus(): CoreEngineStatus {
    return { ...this.status };
  }

  async start(timeoutMs = 2_000): Promise<void> {
    if (this.status.state === 'READY') return;
    if (this.startPromise) return this.startPromise;
    this.status = { state: 'STARTING', protocolVersion: CORE_ENGINE_PROTOCOL_VERSION };
    this.startPromise = new Promise<void>((resolveStart, rejectStart) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        this.fail('CORE_ENGINE_START_TIMEOUT');
        if (this.child && !this.child.killed) this.child.kill('SIGTERM');
        rejectStart(new Error('CORE_ENGINE_START_TIMEOUT'));
      }, timeoutMs);
      try {
        const electronChild = Boolean(process.versions.electron);
        const child = spawn(process.execPath, [runtimeEntry()], {
          env: {
            ...process.env,
            ...(electronChild ? { ELECTRON_RUN_AS_NODE: '1' } : {}),
            DEVATLAS_CORE_ENGINE_CHILD: '1',
            DEVATLAS_CORE_ENGINE_PARENT_PID: String(process.pid),
          },
          stdio: ['pipe', 'pipe', 'pipe'],
          windowsHide: true,
        });
        this.child = child;
        child.stdout.setEncoding('utf8');
        child.stdout.on('data', (chunk: string) => this.consume(chunk));
        child.stderr.on('data', () => undefined);
        child.once('error', (error) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            this.fail('CORE_ENGINE_SPAWN_FAILED');
            rejectStart(error);
          }
        });
        child.once('exit', (code, signal) => {
          this.child = undefined;
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            this.fail(`CORE_ENGINE_EXITED_${code ?? signal ?? 'UNKNOWN'}`);
            rejectStart(new Error(this.status.lastError));
          } else if (this.status.state !== 'STOPPED' && this.status.state !== 'FAILED') {
            this.fail(`CORE_ENGINE_EXITED_${code ?? signal ?? 'UNKNOWN'}`);
          }
        });
        this.onReady = (status) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this.status = status;
          resolveStart();
        };
      } catch (error) {
        settled = true;
        clearTimeout(timer);
        this.fail('CORE_ENGINE_SPAWN_FAILED');
        rejectStart(error as Error);
      }
    }).finally(() => {
      this.startPromise = undefined;
    });
    return this.startPromise;
  }

  private onReady: (status: CoreEngineStatus) => void = () => undefined;

  async request(
    command: 'health',
    payload: Record<string, never> = {},
    options: { timeoutMs?: number; signal?: AbortSignal } = {},
  ): Promise<NonNullable<CoreEngineResponse['payload']>> {
    await this.start(options.timeoutMs ?? 2_000);
    const child = this.child;
    if (!child || this.status.state !== 'READY') throw new Error('CORE_ENGINE_UNAVAILABLE');
    if (this.pending.size >= MAX_CORE_ENGINE_IN_FLIGHT_REQUESTS)
      throw new Error('CORE_ENGINE_CONCURRENCY_LIMIT');
    const requestId = randomUUID();
    const timeoutMs = options.timeoutMs ?? 2_000;
    return new Promise((resolveRequest, rejectRequest) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        this.send({
          type: 'cancel',
          protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
          requestId,
        });
        rejectRequest(new Error('CORE_ENGINE_REQUEST_TIMEOUT'));
      }, timeoutMs);
      const pending: PendingRequest = {
        resolve: resolveRequest,
        reject: rejectRequest,
        timer,
        signal: options.signal,
        onAbort: undefined,
      };
      if (options.signal) {
        pending.onAbort = () => {
          clearTimeout(timer);
          this.pending.delete(requestId);
          this.send({
            type: 'cancel',
            protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
            requestId,
          });
          rejectRequest(new Error('CORE_ENGINE_REQUEST_CANCELLED'));
        };
        if (options.signal.aborted) {
          pending.onAbort();
          return;
        }
        options.signal.addEventListener('abort', pending.onAbort, { once: true });
      }
      this.pending.set(requestId, pending);
      this.send({
        type: 'request',
        protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
        requestId,
        command,
        payload,
      });
    });
  }

  async stop(timeoutMs = 1_000): Promise<void> {
    const child = this.child;
    if (!child) {
      this.status = { state: 'STOPPED', protocolVersion: CORE_ENGINE_PROTOCOL_VERSION };
      return;
    }
    this.send({ type: 'shutdown', protocolVersion: CORE_ENGINE_PROTOCOL_VERSION });
    await new Promise<void>((resolveStop) => {
      const timer = setTimeout(() => {
        if (!child.killed) child.kill('SIGTERM');
        resolveStop();
      }, timeoutMs);
      child.once('exit', () => {
        clearTimeout(timer);
        resolveStop();
      });
    });
    this.rejectPending(new Error('CORE_ENGINE_STOPPED'));
    this.status = { state: 'STOPPED', protocolVersion: CORE_ENGINE_PROTOCOL_VERSION };
    this.child = undefined;
  }

  private send(message: Parameters<typeof serializeCoreEngineMessage>[0]): void {
    const serialized = serializeCoreEngineMessage(message);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_CORE_ENGINE_MESSAGE_BYTES) {
      this.fail('CORE_ENGINE_MESSAGE_TOO_LARGE');
      return;
    }
    if (this.child?.stdin.writable) this.child.stdin.write(serialized);
  }

  private consume(chunk: string): void {
    this.buffer += chunk;
    if (Buffer.byteLength(this.buffer, 'utf8') > MAX_CORE_ENGINE_MESSAGE_BYTES) {
      this.fail('CORE_ENGINE_MESSAGE_TOO_LARGE');
      if (this.child && !this.child.killed) this.child.kill('SIGTERM');
      return;
    }
    let newline = this.buffer.indexOf('\n');
    while (newline >= 0) {
      const line = this.buffer.slice(0, newline);
      this.buffer = this.buffer.slice(newline + 1);
      this.handleMessage(parseCoreEngineMessage(line));
      newline = this.buffer.indexOf('\n');
    }
  }

  private handleMessage(message: ReturnType<typeof parseCoreEngineMessage>): void {
    if (!message) {
      this.fail('CORE_ENGINE_INVALID_MESSAGE');
      return;
    }
    if (message.type === 'ready') {
      if (
        message.protocolVersion !== CORE_ENGINE_PROTOCOL_VERSION ||
        message.capabilities.length !== 1 ||
        message.capabilities[0] !== 'health'
      ) {
        this.fail('CORE_ENGINE_INVALID_HANDSHAKE');
        return;
      }
      this.onReady({
        state: 'READY',
        protocolVersion: message.protocolVersion,
        engineVersion: message.engineVersion,
        pid: message.pid,
      });
      return;
    }
    if (message.type !== 'response' || message.protocolVersion !== CORE_ENGINE_PROTOCOL_VERSION)
      return;
    const pending = this.pending.get(message.requestId);
    if (!pending) return;
    this.pending.delete(message.requestId);
    clearTimeout(pending.timer);
    if (pending.signal && pending.onAbort)
      pending.signal.removeEventListener('abort', pending.onAbort);
    if (message.ok && message.payload) pending.resolve(message.payload);
    else if (message.ok) pending.reject(new Error('CORE_ENGINE_INVALID_RESPONSE'));
    else pending.reject(new Error(message.error?.code ?? 'CORE_ENGINE_REQUEST_FAILED'));
  }

  private rejectPending(error: Error): void {
    for (const [requestId, pending] of this.pending) {
      clearTimeout(pending.timer);
      if (pending.signal && pending.onAbort)
        pending.signal.removeEventListener('abort', pending.onAbort);
      pending.reject(error);
      this.pending.delete(requestId);
    }
  }

  private fail(error: string): void {
    this.status = {
      state: 'FAILED',
      protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
      lastError: error,
    };
    this.rejectPending(new Error(error));
    if (this.child && !this.child.killed) this.child.kill('SIGTERM');
  }
}
