import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

describe('Electron preload bridge artifact', () => {
  it('builds a CommonJS-compatible sandbox preload and points BrowserWindow to it', () => {
    const source = readFileSync(new URL('../src/preload/preload.cts', import.meta.url), 'utf8');
    const main = readFileSync(new URL('../src/main/main.ts', import.meta.url), 'utf8');
    expect(source).toContain('contextBridge.exposeInMainWorld');
    expect(source).toContain("'workspace.selectFolder'");
    expect(source).toContain("'core.status'");
    expect(source).toContain('getCoreStatus');
    expect(source).toContain("'workspace.discoverStructure'");
    expect(source).toContain('discoverStructure');
    expect(main).toContain("'../preload/preload.cjs'");
    const compiled = new URL('../dist/preload/preload.cjs', import.meta.url);
    if (existsSync(compiled)) {
      expect(readFileSync(compiled, 'utf8')).toContain('require("electron")');
    }
  });

  it('keeps the runtime smoke path limited to bridge availability', () => {
    const main = readFileSync(new URL('../src/main/main.ts', import.meta.url), 'utf8');
    expect(main).toContain('DEVATLAS_ELECTRON_SMOKE');
    expect(main).toContain('getMetadata');
    expect(main).toContain('selectFolder');
    expect(main).toContain('listWorkspace');
    expect(main).toContain('disconnectProject');
  });
});
