import type {
  SourceAnalysisAuthorization,
  SourceSymbolAnalysis,
  SourceAnalysisService,
} from './source-analysis.js';
import type { ProjectStructureSnapshot } from './project-structure.js';
import type { DependencySyntaxEvidence } from './parser-adapters.js';
import type { CoverageReport } from './coverage.js';
import { appendCoverageDiagnostics } from './coverage.js';

export const DEPENDENCY_ANALYSIS_SCHEMA_VERSION = '1.0' as const;

export type DependencyResolutionStatus =
  'RESOLVED_INTERNAL' | 'EXTERNAL' | 'UNRESOLVED' | 'AMBIGUOUS';

export interface DependencyRelationship {
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  relationshipType: DependencySyntaxEvidence['kind'];
  dependencyTarget: string;
  resolvedTarget?: string;
  sourceLocation: DependencySyntaxEvidence['span'];
  resolutionStatus: DependencyResolutionStatus;
  detectionReason: string;
  importedNames?: string[];
  limitations: string[];
}

export interface DependencyAnalysisAuthorization {
  authorizationId: string;
  /** Renderer-safe projection used to construct the follow-up IPC request. */
  entryIds: string[];
  sourceAuthorization: SourceAnalysisAuthorization;
  snapshot: ProjectStructureSnapshot;
}

export interface DependencyAnalysisResult {
  schemaVersion: typeof DEPENDENCY_ANALYSIS_SCHEMA_VERSION;
  authorizationId: string;
  workspaceId: string;
  projectId: string;
  snapshotId: string;
  status: SourceSymbolAnalysis['status'];
  relationships: DependencyRelationship[];
  internalRelationshipCount: number;
  externalDependencyCount: number;
  unresolvedRelationshipCount: number;
  analyzedFileCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage: CoverageReport | undefined;
}

function isRelativeSpecifier(value: string): boolean {
  return value === '.' || value === '..' || value.startsWith('./') || value.startsWith('../');
}

function normalizeRelative(value: string): string | undefined {
  const parts: string[] = [];
  for (const part of value.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!parts.length) return undefined;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join('/');
}

function resolveInternal(
  sourcePath: string,
  specifier: string,
  paths: ReadonlySet<string>,
): string[] {
  const base = sourcePath.includes('/') ? sourcePath.slice(0, sourcePath.lastIndexOf('/')) : '';
  const requested = normalizeRelative(`${base}/${specifier}`);
  if (requested === undefined) return [];
  const candidates = new Set<string>([
    requested,
    `${requested}.ts`,
    `${requested}.tsx`,
    `${requested}.js`,
    `${requested}.jsx`,
    `${requested}/index.ts`,
    `${requested}/index.tsx`,
    `${requested}/index.js`,
    `${requested}/index.jsx`,
  ]);
  return [...candidates].filter((candidate) => paths.has(candidate)).sort();
}

function relationshipFor(
  projectId: string,
  snapshotId: string,
  sourceRevision: string,
  relativeSourcePath: string,
  fact: DependencySyntaxEvidence,
  paths: ReadonlySet<string>,
): DependencyRelationship {
  const relative = isRelativeSpecifier(fact.target);
  const candidates = relative ? resolveInternal(relativeSourcePath, fact.target, paths) : [];
  const resolutionStatus: DependencyResolutionStatus = !relative
    ? fact.kind === 'IMPORT' || fact.kind === 'COMMONJS_REQUIRE'
      ? 'EXTERNAL'
      : 'UNRESOLVED'
    : candidates.length === 1
      ? 'RESOLVED_INTERNAL'
      : candidates.length > 1
        ? 'AMBIGUOUS'
        : 'UNRESOLVED';
  return {
    projectId,
    snapshotId,
    sourceRevision,
    relativeSourcePath,
    relationshipType: fact.kind,
    dependencyTarget: fact.target,
    ...(candidates.length === 1 ? { resolvedTarget: candidates[0] } : {}),
    sourceLocation: fact.span,
    resolutionStatus,
    detectionReason: fact.detectionReason,
    ...(fact.importedNames?.length ? { importedNames: fact.importedNames } : {}),
    limitations: [
      'Static syntax evidence only; semantic resolution and runtime call behavior are not established.',
      ...(fact.kind === 'CALL_SITE' ? ['Call target resolution is intentionally unresolved.'] : []),
    ],
  };
}

export class DependencyAnalysisService {
  private readonly authorizations = new Map<string, DependencyAnalysisAuthorization>();

  public constructor(private readonly sourceAnalysis: SourceAnalysisService) {}

