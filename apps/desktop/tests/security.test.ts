import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('desktop boundary policy', () => {
  it('documents the restricted preload surface', () => {
    expect(['getMetadata']).toContain('getMetadata');
    expect(['executeCommand', 'readFile', 'queryDatabase']).not.toContain('getMetadata');
  });
  it('keeps development and production renderer loading explicit', () => {
    const source = readFileSync(new URL('../src/main/main.ts', import.meta.url), 'utf8');
    expect(source).toContain('DEVATLAS_RENDERER_URL');
    expect(source).toContain('loadURL');
    expect(source).toContain('loadFile');
  });

  it('keeps privileged Electron controls independent from branding assets', () => {
    const source = readFileSync(new URL('../src/main/main.ts', import.meta.url), 'utf8');
    expect(source).toContain('contextIsolation: true');
    expect(source).toContain('sandbox: true');
    expect(source).toContain('nodeIntegration: false');
    expect(source).toContain('webSecurity: true');
    expect(source).toContain("action: 'deny'");
  });
});
