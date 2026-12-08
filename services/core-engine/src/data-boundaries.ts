import type { BoundarySyntaxEvidence, BoundarySyntaxKind } from './parser-adapters.js';
import type {
  SourceAnalysisAuthorization,
  SourceAnalysisService,
  SourceSymbolAnalysis,
} from './source-analysis.js';
import type { ProjectStructureSnapshot } from './project-structure.js';
import type { CoverageReport } from './coverage.js';
import { appendCoverageDiagnostics } from './coverage.js';

export const DATA_BOUNDARIES_ANALYSIS_SCHEMA_VERSION = '1.0' as const;
export type DataBoundariesAnalysisStatus = SourceSymbolAnalysis['status'];

export interface DataBoundaryEvidence {
  id: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  evidenceKind: BoundarySyntaxKind;
  name?: string;
  target?: string;
  operation?: string;
  schemaName?: string;
  fieldPath?: string;
  sourceModel?: string;
  resolutionStatus?: 'RESOLVED' | 'UNRESOLVED';
  classification?: BoundarySyntaxEvidence['classification'];
  scope?: BoundarySyntaxEvidence['scope'];
  enclosingFunction?: string;
  sourceLocation: BoundarySyntaxEvidence['span'];
  detectionReason: string;
  observation: BoundarySyntaxEvidence['observation'];
  limitations: string[];
}

export interface DataBoundariesAnalysisAuthorization {
  authorizationId: string;
  entryIds: string[];
  sourceAuthorization: SourceAnalysisAuthorization;
  snapshot: ProjectStructureSnapshot;
}

export interface DataBoundariesAnalysisResult {
  schemaVersion: typeof DATA_BOUNDARIES_ANALYSIS_SCHEMA_VERSION;
  authorizationId: string;
  workspaceId: string;
  projectId: string;
  snapshotId: string;
  status: DataBoundariesAnalysisStatus;
  evidence: DataBoundaryEvidence[];
  counts: {
    databaseLibraryReferences: number;
    databaseSchemas: number;
    databaseModels: number;
    databaseRelationships: number;
    databaseOperations: number;
    authentication: number;
    authenticationLibraryReferences: number;
    authorization: number;
    asyncFunctions: number;
    awaitExpressions: number;
    jobs: number;
    events: number;
    externalIntegrationLibraryReferences: number;
    externalIntegrations: number;
  };
  analyzedFileCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage: CoverageReport | undefined;
}

export class DataBoundariesAnalysisService {
  private readonly authorizations = new Map<string, DataBoundariesAnalysisAuthorization>();

  public constructor(private readonly sourceAnalysis: SourceAnalysisService) {}

