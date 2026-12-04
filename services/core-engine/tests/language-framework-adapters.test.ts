import { describe, expect, it } from 'vitest';
import { buildAdapterEvidence } from '../src/index.js';

describe('language and framework adapters', () => {
  it('classifies extensions deterministically with evidence paths', () => {
    const first = buildAdapterEvidence(
      'project-1',
      {
        '.ts': ['src/z.ts', 'src/a.ts'],
        '.rs': ['native/lib.rs'],
        '.unknown': ['data/example.unknown'],
      },
      [],
    );
    const second = buildAdapterEvidence(
      'project-1',
      {
        '.unknown': ['data/example.unknown'],
        '.rs': ['native/lib.rs'],
        '.ts': ['src/a.ts', 'src/z.ts'],
      },
      [],
    );
    expect(first).toEqual(second);
    expect(first).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'LANGUAGE',
          value: 'TypeScript',
          status: 'SUPPORTED',
          evidencePath: 'src/a.ts',
        }),
        expect.objectContaining({ kind: 'LANGUAGE', value: '.rs', status: 'UNSUPPORTED' }),
        expect.objectContaining({ kind: 'LANGUAGE', value: '.unknown', status: 'UNKNOWN' }),
      ]),
    );
  });

  it('reports declared frameworks without claiming runtime usage', () => {
    const evidence = buildAdapterEvidence('project-1', {}, [
      { path: 'package.json', declaredFrameworks: ['Vue', 'Express'] },
      { path: 'requirements.txt', declaredFrameworks: [] },
    ]);
    expect(evidence).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'FRAMEWORK',
          value: 'Express',
          status: 'SUPPORTED',
          evidencePath: 'package.json',
        }),
        expect.objectContaining({
          kind: 'FRAMEWORK',
          value: 'Unknown',
          status: 'UNKNOWN',
          evidencePath: 'requirements.txt',
        }),
      ]),
    );
    expect(evidence.every((entry) => !entry.reason.includes('runtime was evaluated'))).toBe(true);
  });
});
