import { resolve } from 'node:path';

export { ManagedCoreEngineClient } from './managed-client.js';
export type { CoreEngineLifecycle, CoreEngineStatus } from './managed-client.js';
export { DISCOVERY_DEPTH_OPTIONS, isDiscoveryDepth } from './discovery-policy.js';
export type { DiscoveryDepth } from './discovery-policy.js';
export {
  ADAPTER_EVIDENCE_SCHEMA_VERSION,
  buildAdapterEvidence,
} from './language-framework-adapters.js';
export type { AdapterEvidence, AdapterEvidenceStatus } from './language-framework-adapters.js';
export {
  connectedSourceParsingGate,
  DEFAULT_PARSER_LIMITS,
  PARSER_SCHEMA_VERSION,
  PARSER_VERSION,
  ParserCapabilityRegistry,
} from './parser-adapters.js';
export type {
  BlockedConnectedSourceResult,
  InMemorySourceInput,
  ParserLanguage,
  ParserLimits,
  ParserResult,
  ParserStatus,
  SourceSpan,
  SymbolEvidence,
  SymbolKind,
  DependencySyntaxEvidence,
  DependencySyntaxKind,
  ApplicationSyntaxEvidence,
  ApplicationSyntaxKind,
  BoundarySyntaxEvidence,
  BoundarySyntaxKind,
  ConfigurationSyntaxEvidence,
  ConfigurationSyntaxKind,
  BusinessRuleSyntaxEvidence,
  BusinessRuleSyntaxKind,
} from './parser-adapters.js';
export {
  DEPENDENCY_ANALYSIS_SCHEMA_VERSION,
  DependencyAnalysisService,
} from './dependency-analysis.js';
export type {
  DependencyAnalysisAuthorization,
  DependencyAnalysisResult,
  DependencyRelationship,
  DependencyResolutionStatus,
} from './dependency-analysis.js';
export {
  APPLICATION_ANALYSIS_SCHEMA_VERSION,
  ApplicationAnalysisService,
} from './application-analysis.js';
export type {
  ApplicationAnalysisAuthorization,
  ApplicationAnalysisResult,
  ApplicationEntityEvidence,
  ApiRouteEvidence,
  MiddlewareEvidence,
  RouterMountEvidence,
  ApplicationResolutionStatus,
} from './application-analysis.js';
export {
  DATA_BOUNDARIES_ANALYSIS_SCHEMA_VERSION,
  DataBoundariesAnalysisService,
} from './data-boundaries.js';
export {
  CONFIGURATION_RULES_ANALYSIS_SCHEMA_VERSION,
  ConfigurationRulesAnalysisService,
} from './configuration-rules-analysis.js';
export type {
  BusinessRuleEvidence,
  ConfigurationEvidence,
  ConfigurationRulesAnalysisAuthorization,
  ConfigurationRulesAnalysisResult,
  RuntimeDependencyEvidence,
  RuntimeDependencyKind,
} from './configuration-rules-analysis.js';
export type {
  DataBoundariesAnalysisAuthorization,
  DataBoundariesAnalysisResult,
  DataBoundaryEvidence,
} from './data-boundaries.js';
export {
  SOURCE_ANALYSIS_SCHEMA_VERSION,
  SOURCE_ANALYSIS_POLICY,
  SourceAnalysisService,
  sourceBytesSha256,
} from './source-analysis.js';
export {
  MultiBatchIndexingService,
  MULTI_BATCH_INDEXING_POLICY,
  MULTI_BATCH_INDEXING_SCHEMA_VERSION,
} from './multi-batch-indexing.js';
export type {
  MultiBatchJobState,
  MultiBatchPlanInput,
  MultiBatchProgress,
  MultiBatchPublication,
  PublishedDependency,
} from './multi-batch-indexing.js';
export type {
  SourceAnalysisAuthorization,
  SourceAnalysisLimits,
  SourceSymbolAnalysis,
} from './source-analysis.js';
export {
  COVERAGE_SCHEMA_VERSION,
  appendCoverageDiagnostics,
  buildCoverageReport,
} from './coverage.js';
export type {
  CoverageAnalysisKind,
  CoverageCounts,
  CoverageDiagnostic,
  CoverageDiagnosticCategory,
  CoverageRatio,
  CoverageReport,
  CoverageState,
} from './coverage.js';
export {
  IncrementalKnowledgeService,
  INCREMENTAL_KNOWLEDGE_SCHEMA_VERSION,
} from './incremental-knowledge.js';
export type { KnowledgeUpdateState, KnowledgeUpdateSummary } from './incremental-knowledge.js';
export {
  CrossRepositoryRelationshipService,
  CROSS_REPOSITORY_SCHEMA_VERSION,
} from './cross-repository.js';
export type { CrossRepositoryEvidence } from './cross-repository.js';
export {
  PROJECT_STRUCTURE_DEPTH_OPTIONS,
  PROJECT_STRUCTURE_SCHEMA_VERSION,
  ProjectStructureService,
} from './project-structure.js';
export type {
  ProjectStructureDepth,
  ProjectStructureLimits,
  ProjectStructureSnapshot,
  StructureEntry,
} from './project-structure.js';
export {
  CORE_ENGINE_PROTOCOL_VERSION,
  CORE_ENGINE_VERSION,
  MAX_CORE_ENGINE_IN_FLIGHT_REQUESTS,
  MAX_CORE_ENGINE_MESSAGE_BYTES,
  parseCoreEngineMessage,
  serializeCoreEngineMessage,
} from './managed-protocol.js';

