import { afterEach, describe, expect, it } from 'vitest';
import {
  CORE_ENGINE_PROTOCOL_VERSION,
  ManagedCoreEngineClient,
  parseCoreEngineMessage,
} from '../src/index.js';

let clients: ManagedCoreEngineClient[] = [];

afterEach(async () => {
  await Promise.all(clients.map((client) => client.stop()));
  clients = [];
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
});
