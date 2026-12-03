import { createInterface } from 'node:readline';
import {
  CORE_ENGINE_PROTOCOL_VERSION,
  CORE_ENGINE_VERSION,
  parseCoreEngineMessage,
  serializeCoreEngineMessage,
  type CoreEngineResponse,
} from './managed-protocol.js';

const output = process.stdout;
const cancelledRequests = new Set<string>();
const parentPid = Number(process.env.DEVATLAS_CORE_ENGINE_PARENT_PID);
const parentMonitor =
  Number.isInteger(parentPid) && parentPid > 0
    ? setInterval(() => {
        try {
          process.kill(parentPid, 0);
        } catch {
          process.exit(0);
        }
      }, 1_000)
    : undefined;
parentMonitor?.unref();

function send(message: Parameters<typeof serializeCoreEngineMessage>[0]): void {
  output.write(serializeCoreEngineMessage(message));
}

function respond(
  requestId: string,
  response: Omit<CoreEngineResponse, 'type' | 'protocolVersion' | 'requestId'>,
): void {
  send({
    type: 'response',
    protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
    requestId,
    ...response,
  });
}

const readyDelayMs = Number(process.env.DEVATLAS_CORE_ENGINE_READY_DELAY_MS ?? 0);
setTimeout(
  () => {
    send({
      type: 'ready',
      protocolVersion: CORE_ENGINE_PROTOCOL_VERSION,
      engineVersion: CORE_ENGINE_VERSION,
      pid: process.pid,
      capabilities: ['health'],
    });
  },
  Number.isFinite(readyDelayMs) && readyDelayMs > 0 ? readyDelayMs : 0,
);

const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on('line', (line) => {
  const message = parseCoreEngineMessage(line);
  if (!message) {
    respond('unknown', {
      ok: false,
      error: { code: 'INVALID_MESSAGE', message: 'The core-engine message was invalid.' },
    });
    return;
  }
  if (message.protocolVersion !== CORE_ENGINE_PROTOCOL_VERSION) {
    if (message.type === 'request' || message.type === 'cancel') {
      respond(message.requestId, {
        ok: false,
        error: {
          code: 'UNSUPPORTED_PROTOCOL',
          message: 'Unsupported core-engine protocol version.',
        },
      });
    }
    return;
  }
  if (message.type === 'shutdown') {
    input.close();
    parentMonitor?.unref();
    process.exit(0);
    return;
  }
  if (message.type === 'cancel') {
    cancelledRequests.add(message.requestId);
    return;
  }
  if (message.type !== 'request') return;
  if (cancelledRequests.delete(message.requestId)) {
    respond(message.requestId, {
      ok: false,
      error: { code: 'REQUEST_CANCELLED', message: 'The core-engine request was cancelled.' },
    });
    return;
  }
  if (message.command === 'health') {
    const healthDelayMs = Number(process.env.DEVATLAS_CORE_ENGINE_HEALTH_DELAY_MS ?? 0);
    setTimeout(
      () => {
        if (cancelledRequests.delete(message.requestId)) {
          respond(message.requestId, {
            ok: false,
            error: { code: 'REQUEST_CANCELLED', message: 'The core-engine request was cancelled.' },
          });
          return;
        }
        respond(message.requestId, {
          ok: true,
          payload: { status: 'READY', engineVersion: CORE_ENGINE_VERSION, pid: process.pid },
        });
      },
      Number.isFinite(healthDelayMs) && healthDelayMs > 0 ? healthDelayMs : 0,
    );
  }
});

process.once('SIGTERM', () => {
  input.close();
  parentMonitor?.unref();
  process.exit(0);
});
