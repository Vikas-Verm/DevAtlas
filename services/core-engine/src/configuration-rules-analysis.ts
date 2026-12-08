import type {
  BusinessRuleSyntaxEvidence,
  ConfigurationSyntaxEvidence,
  SourceSpan,
  BoundarySyntaxEvidence,
} from './parser-adapters.js';
import type {
  SourceAnalysisAuthorization,
  SourceAnalysisService,
  SourceSymbolAnalysis,
} from './source-analysis.js';
import type { ProjectStructureSnapshot } from './project-structure.js';
import type { CoverageReport } from './coverage.js';

export const CONFIGURATION_RULES_ANALYSIS_SCHEMA_VERSION = '1.0' as const;

export interface ConfigurationEvidence {
  id: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  referenceKind: ConfigurationSyntaxEvidence['kind'];
  name: string;
  accessPattern?: ConfigurationSyntaxEvidence['accessPattern'];
  sourceLocation: SourceSpan;
  detectionReason: string;
  observation: ConfigurationSyntaxEvidence['observation'];
  limitations: string[];
}

export interface BusinessRuleEvidence {
  id: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  ruleKind: BusinessRuleSyntaxEvidence['kind'];
  conditionCategory: BusinessRuleSyntaxEvidence['conditionCategory'];
  enclosingFunction?: string;
  sourceLocation: SourceSpan;
  detectionReason: string;
  explanation: string;
  classification: BusinessRuleSyntaxEvidence['classification'];
  limitations: string[];
}

export type RuntimeDependencyKind =
  | 'ENVIRONMENT_CONFIGURATION'
  | 'DATABASE_OPERATION'
  | 'EXTERNAL_HTTP'
  | 'EVENT_REGISTRATION'
  | 'BACKGROUND_JOB';

export interface RuntimeDependencyEvidence {
  id: string;
  sourceEvidenceId: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  dependencyKind: RuntimeDependencyKind;
  evidenceKind: string;
  name?: string;
  target?: string;
  operation?: string;
  sourceLocation: SourceSpan;
  observation: 'OBSERVED' | 'INFERRED';
  notRuntimeVerified: true;
  detectionReason: string;
  limitations: string[];
}

export interface ConfigurationRulesAnalysisAuthorization {
  authorizationId: string;
  entryIds: string[];
  sourceAuthorization: SourceAnalysisAuthorization;
  snapshot: ProjectStructureSnapshot;
}

export interface ConfigurationRulesAnalysisResult {
  schemaVersion: typeof CONFIGURATION_RULES_ANALYSIS_SCHEMA_VERSION;
  authorizationId: string;
  workspaceId: string;
  projectId: string;
  snapshotId: string;
  status: SourceSymbolAnalysis['status'];
  configuration: ConfigurationEvidence[];
  businessRules: BusinessRuleEvidence[];
  runtimeDependencies: RuntimeDependencyEvidence[];
  unsupportedPatterns: string[];
  counts: {
    environmentReferences: number;
    configurationDeclarations: number;
    businessRuleCandidates: number;
    runtimeDependencyPlaceholders: number;
  };
  analyzedFileCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage: CoverageReport | undefined;
}

function runtimeDependencyKind(fact: BoundarySyntaxEvidence): RuntimeDependencyKind | undefined {
  if (fact.kind === 'DATABASE_OPERATION') return 'DATABASE_OPERATION';
  if (fact.kind === 'EXTERNAL_INTEGRATION' || fact.kind === 'EXTERNAL_INTEGRATION_LIBRARY')
    return 'EXTERNAL_HTTP';
  if (
    fact.kind === 'EVENT_REGISTRATION' ||
    fact.kind === 'EVENT_EMISSION' ||
    fact.kind === 'EVENT_HANDLER'
  )
    return 'EVENT_REGISTRATION';
  if (fact.kind === 'JOB') return 'BACKGROUND_JOB';
  return undefined;
}

export class ConfigurationRulesAnalysisService {
  private readonly authorizations = new Map<string, ConfigurationRulesAnalysisAuthorization>();

  public constructor(private readonly sourceAnalysis: SourceAnalysisService) {}