export type Capability =
  'READ_SOURCE' | 'READ_GIT' | 'RUN_TEST' | 'READ_JIRA' | 'WRITE_JIRA' | 'AI_CONTEXT';
export type PermissionDecision = 'ALLOW' | 'DENY' | 'REQUIRES_APPROVAL';
export interface PermissionContext {
  workspaceId?: string;
  projectId?: string;
  requestedWorkspaceId?: string;
  requestedProjectId?: string;
  root?: string;
  requestedPath?: string;
  capabilities?: readonly Capability[];
  grantState?: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
  expiresAt?: string;
  now?: string;
  capability: Capability;
  requiresApproval?: boolean;
  approved?: boolean;
  sourceWrite?: boolean;
  externalExport?: boolean;
}
export interface PolicyResult {
  decision: PermissionDecision;
  reason: string;
}

export function evaluatePermission(context: PermissionContext): PolicyResult {
  if (
    !context.workspaceId ||
    !context.projectId ||
    !context.requestedWorkspaceId ||
    !context.requestedProjectId
  )
    return { decision: 'DENY', reason: 'MISSING_SCOPE' };
  if (
    context.workspaceId !== context.requestedWorkspaceId ||
    context.projectId !== context.requestedProjectId
  )
    return { decision: 'DENY', reason: 'CROSS_PROJECT_SCOPE' };
  if (!context.capabilities?.includes(context.capability))
    return { decision: 'DENY', reason: 'MISSING_CAPABILITY' };
  if (context.grantState !== 'ACTIVE') return { decision: 'DENY', reason: 'GRANT_NOT_ACTIVE' };
  if (context.expiresAt && context.now && context.expiresAt <= context.now)
    return { decision: 'DENY', reason: 'GRANT_EXPIRED' };
  if (context.sourceWrite || context.externalExport)
    return { decision: 'DENY', reason: 'READ_ONLY_POLICY' };
  if (context.requiresApproval && !context.approved)
    return { decision: 'REQUIRES_APPROVAL', reason: 'HUMAN_APPROVAL_REQUIRED' };
  if (
    context.root &&
    context.requestedPath &&
    !isLexicallyContained(context.root, context.requestedPath)
  )
    return { decision: 'DENY', reason: 'PATH_OUTSIDE_GRANT' };
  return { decision: 'ALLOW', reason: 'POLICY_MATCH' };
}

export function normalizeSeparators(value: string): string {
  return value.replaceAll('\\', '/');
}
export function isTraversalCandidate(value: string): boolean {
  return (
    value.trim() === '' ||
    normalizeSeparators(value)
      .split('/')
      .some((part) => part === '..')
  );
}
export function isLexicallyContained(root: string, candidate: string): boolean {
  if (isTraversalCandidate(root) || isTraversalCandidate(candidate)) return false;
  const rootPath = normalizeSeparators(resolve(root)).replace(/\/$/, '');
  const candidatePath = normalizeSeparators(resolve(candidate));
  return candidatePath === rootPath || candidatePath.startsWith(`${rootPath}/`);
}

export type JobState =
  | 'QUEUED'
  | 'RUNNING'
  | 'CANCELLING'
  | 'CANCELLED'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'TIMED_OUT'
  | 'INTERRUPTED';
