import type { ParserResult } from './parser-adapters.js';
import type { ProjectStructureSnapshot } from './project-structure.js';
import type { SourceSymbolAnalysis } from './source-analysis.js';

export const COVERAGE_SCHEMA_VERSION = '1.0' as const;

export type CoverageAnalysisKind =
  | 'SYMBOLS'
  | 'DEPENDENCIES'
  | 'APPLICATION'
  | 'DATA_BOUNDARIES'
  | 'CONFIGURATION_RULES'
  | 'INCREMENTAL_KNOWLEDGE';

export type CoverageState =
  | 'COMPLETE_WITHIN_SCOPE'
  | 'PARTIAL'
  | 'UNKNOWN'
  | 'NOT_ANALYZED'
  | 'STALE'
  | 'CANCELLED'
  | 'FAILED'
  | 'PERMISSION_DENIED'
  | 'UNAVAILABLE';

export type CoverageDiagnosticCategory =
  | 'UNSUPPORTED_PATTERN'
  | 'UNSUPPORTED_SYNTAX'
  | 'PARSE_FAILURE'
  | 'UNRESOLVED_RELATIONSHIP'
  | 'EXCLUSION_POLICY'
  | 'ACQUISITION_FAILURE'
  | 'BUDGET_EXHAUSTION'
  | 'CANCELLATION'
  | 'REVOCATION'
  | 'STALE_SNAPSHOT';

export interface CoverageDiagnostic {
  id: string;
  category: CoverageDiagnosticCategory;
  code: string;
  message: string;
  relativeSourcePath?: string;
  sourceLocation?: {
    startLine: number;
    startColumn: number;
    endLine: number;
    endColumn: number;
  };
  nextAction: string;
}

export interface CoverageCounts {
  observedStructureEntries: number;
  eligibleSourceFiles: number;
  acquiredInputs: number;
  parsedInputs: number;
  reusedCompatibleFacts: number;
  excludedByPolicy: number;
  unsupportedInputs: number;
  unavailableInputs: number;
  failedInputs: number;
  unobservedInputs: number | null;
  unsupportedPatternCount: number;
}

export interface CoverageRatio {
  numerator: number;
  denominator: number;
  unit: 'SOURCE_FILES';
  scope: string;
  percent: number;
}

export interface CoverageReport {
  schemaVersion: typeof COVERAGE_SCHEMA_VERSION;
  workspaceId: string;
  projectId: string;
  analysisKind: CoverageAnalysisKind;
  snapshotId: string;
  sourceRevisionScope: string[];
  policy: string;
  state: CoverageState;
  counts: CoverageCounts;
  ratio?: CoverageRatio;
  diagnostics: CoverageDiagnostic[];
  limitations: string[];
}

const SOURCE_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx']);

function sourceExtension(path: string): string {
  const dot = path.lastIndexOf('.');
  return dot < 0 ? '' : path.slice(dot).toLowerCase();
}

function stateFor(snapshot: ProjectStructureSnapshot, source: SourceSymbolAnalysis): CoverageState {
  if (source.diagnostics.some((diagnostic) => diagnostic.includes('ACCESS_REVOKED'))) {
    return 'PERMISSION_DENIED';
  }
  if (source.status === 'BLOCKED') return 'UNAVAILABLE';
  if (source.status === 'CANCELLED') return 'CANCELLED';
  if (source.status === 'FAILED') return 'FAILED';
  if (source.status === 'PARTIAL' || snapshot.status !== 'COMPLETED') return 'PARTIAL';
  return 'COMPLETE_WITHIN_SCOPE';
}

function safeDiagnosticCode(value: string): string {
  const code = value.split(':', 1)[0] ?? value;
  return /^[A-Z0-9_]+$/.test(code) ? code : 'PARSER_DIAGNOSTIC';
}

