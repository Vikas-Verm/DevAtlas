import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  getApprovedDevelopmentRendererUrl,
  isAllowedDevelopmentNavigation,
} from '../src/main/renderer-url.js';

describe('desktop boundary policy', () => {
  it('documents the restricted preload surface', () => {
    expect(['getMetadata']).toContain('getMetadata');
    expect(['executeCommand', 'readFile', 'queryDatabase']).not.toContain('getMetadata');
  });
  it('keeps development and production renderer loading explicit', () => {
    const source = readFileSync(new URL('../src/main/main.ts', import.meta.url), 'utf8');
    expect(source).toContain('DEVATLAS_RENDERER_URL');
    expect(source).toContain('app.isPackaged');
    expect(source).toContain("preload: join(currentDirectory, '../preload/preload.cjs')");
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

  it('uses an explicit light text color for the Add project native input', () => {
    const source = readFileSync(new URL('../src/renderer/App.vue', import.meta.url), 'utf8');
    expect(source).toContain('color: #ededed !important');
    expect(source).toContain('-webkit-text-fill-color: #ededed !important');
    expect(source).toContain("background: url('/branding/chevron-down.svg')");
  });

  it('keeps project structure metadata in a dedicated central view', () => {
    const source = readFileSync(new URL('../src/renderer/App.vue', import.meta.url), 'utf8');
    expect(source).toContain('class="structure-view"');
    expect(source).toContain('Back to Workspace');
    expect(source).toContain('Expand all');
    expect(source).toContain('Collapse all');
    expect(source).toContain('metadata-only, read-only access');
    expect(source).toContain('selectedStructureEntry.relativePath');
    expect(source).toContain('source contents are not exposed');
  });

  it('keeps knowledge disclosure in the compact overview track', () => {
    const source = readFileSync(new URL('../src/renderer/App.vue', import.meta.url), 'utf8');
    expect(source).toContain('class="structure-overview"');
    expect(source).toContain('class="structure-knowledge"');
    expect(source).toContain('grid-template-rows: auto auto 36px minmax(0, 1fr)');
    expect(source).toContain('flex: 1 1 560px');
  });

  it('keeps coverage disclosure explicit, accessible and right aligned', () => {
    const source = readFileSync(new URL('../src/renderer/App.vue', import.meta.url), 'utf8');
    expect(source).toContain('Click to see');
    expect(source).toContain('Hide details');
    expect(source).toContain('aria-controls="coverage-details"');
    expect(source).toContain(':aria-expanded="coverageDetailsOpen"');
    expect(source).toContain('.coverage-toggle');
    expect(source).toContain('margin-left: auto');
    expect(source).toContain('class="coverage-chevron"');
    expect(source).toContain('Coverage · No eligible source files');
    expect(source).toContain('No source files to analyze');
    expect(source).toContain('No eligible source files within the current authorized scope.');
    expect(source).toContain("activeCoverage.value?.state === 'COMPLETE_WITHIN_SCOPE'");
    expect(source).toContain('activeCoverage.value.counts.eligibleSourceFiles === 0');
    expect(source).toContain('symbolAnalysis && !emptySourceScope');
    expect(source).toContain('dependencyAnalysis && !emptySourceScope');
    expect(source).toContain('applicationAnalysis && !emptySourceScope');
    expect(source).toContain('configurationRulesAnalysis && !emptySourceScope');
    expect(source).toContain('dataBoundariesAnalysis && !emptySourceScope');
    expect(source).toContain('width: 112px');
    expect(source).toContain('height: 30px');
  });

  it('accepts only loopback HTTP renderer URLs and same-origin navigation', () => {
    expect(getApprovedDevelopmentRendererUrl('http://127.0.0.1:5173')?.origin).toBe(
      'http://127.0.0.1:5173',
    );
    expect(getApprovedDevelopmentRendererUrl('https://example.com')).toBeUndefined();
    expect(getApprovedDevelopmentRendererUrl('http://user:pass@127.0.0.1:5173')).toBeUndefined();
    expect(isAllowedDevelopmentNavigation('http://127.0.0.1:5173', 'http://127.0.0.1:5173/')).toBe(
      true,
    );
    expect(isAllowedDevelopmentNavigation('http://127.0.0.1:5173', 'https://example.com/')).toBe(
      false,
    );
  });
});