const transitions: Record<JobState, readonly JobState[]> = {
  QUEUED: ['RUNNING'],
  RUNNING: ['CANCELLING', 'SUCCEEDED', 'FAILED', 'TIMED_OUT', 'INTERRUPTED'],
  CANCELLING: ['CANCELLED'],
  CANCELLED: [],
  SUCCEEDED: [],
  FAILED: ['QUEUED'],
  TIMED_OUT: [],
  INTERRUPTED: ['QUEUED'],
};
export function isTerminalJobState(state: JobState): boolean {
  return transitions[state].length === 0;
}
export function applyJobTransition(
  state: JobState,
  next: JobState,
): { ok: true; state: JobState } | { ok: false; reason: string } {
  return transitions[state].includes(next)
    ? { ok: true, state: next }
    : { ok: false, reason: isTerminalJobState(state) ? 'TERMINAL_STATE' : 'ILLEGAL_TRANSITION' };
}
export function acceptEvent(
  seenIds: ReadonlySet<string>,
  lastSequence: number,
  eventId: string,
  sequence: number,
): 'ACCEPT' | 'DUPLICATE' | 'OUT_OF_ORDER' {
  if (seenIds.has(eventId)) return 'DUPLICATE';
  return sequence <= lastSequence ? 'OUT_OF_ORDER' : 'ACCEPT';
}
export function workerResultAllowed(state: JobState): boolean {
  return state !== 'CANCELLING' && state !== 'CANCELLED';
}

export type EvidenceFreshness = 'CURRENT' | 'STALE' | 'INVALIDATED';
export type EvidenceProvenance =
  | 'OBSERVED'
  | 'STATIC'
  | 'HISTORICAL'
  | 'HUMAN_CONFIRMED'
  | 'INFERRED'
  | 'PROPOSED'
  | 'UNTESTED'
  | 'UNAVAILABLE';
export interface EvidenceInput {
  projectId: string;
  supportingEvidenceIds?: readonly string[];
  provenance: EvidenceProvenance;
  freshness: EvidenceFreshness;
  revisionId?: string;
  sourceLocation?: string;
}
export function validateEvidence(input: EvidenceInput, expectedProjectId: string): string[] {
  const errors: string[] = [];
  if (!input.projectId || input.projectId !== expectedProjectId)
    errors.push('PROJECT_SCOPE_MISMATCH');
  if ((input.provenance === 'OBSERVED' || input.provenance === 'STATIC') && !input.sourceLocation)
    errors.push('SOURCE_REFERENCE_REQUIRED');
  if (input.provenance === 'INFERRED' && !input.supportingEvidenceIds?.length)
    errors.push('SUPPORTING_EVIDENCE_REQUIRED');
  return errors;
}
export function evidenceTransition(from: EvidenceFreshness, to: EvidenceFreshness): boolean {
  return (
    {
      CURRENT: ['STALE', 'INVALIDATED'],
      STALE: ['CURRENT', 'INVALIDATED'],
      INVALIDATED: [],
    } as Record<EvidenceFreshness, EvidenceFreshness[]>
  )[from].includes(to);
}
export function evidencePromotionAllowed(
  from: EvidenceProvenance,
  to: EvidenceProvenance,
): boolean {
  return !(['INFERRED', 'PROPOSED'].includes(from) && to === 'OBSERVED');
}
export function markRevisionStale(
  evidenceRevision: string | undefined,
  currentRevision: string,
): boolean {
  return Boolean(evidenceRevision && evidenceRevision !== currentRevision);
}

export type ProjectionState = 'CURRENT' | 'STALE' | 'REBUILDING' | 'FAILED' | 'UNAVAILABLE';
export function projectionTransition(from: ProjectionState, to: ProjectionState): boolean {
  return (
    {
      CURRENT: ['STALE', 'REBUILDING'],
      STALE: ['CURRENT', 'REBUILDING', 'FAILED'],
      REBUILDING: ['CURRENT', 'FAILED'],
      FAILED: ['REBUILDING'],
      UNAVAILABLE: ['REBUILDING'],
    } as Record<ProjectionState, ProjectionState[]>
  )[from].includes(to);
}
export function projectionIdempotencyKey(
  projectId: string,
  revisionId: string,
  sourceId: string,
): string {
  return `${projectId}:${revisionId}:${sourceId}`;
}
export function projectionScopeMatches(projectId: string, requestedProjectId: string): boolean {
  return Boolean(projectId && projectId === requestedProjectId);
}
export function revisionConsistent(revisionIds: readonly string[]): boolean {
  return revisionIds.length > 0 && revisionIds.every((revision) => revision === revisionIds[0]);
}

export * from './workspace.js';
export * from './workspace-persistence.js';
export * from './observations.js';