function safeDiagnosticMessage(category: CoverageDiagnosticCategory, code: string): string {
  switch (category) {
    case 'UNSUPPORTED_PATTERN':
      return 'A supported adapter identified a construct outside the implemented static pattern set.';
    case 'BUDGET_EXHAUSTION':
      return 'A configured source or parser budget stopped complete analysis.';
    case 'CANCELLATION':
      return 'Analysis was cancelled before all authorized inputs were published.';
    case 'REVOCATION':
      return 'Authorization was revoked; no result from the revoked operation is published.';
    case 'STALE_SNAPSHOT':
      return 'The result was not published because its structure snapshot is stale.';
    case 'ACQUISITION_FAILURE':
      return 'An authorized input could not be safely acquired.';
    case 'PARSE_FAILURE':
      return 'The parser reported an input problem; source text and literal values are withheld.';
    default:
      return `The supported analyzer recorded ${code.toLowerCase().replaceAll('_', ' ')}.`;
  }
}

function categoryForDiagnostic(value: string): CoverageDiagnosticCategory {
  const code = safeDiagnosticCode(value);
  if (code === 'CANCELLED') return 'CANCELLATION';
  if (code === 'ACCESS_REVOKED') return 'REVOCATION';
  if (code === 'STALE_STRUCTURE_SNAPSHOT') return 'STALE_SNAPSHOT';
  if (
    code === 'SOURCE_SIZE_LIMIT' ||
    code === 'SOURCE_AGGREGATE_SIZE' ||
    code === 'SOURCE_ANALYSIS_DEADLINE' ||
    code === 'PARSER_LIMIT' ||
    code === 'PARSER_WORKER_TIMEOUT'
  )
    return 'BUDGET_EXHAUSTION';
  if (code === 'HARD_LINK_REJECTED' || code === 'SYMLINK_REJECTED') return 'EXCLUSION_POLICY';
  if (code.includes('ACQUISITION') || code.includes('SOURCE_IDENTITY'))
    return 'ACQUISITION_FAILURE';
  return 'PARSE_FAILURE';
}

function unsupportedDiagnostic(
  relativeSourcePath: string,
  index: number,
  pattern: string,
): CoverageDiagnostic {
  const code = /^[A-Z0-9_]+$/.test(pattern) ? pattern : 'UNSUPPORTED_PATTERN';
  return {
    id: `unsupported:${relativeSourcePath}:${index}:${code}`,
    category: 'UNSUPPORTED_PATTERN',
    code,
    message: safeDiagnosticMessage('UNSUPPORTED_PATTERN', code),
    relativeSourcePath,
    nextAction: 'Review the bounded static limitation; runtime behavior remains unknown.',
  };
}

function parserDiagnostics(parser: ParserResult): CoverageDiagnostic[] {
  return parser.diagnostics.map((diagnostic, index) => {
    const code = safeDiagnosticCode(diagnostic);
    const category = categoryForDiagnostic(diagnostic);
    return {
      id: `parser:${parser.relativePath}:${index}:${code}`,
      category,
      code,
      message: safeDiagnosticMessage(category, code),
      relativeSourcePath: parser.relativePath,
      nextAction:
        category === 'BUDGET_EXHAUSTION'
          ? 'Reduce the selected scope or authorize a bounded reanalysis.'
          : 'Review the bounded limitation and reanalyze after the source or authorization changes.',
    };
  });
}

