import type { DependencyAnalysisResult } from './dependency-analysis.js';
import type { ProjectObservation } from './observations.js';
import type { WorkspaceSessionManager } from './workspace.js';

export const CROSS_REPOSITORY_SCHEMA_VERSION = '1.0' as const;

export interface CrossRepositoryEvidence {
  id: string;
  schemaVersion: typeof CROSS_REPOSITORY_SCHEMA_VERSION;
  workspaceId: string;
  sourceProjectId: string;
  targetProjectId: string;
  sourceRevision: string;
  targetRevision: string;
  packageIdentity: string;
  dependencyTarget: string;
  sourceRelativePath: string;
  status: 'SUPPORTED' | 'AMBIGUOUS' | 'UNRESOLVED' | 'INVALIDATED';
  detectionReason: string;
  limitations: string[];
}

interface ProjectFacts {
  workspaceId: string;
  projectId: string;
  revision: string;
  packageIdentities: Set<string>;
  dependencies: DependencyAnalysisResult['relationships'];
}

export class CrossRepositoryRelationshipService {
  private readonly facts = new Map<string, ProjectFacts>();

  public constructor(private readonly manager: WorkspaceSessionManager) {}

  public registerObservation(observation: ProjectObservation): void {
    const current = this.facts.get(observation.projectId);
    const identities = new Set(
      observation.manifests
        .map((manifest) => manifest.packageIdentity)
        .filter((identity): identity is string => Boolean(identity)),
    );
    this.facts.set(observation.projectId, {
      workspaceId: current?.workspaceId ?? this.workspaceFor(observation.projectId),
      projectId: observation.projectId,
      revision: observation.observationId,
      packageIdentities: identities,
      dependencies: current?.dependencies ?? [],
    });
  }

  public registerDependencies(result: DependencyAnalysisResult): void {
    const current = this.facts.get(result.projectId);
    if (!current) return;
    this.facts.set(result.projectId, {
      ...current,
      revision: result.snapshotId,
      dependencies: result.relationships,
    });
  }

  public list(workspaceId: string, projectId: string): CrossRepositoryEvidence[] {
    const source = this.facts.get(projectId);
    if (!source || source.workspaceId !== workspaceId) return [];
    const activeProjectIds = new Set(
      this.manager
        .getState()
        .projects.filter(
          (project) => project.workspaceId === workspaceId && project.sessionState === 'ACTIVE',
        )
        .map((project) => project.projectId),
    );
    if (!activeProjectIds.has(projectId)) return [];
    const result: CrossRepositoryEvidence[] = [];
    for (const relationship of source.dependencies) {
      if (relationship.resolutionStatus !== 'EXTERNAL') continue;
      const candidates = [...this.facts.values()].filter(
        (fact) =>
          fact.workspaceId === workspaceId &&
          fact.projectId !== projectId &&
          activeProjectIds.has(fact.projectId) &&
          fact.packageIdentities.has(relationship.dependencyTarget),
      );
      if (!candidates.length) continue;
      const status = candidates.length === 1 ? 'SUPPORTED' : 'AMBIGUOUS';
      for (const target of candidates) {
        result.push({
          id: `${workspaceId}:${projectId}:${target.projectId}:${relationship.relativeSourcePath}:${relationship.sourceLocation.startOffset}`,
          schemaVersion: CROSS_REPOSITORY_SCHEMA_VERSION,
          workspaceId,
          sourceProjectId: projectId,
          targetProjectId: target.projectId,
          sourceRevision: source.revision,
          targetRevision: target.revision,
          packageIdentity: relationship.dependencyTarget,
          dependencyTarget: relationship.dependencyTarget,
          sourceRelativePath: relationship.relativeSourcePath,
          status,
          detectionReason: 'explicit-package-identity-and-supported-external-dependency-match',
          limitations: [
            'Static package identity and dependency evidence only; no network, installation or execution occurred.',
            ...(status === 'AMBIGUOUS'
              ? ['Multiple authorized projects provide the same package identity.']
              : []),
          ],
        });
      }
    }
    return result;
  }

  public invalidateProject(workspaceId: string, projectId: string): void {
    const current = this.facts.get(projectId);
    if (current?.workspaceId === workspaceId) this.facts.delete(projectId);
  }

  private workspaceFor(projectId: string): string {
    return (
      this.manager.getState().projects.find((project) => project.projectId === projectId)
        ?.workspaceId ?? ''
    );
  }
}