  public async authorize(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
  ): Promise<
    | { status: 'AUTHORIZED'; authorization: ConfigurationRulesAnalysisAuthorization }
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
    const authorization: ConfigurationRulesAnalysisAuthorization = {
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
  ): Promise<ConfigurationRulesAnalysisResult> {
    const authorization = this.authorizations.get(authorizationId);
    const base: ConfigurationRulesAnalysisResult = {
      schemaVersion: CONFIGURATION_RULES_ANALYSIS_SCHEMA_VERSION,
      authorizationId,
      workspaceId: authorization?.sourceAuthorization.workspaceId ?? '',
      projectId: authorization?.sourceAuthorization.projectId ?? '',
      snapshotId: authorization?.sourceAuthorization.snapshotId ?? '',
      status: 'FAILED',
      configuration: [],
      businessRules: [],
      runtimeDependencies: [],
      unsupportedPatterns: [],
      counts: {
        environmentReferences: 0,
        configurationDeclarations: 0,
        businessRuleCandidates: 0,
        runtimeDependencyPlaceholders: 0,
      },
      analyzedFileCount: 0,
      rejectedEntries: [],
      diagnostics: [],
      limitations: [
        'Static syntax evidence only; configuration values, business meaning and runtime behavior are not evaluated.',
        'Runtime dependency placeholders are not runtime verified and do not establish connectivity, delivery or execution order.',
      ],
      coverage: undefined as CoverageReport | undefined,
    };
    if (!authorization)
      return {
        ...base,
        status: 'BLOCKED',
        diagnostics: ['CONFIGURATION_RULES_AUTHORIZATION_UNKNOWN'],
      };
    const source = await this.sourceAnalysis.analyze(
      authorization.sourceAuthorization.authorizationId,
      entryIds,
      signal,
      undefined,
      'CONFIGURATION_RULES',
    );
    base.status = source.status;
    base.diagnostics.push(...source.diagnostics);
    base.rejectedEntries = source.rejectedEntries;
    base.analyzedFileCount = source.analyzedEntryCount;
    base.coverage = source.coverage;
    if (source.status === 'FAILED' || source.status === 'BLOCKED' || source.status === 'CANCELLED')
      return base;

    for (const file of source.files) {
      file.parser.configuration.forEach((fact, index) => {
        const id = `${file.relativePath}:${fact.sourceSpan.startOffset}:${fact.kind}:${index}`;
        base.configuration.push({
          id,
          projectId: source.projectId,
          snapshotId: source.snapshotId,
          sourceRevision: file.sha256,
          relativeSourcePath: file.relativePath,
          referenceKind: fact.kind,
          name: fact.name,
          ...(fact.accessPattern ? { accessPattern: fact.accessPattern } : {}),
          sourceLocation: fact.sourceSpan,
          detectionReason: fact.detectionReason,
          observation: fact.observation,
          limitations: fact.limitations,
        });
      });
      file.parser.businessRules.forEach((fact, index) => {
        const id = `${file.relativePath}:${fact.sourceSpan.startOffset}:${fact.kind}:${index}`;
        base.businessRules.push({
          id,
          projectId: source.projectId,
          snapshotId: source.snapshotId,
          sourceRevision: file.sha256,
          relativeSourcePath: file.relativePath,
          ruleKind: fact.kind,
          conditionCategory: fact.conditionCategory,
          ...(fact.enclosingFunction ? { enclosingFunction: fact.enclosingFunction } : {}),
          sourceLocation: fact.sourceSpan,
          detectionReason: fact.detectionReason,
          explanation: fact.explanation,
          classification: fact.classification,
          limitations: fact.limitations,
        });
      });
      file.parser.configuration.forEach((fact, index) => {
        if (fact.kind !== 'ENVIRONMENT_REFERENCE') return;
        const id = `${file.relativePath}:${fact.sourceSpan.startOffset}:${fact.kind}:${index}`;
        base.runtimeDependencies.push({
          id: `${id}:runtime`,
          sourceEvidenceId: id,
          projectId: source.projectId,
          snapshotId: source.snapshotId,
          sourceRevision: file.sha256,
          relativeSourcePath: file.relativePath,
          dependencyKind: 'ENVIRONMENT_CONFIGURATION',
          evidenceKind: fact.kind,
          name: fact.name,
          sourceLocation: fact.sourceSpan,
          observation: fact.observation,
          notRuntimeVerified: true,
          detectionReason: fact.detectionReason,
          limitations: [
            'Environment access is statically referenced; no value or runtime loading is verified.',
          ],
        });
      });
      file.parser.boundaries.forEach((fact, index) => {
        const dependencyKind = runtimeDependencyKind(fact);
        if (!dependencyKind) return;
        const sourceEvidenceId = `${file.relativePath}:${fact.span.startOffset}:${fact.kind}:${index}`;
        base.runtimeDependencies.push({
          id: `${sourceEvidenceId}:runtime`,
          sourceEvidenceId,
          projectId: source.projectId,
          snapshotId: source.snapshotId,
          sourceRevision: file.sha256,
          relativeSourcePath: file.relativePath,
          dependencyKind,
          evidenceKind: fact.kind,
          ...(fact.name ? { name: fact.name } : {}),
          ...(fact.target ? { target: fact.target } : {}),
          ...(fact.operation ? { operation: fact.operation } : {}),
          sourceLocation: fact.span,
          observation: fact.observation,
          notRuntimeVerified: true,
          detectionReason: fact.detectionReason,
          limitations: fact.limitations,
        });
      });
      base.unsupportedPatterns.push(...file.parser.unsupportedPatterns);
    }
    base.configuration.sort(
      (a, b) =>
        a.relativeSourcePath.localeCompare(b.relativeSourcePath) ||
        a.sourceLocation.startOffset - b.sourceLocation.startOffset ||
        a.id.localeCompare(b.id),
    );
    base.businessRules.sort(
      (a, b) =>
        a.relativeSourcePath.localeCompare(b.relativeSourcePath) ||
        a.sourceLocation.startOffset - b.sourceLocation.startOffset ||
        a.id.localeCompare(b.id),
    );
    base.runtimeDependencies.sort(
      (a, b) =>
        a.relativeSourcePath.localeCompare(b.relativeSourcePath) ||
        a.sourceLocation.startOffset - b.sourceLocation.startOffset ||
        a.id.localeCompare(b.id),
    );
    base.unsupportedPatterns = [...new Set(base.unsupportedPatterns)].sort();
    base.counts.environmentReferences = base.configuration.filter(
      (item) => item.referenceKind === 'ENVIRONMENT_REFERENCE',
    ).length;
    base.counts.configurationDeclarations = base.configuration.filter(
      (item) => item.referenceKind === 'CONFIG_DECLARATION',
    ).length;
    base.counts.businessRuleCandidates = base.businessRules.length;
    base.counts.runtimeDependencyPlaceholders = base.runtimeDependencies.length;
    return base;
  }

  public revoke(authorizationId: string): void {
    const authorization = this.authorizations.get(authorizationId);
    this.authorizations.delete(authorizationId);
    if (authorization)
      this.sourceAnalysis.revoke(authorization.sourceAuthorization.authorizationId);
  }
}