export function buildCoverageReport(input: {
  analysisKind: CoverageAnalysisKind;
  snapshot: ProjectStructureSnapshot;
  source: SourceSymbolAnalysis;
  policy: string;
  reusedCompatibleFacts?: number;
  extraDiagnostics?: CoverageDiagnostic[];
}): CoverageReport {
  const eligible = input.snapshot.entries.filter(
    (entry) => entry.kind === 'FILE' && SOURCE_EXTENSIONS.has(sourceExtension(entry.relativePath)),
  );
  const allFiles = input.snapshot.entries.filter((entry) => entry.kind === 'FILE');
  const parsedFiles = input.source.files.filter(
    (file) => file.parser.status === 'COMPLETED' || file.parser.status === 'PARTIAL',
  );
  const unsupportedFiles = input.source.files.filter(
    (file) => file.parser.unsupportedPatterns.length > 0,
  );
  const unsupported = input.source.files.flatMap((file) =>
    file.parser.unsupportedPatterns.map((pattern, index) =>
      unsupportedDiagnostic(file.relativePath, index, pattern),
    ),
  );
  const diagnostics = [
    ...unsupported,
    ...input.source.files.flatMap((file) => parserDiagnostics(file.parser)),
    ...input.source.diagnostics.map((diagnostic, index) => {
      const code = safeDiagnosticCode(diagnostic);
      const category = categoryForDiagnostic(diagnostic);
      return {
        id: `source:${index}:${code}`,
        category,
        code,
        message: safeDiagnosticMessage(category, code),
        nextAction:
          category === 'REVOCATION'
            ? 'Reconnect and explicitly authorize a new analysis.'
            : 'Review the bounded analysis state before retrying.',
      } satisfies CoverageDiagnostic;
    }),
    ...(input.extraDiagnostics ?? []),
  ];
  const state = stateFor(input.snapshot, input.source);
  const unavailableInputs = input.source.rejectedEntries.length;
  const failedInputs = input.source.files.filter((file) => file.parser.status === 'FAILED').length;
  const unobservedInputs =
    input.snapshot.status === 'COMPLETED'
      ? Math.max(0, eligible.length - input.source.files.length - unavailableInputs)
      : null;
  const counts: CoverageCounts = {
    observedStructureEntries: input.snapshot.entries.length,
    eligibleSourceFiles: eligible.length,
    acquiredInputs: input.source.files.length,
    parsedInputs: parsedFiles.length,
    reusedCompatibleFacts: input.reusedCompatibleFacts ?? 0,
    excludedByPolicy: Math.max(0, allFiles.length - eligible.length),
    unsupportedInputs: unsupportedFiles.length,
    unavailableInputs,
    failedInputs,
    unobservedInputs,
    unsupportedPatternCount: diagnostics.filter(
      (diagnostic) => diagnostic.category === 'UNSUPPORTED_PATTERN',
    ).length,
  };
  const report: CoverageReport = {
    schemaVersion: COVERAGE_SCHEMA_VERSION,
    workspaceId: input.source.workspaceId,
    projectId: input.source.projectId,
    analysisKind: input.analysisKind,
    snapshotId: input.source.snapshotId,
    sourceRevisionScope: [...new Set(input.source.files.map((file) => file.sha256))].sort(),
    policy: input.policy,
    state,
    counts,
    diagnostics: diagnostics.slice(0, 64),
    limitations: [
      'Coverage is bounded to the observed structure snapshot and authorized source-file policy.',
      'Observed structure entries include the PROJECT_ROOT directory entry; eligible-file ratios exclude directories.',
      'A partial or unknown denominator never produces a whole-project percentage.',
      'Static coverage does not establish runtime execution, reachability or delivery.',
    ],
  };
  if (state === 'COMPLETE_WITHIN_SCOPE' && counts.eligibleSourceFiles > 0) {
    report.ratio = {
      numerator: counts.parsedInputs,
      denominator: counts.eligibleSourceFiles,
      unit: 'SOURCE_FILES',
      scope: 'eligible source files in the complete authorized structure snapshot',
      percent: Math.round((counts.parsedInputs / counts.eligibleSourceFiles) * 10000) / 100,
    };
  }
  return report;
}

export function appendCoverageDiagnostics(
  report: CoverageReport,
  diagnostics: CoverageDiagnostic[],
): CoverageReport {
  return { ...report, diagnostics: [...report.diagnostics, ...diagnostics].slice(0, 64) };
}