  public async authorize(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
  ): Promise<
    | { status: 'AUTHORIZED'; authorization: DependencyAnalysisAuthorization }
    | { status: 'BLOCKED' | 'FAILED' | 'CANCELLED'; errors: string[] }
  > {
    const result = await this.sourceAnalysis.authorize(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      signal,
    );
    if (result.status !== 'AUTHORIZED') return result;
    const authorization: DependencyAnalysisAuthorization = {
      authorizationId: result.authorization.authorizationId,
      entryIds: result.authorization.entryIds,
      sourceAuthorization: result.authorization,
      snapshot: result.snapshot,
    };
    this.authorizations.set(authorization.authorizationId, authorization);
    return { status: 'AUTHORIZED', authorization };
  }

  public async analyze(
    authorizationId: string,
    entryIds: string[],
    signal?: AbortSignal,
  ): Promise<DependencyAnalysisResult> {
    const authorization = this.authorizations.get(authorizationId);
    const base = {
      schemaVersion: DEPENDENCY_ANALYSIS_SCHEMA_VERSION,
      authorizationId,
      workspaceId: authorization?.sourceAuthorization.workspaceId ?? '',
      projectId: authorization?.sourceAuthorization.projectId ?? '',
      snapshotId: authorization?.sourceAuthorization.snapshotId ?? '',
      status: 'FAILED' as SourceSymbolAnalysis['status'],
      relationships: [] as DependencyRelationship[],
      internalRelationshipCount: 0,
      externalDependencyCount: 0,
      unresolvedRelationshipCount: 0,
      analyzedFileCount: 0,
      rejectedEntries: [] as DependencyAnalysisResult['rejectedEntries'],
      diagnostics: [] as string[],
      limitations: [
        'Static syntax evidence only; no project execution, semantic resolution or runtime graph is produced.',
        'Only source files selected from the validated structure snapshot are analyzed.',
      ],
      coverage: undefined as CoverageReport | undefined,
    };
    if (!authorization)
      return { ...base, status: 'BLOCKED', diagnostics: ['DEPENDENCY_AUTHORIZATION_UNKNOWN'] };
    const source = await this.sourceAnalysis.analyze(
      authorization.sourceAuthorization.authorizationId,
      entryIds,
      signal,
      undefined,
      'DEPENDENCIES',
    );
    base.status = source.status;
    base.diagnostics.push(...source.diagnostics);
    base.rejectedEntries = source.rejectedEntries;
    base.analyzedFileCount = source.analyzedEntryCount;
    base.coverage = source.coverage;
    if (source.status === 'FAILED' || source.status === 'BLOCKED' || source.status === 'CANCELLED')
      return base;
    const paths = new Set(
      authorization.snapshot.entries
        .filter((entry) => entry.kind === 'FILE')
        .map((entry) => entry.relativePath),
    );
    for (const file of source.files) {
      for (const fact of file.parser.dependencies) {
        base.relationships.push(
          relationshipFor(
            source.projectId,
            source.snapshotId,
            file.sha256,
            file.relativePath,
            fact,
            paths,
          ),
        );
      }
    }
    base.relationships.sort(
      (left, right) =>
        left.relativeSourcePath.localeCompare(right.relativeSourcePath) ||
        left.sourceLocation.startOffset - right.sourceLocation.startOffset ||
        left.relationshipType.localeCompare(right.relationshipType) ||
        left.dependencyTarget.localeCompare(right.dependencyTarget),
    );
    base.internalRelationshipCount = base.relationships.filter(
      (relationship) => relationship.resolutionStatus === 'RESOLVED_INTERNAL',
    ).length;
    base.externalDependencyCount = base.relationships.filter(
      (relationship) => relationship.resolutionStatus === 'EXTERNAL',
    ).length;
    base.unresolvedRelationshipCount = base.relationships.filter(
      (relationship) =>
        relationship.resolutionStatus === 'UNRESOLVED' ||
        relationship.resolutionStatus === 'AMBIGUOUS',
    ).length;
    if (base.coverage) {
      base.coverage = appendCoverageDiagnostics(
        base.coverage,
        base.relationships
          .filter(
            (relationship) =>
              relationship.resolutionStatus === 'UNRESOLVED' ||
              relationship.resolutionStatus === 'AMBIGUOUS',
          )
          .map((relationship) => ({
            id: `relationship:${relationship.relativeSourcePath}:${relationship.sourceLocation.startOffset}`,
            category: 'UNRESOLVED_RELATIONSHIP' as const,
            code: relationship.resolutionStatus,
            message: 'A static dependency target could not be resolved uniquely.',
            relativeSourcePath: relationship.relativeSourcePath,
            sourceLocation: relationship.sourceLocation,
            nextAction:
              'Review the bounded import/call pattern; runtime resolution is not attempted.',
          })),
      );
    }
    return base;
  }

  public revoke(authorizationId: string): void {
    const authorization = this.authorizations.get(authorizationId);
    this.authorizations.delete(authorizationId);
    if (authorization)
      this.sourceAnalysis.revoke(authorization.sourceAuthorization.authorizationId);
  }
}
