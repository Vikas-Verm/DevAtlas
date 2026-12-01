import { describe, expect, it } from 'vitest';
import { getContractSchema, listSupportedContracts, validateContract } from '../src/index.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('authoritative contract validation', () => {
  it('compiles and exposes all twenty schemas', () => {
    expect(listSupportedContracts()).toHaveLength(20);
    for (const name of listSupportedContracts()) expect(getContractSchema(name).$id).toBeTruthy();
  });

  it('accepts every valid example and rejects every invalid example', () => {
    for (const name of listSupportedContracts()) {
      const schema = JSON.parse(
        readFileSync(resolve('../../specs/contracts/v1', `${name}.schema.json`), 'utf8'),
      ) as { examples: unknown[]; ['x-invalidExamples']: unknown[] };
      for (const example of schema.examples)
        expect(validateContract(name, example).valid).toBe(true);
      for (const example of schema['x-invalidExamples'])
        expect(validateContract(name, example).valid).toBe(false);
    }
  });

  it('rejects an unknown privileged request field and unsupported version', () => {
    const value = {
      schemaVersion: '2.0',
      requestId: 'a'.repeat(36),
      correlationId: 'b'.repeat(36),
      operation: 'workspace.get',
      payload: {},
      executeAnyCommand: true,
    };
    expect(validateContract('request-envelope', value).valid).toBe(false);
  });
});
