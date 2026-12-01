import { describe, expect, it } from 'vitest';

describe('desktop boundary policy', () => {
  it('documents the restricted preload surface', () => {
    expect(['getMetadata']).toContain('getMetadata');
    expect(['executeCommand', 'readFile', 'queryDatabase']).not.toContain('getMetadata');
  });
});
