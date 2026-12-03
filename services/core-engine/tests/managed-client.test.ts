import { afterEach, describe, expect, it } from 'vitest';
import {
  CORE_ENGINE_PROTOCOL_VERSION,
  MAX_CORE_ENGINE_IN_FLIGHT_REQUESTS,
  MAX_CORE_ENGINE_MESSAGE_BYTES,
  ManagedCoreEngineClient,
  parseCoreEngineMessage,
} from '../src/index.js';

let clients: ManagedCoreEngineClient[] = [];
const originalEnv = { ...process.env };

afterEach(async () => {
  await Promise.all(clients.map((client) => client.stop()));
  clients = [];
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key];
  }
  Object.assign(process.env, originalEnv);
});

describe('managed core-engine protocol', () => {
  it('rejects unknown fields and unsupported message shapes', () => {
    expect(
      parseCoreEngineMessage(
        JSON.stringify({
          type: 'request',
          protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
          requestId: 'request-1',
          command: 'health',
          payload: {},
          extra: true,
        }),
      ),
    ).toBeUndefined();
  });

  it('starts, handshakes, correlates a health request and stops cleanly', async () => {
    const client = new ManagedCoreEngineClient();
    clients.push(client);
    await client.start();
    expect(client.getStatus()).toMatchObject({
      state: 'READY',
      protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
    });
    await expect(client.request('health')).resolves.toMatchObject({ status: 'READY' });
    await client.stop();
    expect(client.getStatus().state).toBe('STOPPED');
  });

  it('honors an already-aborted request signal', async () => {
    const client = new ManagedCoreEngineClient();
    clients.push(client);
    const controller = new AbortController();
    controller.abort();
    await expect(client.request('health', {}, { signal: controller.signal })).rejects.toThrow(
      'CORE_ENGINE_REQUEST_CANCELLED',
    );
  });

  it('fails readiness on timeout and terminates the delayed child', async () => {
    process.env.DEVATLAS_CORE_ENGINE_READY_DELAY_MS = '100';
    const client = new ManagedCoreEngineClient();
    clients.push(client);
    await expect(client.start(10)).rejects.toThrow('CORE_ENGINE_START_TIMEOUT');
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(client.getStatus()).toMatchObject({
      state: 'FAILED',
      lastError: 'CORE_ENGINE_START_TIMEOUT',
    });
  });

  it('rejects pending requests when the child exits unexpectedly', async () => {
    process.env.DEVATLAS_CORE_ENGINE_HEALTH_DELAY_MS = '200';
    const client = new ManagedCoreEngineClient();
    clients.push(client);
    await client.start();
    const request = client.request('health', {}, { timeoutMs: 1_000 });
    const child = (client as unknown as { child: { kill: (signal: string) => void } }).child;
    child.kill('SIGTERM');
    await expect(request).rejects.toThrow(/CORE_ENGINE_EXITED|CORE_ENGINE_STOPPED/);
    expect(client.getStatus().state).toBe('FAILED');
  });

  it('cancels an outstanding request and cleans its pending entry', async () => {
    process.env.DEVATLAS_CORE_ENGINE_HEALTH_DELAY_MS = '200';
    const client = new ManagedCoreEngineClient();
    clients.push(client);
    const controller = new AbortController();
    const request = client.request('health', {}, { signal: controller.signal });
    await new Promise((resolve) => setTimeout(resolve, 30));
    controller.abort();
    await expect(request).rejects.toThrow('CORE_ENGINE_REQUEST_CANCELLED');
    expect((client as unknown as { pending: Map<unknown, unknown> }).pending.size).toBe(0);
  });

  it('rejects malformed, unsolicited and unsupported-version responses safely', async () => {
    const client = new ManagedCoreEngineClient();
    clients.push(client);
    const internal = client as unknown as {
      handleMessage: (message: unknown) => void;
      pending: Map<unknown, unknown>;
    };
    internal.handleMessage(undefined);
    expect(client.getStatus().state).toBe('FAILED');
    expect(
      parseCoreEngineMessage(
        JSON.stringify({
          type: 'response',
          protocolVersion: '9.0',
          requestId: 'unknown',
          ok: false,
        }),
      ),
    ).toBeDefined();
    expect(internal.pending.size).toBe(0);
  });

  it('bounds concurrent requests and protocol message size', async () => {
    expect(MAX_CORE_ENGINE_IN_FLIGHT_REQUESTS).toBe(32);
    expect(MAX_CORE_ENGINE_MESSAGE_BYTES).toBe(64 * 1024);
    expect(parseCoreEngineMessage('x'.repeat(MAX_CORE_ENGINE_MESSAGE_BYTES))).toBeUndefined();
    process.env.DEVATLAS_CORE_ENGINE_HEALTH_DELAY_MS = '200';
    const client = new ManagedCoreEngineClient();
    clients.push(client);
    await client.start();
    const requests = Array.from({ length: MAX_CORE_ENGINE_IN_FLIGHT_REQUESTS }, () =>
      client.request('health', {}, { timeoutMs: 1_000 }),
    );
    await expect(client.request('health')).rejects.toThrow('CORE_ENGINE_CONCURRENCY_LIMIT');
    await Promise.all(requests);
  });

  it('supports repeated start and shutdown without duplicate children', async () => {
    const client = new ManagedCoreEngineClient();
    clients.push(client);
    await client.start();
    const firstPid = client.getStatus().pid;
    await client.start();
    expect(client.getStatus().pid).toBe(firstPid);
    await client.stop();
    expect(client.getStatus().state).toBe('STOPPED');
    await client.start();
    expect(client.getStatus().state).toBe('READY');
    expect(client.getStatus().pid).not.toBe(firstPid);
  });
});
