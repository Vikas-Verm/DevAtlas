export const CORE_ENGINE_PROTOCOL_VERSION = '1.0';
export const CORE_ENGINE_VERSION = '0.4.0';
export const MAX_CORE_ENGINE_MESSAGE_BYTES = 64 * 1024;
export const MAX_CORE_ENGINE_IN_FLIGHT_REQUESTS = 32;

export type CoreEngineCommand = 'health';

export interface CoreEngineRequest {
  type: 'request';
  protocolVersion: string;
  requestId: string;
  command: CoreEngineCommand;
  payload: Record<string, never>;
}

export interface CoreEngineCancel {
  type: 'cancel';
  protocolVersion: string;
  requestId: string;
}

export interface CoreEngineShutdown {
  type: 'shutdown';
  protocolVersion: string;
}

export interface CoreEngineReady {
  type: 'ready';
  protocolVersion: string;
  engineVersion: string;
  pid: number;
  capabilities: readonly ['health'];
}

export interface CoreEngineResponse {
  type: 'response';
  protocolVersion: string;
  requestId: string;
  ok: boolean;
  payload?: { status: 'READY'; engineVersion: string; pid: number };
  error?: { code: string; message: string };
}

export type CoreEngineMessage =
  CoreEngineRequest | CoreEngineCancel | CoreEngineShutdown | CoreEngineReady | CoreEngineResponse;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}

export function parseCoreEngineMessage(line: string): CoreEngineMessage | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (!isRecord(parsed) || typeof parsed.type !== 'string') return undefined;
  if (parsed.type === 'request') {
    if (
      !hasOnlyKeys(parsed, ['type', 'protocolVersion', 'requestId', 'command', 'payload']) ||
      typeof parsed.protocolVersion !== 'string' ||
      typeof parsed.requestId !== 'string' ||
      parsed.command !== 'health' ||
      !isRecord(parsed.payload) ||
      Object.keys(parsed.payload).length !== 0
    )
      return undefined;
    return parsed as unknown as CoreEngineRequest;
  }
  if (parsed.type === 'cancel') {
    if (
      !hasOnlyKeys(parsed, ['type', 'protocolVersion', 'requestId']) ||
      typeof parsed.protocolVersion !== 'string' ||
      typeof parsed.requestId !== 'string'
    )
      return undefined;
    return parsed as unknown as CoreEngineCancel;
  }
  if (parsed.type === 'shutdown') {
    if (
      !hasOnlyKeys(parsed, ['type', 'protocolVersion']) ||
      typeof parsed.protocolVersion !== 'string'
    )
      return undefined;
    return parsed as unknown as CoreEngineShutdown;
  }
  if (parsed.type === 'ready') {
    if (
      !hasOnlyKeys(parsed, ['type', 'protocolVersion', 'engineVersion', 'pid', 'capabilities']) ||
      typeof parsed.protocolVersion !== 'string' ||
      typeof parsed.engineVersion !== 'string' ||
      typeof parsed.pid !== 'number' ||
      !Array.isArray(parsed.capabilities) ||
      parsed.capabilities.length !== 1 ||
      parsed.capabilities[0] !== 'health'
    )
      return undefined;
    return parsed as unknown as CoreEngineReady;
  }
  if (parsed.type === 'response') {
    if (
      !hasOnlyKeys(parsed, ['type', 'protocolVersion', 'requestId', 'ok', 'payload', 'error']) ||
      typeof parsed.protocolVersion !== 'string' ||
      typeof parsed.requestId !== 'string' ||
      typeof parsed.ok !== 'boolean'
    )
      return undefined;
    return parsed as unknown as CoreEngineResponse;
  }
  return undefined;
}

export function serializeCoreEngineMessage(message: CoreEngineMessage): string {
  return `${JSON.stringify(message)}\n`;
}