  public async authorize(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
  ): Promise<
    | { status: 'AUTHORIZED'; authorization: DataBoundariesAnalysisAuthorization }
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
    const authorization: DataBoundariesAnalysisAuthorization = {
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
  ): Promise<DataBoundariesAnalysisResult> {
    const authorization = this.authorizations.get(authorizationId);
    const base: DataBoundariesAnalysisResult = {
      schemaVersion: DATA_BOUNDARIES_ANALYSIS_SCHEMA_VERSION,
      authorizationId,
      workspaceId: authorization?.sourceAuthorization.workspaceId ?? '',
      projectId: authorization?.sourceAuthorization.projectId ?? '',
      snapshotId: authorization?.sourceAuthorization.snapshotId ?? '',
      status: 'FAILED',
      evidence: [],
      counts: {
        databaseLibraryReferences: 0,
        databaseSchemas: 0,
        databaseModels: 0,
        databaseRelationships: 0,
        databaseOperations: 0,
        authentication: 0,
        authenticationLibraryReferences: 0,
        authorization: 0,
        asyncFunctions: 0,
        awaitExpressions: 0,
        jobs: 0,
        events: 0,
        externalIntegrationLibraryReferences: 0,
        externalIntegrations: 0,
      },
      analyzedFileCount: 0,
      rejectedEntries: [],
      diagnostics: [],
      limitations: [
        'Static syntax evidence only; no database, authentication, job, event or external runtime is contacted.',
        'Sensitive values, credentials, connection strings and arbitrary request data are not returned.',
      ],
      coverage: undefined as CoverageReport | undefined,
    };
    if (!authorization)
      return { ...base, status: 'BLOCKED', diagnostics: ['DATA_BOUNDARIES_AUTHORIZATION_UNKNOWN'] };
    const source = await this.sourceAnalysis.analyze(
      authorization.sourceAuthorization.authorizationId,
      entryIds,
      signal,
      undefined,
      'DATA_BOUNDARIES',
    );
    base.status = source.status;
    base.diagnostics.push(...source.diagnostics);
    base.rejectedEntries = source.rejectedEntries;
    base.analyzedFileCount = source.analyzedEntryCount;
    base.coverage = source.coverage;
    if (source.status === 'FAILED' || source.status === 'BLOCKED' || source.status === 'CANCELLED')
      return base;
    for (const file of source.files) {
      for (const [index, fact] of file.parser.boundaries.entries()) {
        base.evidence.push({
          id: `${file.relativePath}:${fact.span.startOffset}:${fact.kind}:${index}`,
          projectId: source.projectId,
          snapshotId: source.snapshotId,
          sourceRevision: file.sha256,
          relativeSourcePath: file.relativePath,
          evidenceKind: fact.kind,
          ...(fact.name ? { name: fact.name } : {}),
          ...(fact.target ? { target: fact.target } : {}),
          ...(fact.operation ? { operation: fact.operation } : {}),
          ...(fact.schemaName ? { schemaName: fact.schemaName } : {}),
          ...(fact.fieldPath ? { fieldPath: fact.fieldPath } : {}),
          ...(fact.sourceModel ? { sourceModel: fact.sourceModel } : {}),
          ...(fact.resolutionStatus ? { resolutionStatus: fact.resolutionStatus } : {}),
          ...(fact.classification ? { classification: fact.classification } : {}),
          ...(fact.scope ? { scope: fact.scope } : {}),
          ...(fact.enclosingFunction ? { enclosingFunction: fact.enclosingFunction } : {}),
          sourceLocation: fact.span,
          detectionReason: fact.detectionReason,
          observation: fact.observation,
          limitations: fact.limitations,
        });
      }
    }
    base.evidence.sort(
      (left, right) =>
        left.relativeSourcePath.localeCompare(right.relativeSourcePath) ||
        left.sourceLocation.startOffset - right.sourceLocation.startOffset ||
        left.evidenceKind.localeCompare(right.evidenceKind) ||
        left.id.localeCompare(right.id),
    );
    for (const item of base.evidence) {
      if (item.evidenceKind === 'DATABASE_LIBRARY') base.counts.databaseLibraryReferences += 1;
      else if (item.evidenceKind === 'DATABASE_SCHEMA') {
        base.counts.databaseSchemas += 1;
      } else if (item.evidenceKind === 'DATABASE_MODEL') base.counts.databaseModels += 1;
      else if (item.evidenceKind === 'DATABASE_RELATIONSHIP')
        base.counts.databaseRelationships += 1;
      else if (item.evidenceKind === 'DATABASE_OPERATION') base.counts.databaseOperations += 1;
      else if (item.evidenceKind === 'AUTHENTICATION') base.counts.authentication += 1;
      else if (item.evidenceKind === 'AUTHENTICATION_LIBRARY')
        base.counts.authenticationLibraryReferences += 1;
      else if (item.evidenceKind === 'AUTHORIZATION') base.counts.authorization += 1;
      else if (item.evidenceKind === 'ASYNC_FUNCTION') base.counts.asyncFunctions += 1;
      else if (item.evidenceKind === 'AWAIT_EXPRESSION') base.counts.awaitExpressions += 1;
      else if (item.evidenceKind === 'JOB') base.counts.jobs += 1;
      else if (
        item.evidenceKind === 'EVENT_REGISTRATION' ||
        item.evidenceKind === 'EVENT_EMISSION' ||
        item.evidenceKind === 'EVENT_HANDLER'
      )
        base.counts.events += 1;
      else if (item.evidenceKind === 'EXTERNAL_INTEGRATION_LIBRARY')
        base.counts.externalIntegrationLibraryReferences += 1;
      else if (item.evidenceKind === 'EXTERNAL_INTEGRATION') base.counts.externalIntegrations += 1;
    }
    if (base.coverage) {
      base.coverage = appendCoverageDiagnostics(
        base.coverage,
        base.evidence
          .filter((item) => item.resolutionStatus === 'UNRESOLVED')
          .map((item) => ({
            id: `boundary:${item.relativeSourcePath}:${item.sourceLocation.startOffset}`,
            category: 'UNRESOLVED_RELATIONSHIP' as const,
            code: 'UNRESOLVED_RELATIONSHIP',
            message: 'A static data relationship could not be resolved to a known model.',
            relativeSourcePath: item.relativeSourcePath,
            sourceLocation: item.sourceLocation,
            nextAction:
              'Review the bounded model pattern; runtime schema resolution is not attempted.',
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
