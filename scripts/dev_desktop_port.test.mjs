import { createServer } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { findAvailableLoopbackPort } from './dev_desktop_port.mjs';

const servers = [];
afterEach(async () => {
  await Promise.all(
    servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))),
  );
});

describe('desktop development port selection', () => {
  it('skips an occupied renderer port', async () => {
    const blocker = createServer();
    servers.push(blocker);
    await new Promise((resolve) => blocker.listen(0, '127.0.0.1', resolve));
    const occupied = blocker.address().port;
    await expect(findAvailableLoopbackPort(occupied, 3)).resolves.toBe(occupied + 1);
  });
});
