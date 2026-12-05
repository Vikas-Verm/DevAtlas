import { parentPort } from 'node:worker_threads';
import { ParserCapabilityRegistry } from './parser-adapters.js';

const registry = new ParserCapabilityRegistry();
parentPort?.on('message', ({ input, limits }) => {
  try {
    parentPort?.postMessage({ ok: true, result: registry.parse(input, limits) });
  } catch (error) {
    parentPort?.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : 'PARSER_WORKER_FAILED',
    });
  }
});
