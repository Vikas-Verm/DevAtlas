import { describe, expect, it } from 'vitest';
import { buildCoverageReport } from '../src/coverage.js';
import type { ParserResult } from '../src/parser-adapters.js';
import type { ProjectStructureSnapshot } from '../src/project-structure.js';
import type { SourceSymbolAnalysis } from '../src/source-analysis.js';

function snapshot(
  status: ProjectStructureSnapshot['status'] = 'COMPLETED',
): ProjectStructureSnapshot {
  return {
    schemaVersion: '1.0',
    projectId: 'project',
    snapshotId: 'snapshot',
    observationId: 'observation',
    observedAt: new Date(0).toISOString(),
    root: 'PROJECT_ROOT',
    status,
    entries: [
      { entryId: 'project:src/main.ts', relativePath: 'src/main.ts', kind: 'FILE' },
      { entryId: 'project:src/unsupported.ts', relativePath: 'src/unsupported.ts', kind: 'FILE' },
      { entryId: 'project:README.md', relativePath: 'README.md', kind: 'FILE' },
    ],
    limits: { maxDepth: 8, maxEntries: 2000 },
    errors: [],
  };
}

function parser(relativePath: string, overrides: Partial<ParserResult> = {}): ParserResult {
  return {
    schemaVersion: '1.0',
    projectId: 'project',
    relativePath,
    snapshotId: 'snapshot',
    language: 'TypeScript',
    status: 'COMPLETED',
    symbols: [],
    dependencies: [],
    application: [],
    boundaries: [],
    configuration: [],
    businessRules: [],
    unsupportedPatterns: [],
    diagnostics: [],
    limitations: [],
    limits: {
      maxSourceBytes: 131072,
      maxAggregateSourceBytes: 524288,
      maxFiles: 32,
      maxAstNodes: 10000,
      maxDiagnostics: 32,
      deadlineMs: 2000,
      maxConcurrent: 1,
    },
    ...overrides,
  };
}

function source(overrides: Partial<SourceSymbolAnalysis> = {}): SourceSymbolAnalysis {
  return {
    schemaVersion: '1.0',
    authorizationId: 'authorization',
    workspaceId: 'workspace',
    projectId: 'project',
    snapshotId: 'snapshot',
    status: 'COMPLETED',
    files: [
      {
        entryId: 'project:src/main.ts',
        relativePath: 'src/main.ts',
        sha256: 'a',
        bytes: 10,
        parser: parser('src/main.ts'),
      },
      {
        entryId: 'project:src/unsupported.ts',
        relativePath: 'src/unsupported.ts',
        sha256: 'b',
        bytes: 10,
        parser: parser('src/unsupported.ts', { unsupportedPatterns: ['DYNAMIC_ENVIRONMENT_KEY'] }),
      },
    ],
    analyzedEntryCount: 2,
    rejectedEntries: [],
    diagnostics: [],
    limitations: [],
    ...overrides,
  };
}

describe('bounded coverage reports', () => {
  it('reports complete scoped coverage and sanitized unsupported diagnostics', () => {
    const report = buildCoverageReport({
      analysisKind: 'CONFIGURATION_RULES',
      snapshot: snapshot(),
      source: source(),
      policy: 'synthetic-policy',
    });
    expect(report.state).toBe('COMPLETE_WITHIN_SCOPE');
    expect(report.counts).toMatchObject({
      observedStructureEntries: 3,
      eligibleSourceFiles: 2,
      acquiredInputs: 2,
      parsedInputs: 2,
      excludedByPolicy: 1,
      unsupportedInputs: 1,
      unsupportedPatternCount: 1,
    });
    expect(report.ratio).toMatchObject({ numerator: 2, denominator: 2, unit: 'SOURCE_FILES' });
    expect(report.limitations).toContain(
      'Observed structure entries include the PROJECT_ROOT directory entry; eligible-file ratios exclude directories.',
    );
    expect(report.diagnostics[0]).toMatchObject({
      category: 'UNSUPPORTED_PATTERN',
      code: 'DYNAMIC_ENVIRONMENT_KEY',
      relativeSourcePath: 'src/unsupported.ts',
    });
    expect(JSON.stringify(report)).not.toContain('SECRET_SENTINEL');
  });

  it('does not calculate a percentage for partial structure coverage', () => {
    const report = buildCoverageReport({
      analysisKind: 'SYMBOLS',
      snapshot: snapshot('PARTIAL'),
      source: source({ status: 'PARTIAL', diagnostics: ['SOURCE_AGGREGATE_SIZE'] }),
      policy: 'bounded',
    });
    expect(report.state).toBe('PARTIAL');
    expect(report.ratio).toBeUndefined();
    expect(report.counts.unobservedInputs).toBeNull();
    expect(report.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ category: 'BUDGET_EXHAUSTION', code: 'SOURCE_AGGREGATE_SIZE' }),
      ]),
    );
  });

  it('maps cancellation and revocation to bounded non-success states', () => {
    const report = buildCoverageReport({
      analysisKind: 'DEPENDENCIES',
      snapshot: snapshot(),
      source: source({ status: 'CANCELLED', diagnostics: ['ACCESS_REVOKED'] }),
      policy: 'bounded',
    });
    expect(report.state).toBe('PERMISSION_DENIED');
    expect(report.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ category: 'REVOCATION' })]),
    );
  });
});
