import type { ApplicationSyntaxEvidence, ApplicationSyntaxKind } from './parser-adapters.js';
import type {
  SourceAnalysisAuthorization,
  SourceAnalysisService,
  SourceSymbolAnalysis,
} from './source-analysis.js';
import type { ProjectStructureSnapshot } from './project-structure.js';
import type { CoverageReport } from './coverage.js';
import { appendCoverageDiagnostics } from './coverage.js';

export const APPLICATION_ANALYSIS_SCHEMA_VERSION = '1.0' as const;
export type ApplicationAnalysisStatus = SourceSymbolAnalysis['status'];
export type ApplicationResolutionStatus = 'RESOLVED' | 'UNRESOLVED' | 'AMBIGUOUS';

export interface ApplicationEvidenceBase {
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  sourceLocation: ApplicationSyntaxEvidence['span'];
  evidenceKind: ApplicationSyntaxKind;
  observation: ApplicationSyntaxEvidence['observation'];
  detectionReason: string;
  limitations: string[];
}

export interface ApiRouteEvidence extends ApplicationEvidenceBase {
  evidenceKind: 'ROUTE';
  method: string;
  declaredPath: string;
  composedPath?: string;
  handler?: string;
  resolutionStatus: ApplicationResolutionStatus;
}

export interface MiddlewareEvidence extends ApplicationEvidenceBase {
  evidenceKind: 'MIDDLEWARE';
  container?: string;
  method?: string;
  routePath?: string;
  handler?: string;
  order?: number;
}

export interface RouterMountEvidence extends ApplicationEvidenceBase {
  evidenceKind: 'MOUNT';
  container?: string;
  mountPath: string;
  target: string;
  order?: number;
}

export interface ApplicationEntityEvidence extends ApplicationEvidenceBase {
  evidenceKind: 'APPLICATION' | 'ROUTER' | 'CONTROLLER' | 'SERVICE' | 'FRONTEND_COMPONENT';
  name?: string;
  container?: string;
}

export interface ApplicationAnalysisResult {
  schemaVersion: typeof APPLICATION_ANALYSIS_SCHEMA_VERSION;
  authorizationId: string;
  workspaceId: string;
  projectId: string;
  snapshotId: string;
  status: ApplicationAnalysisStatus;
  routes: ApiRouteEvidence[];
  middleware: MiddlewareEvidence[];
  controllers: ApplicationEntityEvidence[];
  services: ApplicationEntityEvidence[];
  frontendComponents: ApplicationEntityEvidence[];
  applications: ApplicationEntityEvidence[];
  routers: ApplicationEntityEvidence[];
  mounts: RouterMountEvidence[];
  routeRegistrationCount: number;
  uniqueEndpointCount: number;
  middlewareCount: number;
  controllerCount: number;
  serviceCount: number;
  frontendComponentCount: number;
  analyzedFileCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage: CoverageReport | undefined;
}

export interface ApplicationAnalysisAuthorization {
  authorizationId: string;
  entryIds: string[];
  sourceAuthorization: SourceAnalysisAuthorization;
  snapshot: ProjectStructureSnapshot;
}

function appendPrefix(prefix: string, path: string): string {
  if (prefix === '/') return path;
  if (path === '/') return prefix;
  return `${prefix.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

function baseEvidence(
  projectId: string,
  snapshotId: string,
  sourceRevision: string,
  relativeSourcePath: string,
  fact: ApplicationSyntaxEvidence,
): ApplicationEvidenceBase {
  return {
    projectId,
    snapshotId,
    sourceRevision,
    relativeSourcePath,
    sourceLocation: fact.span,
    evidenceKind: fact.kind,
    observation: fact.observation,
    detectionReason: fact.detectionReason,
    limitations: fact.limitations,
  };
}

export class ApplicationAnalysisService {
  private readonly authorizations = new Map<string, ApplicationAnalysisAuthorization>();

  public constructor(private readonly sourceAnalysis: SourceAnalysisService) {}

  public async authorize(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
  ): Promise<
    | { status: 'AUTHORIZED'; authorization: ApplicationAnalysisAuthorization }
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
    const authorization: ApplicationAnalysisAuthorization = {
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
  ): Promise<ApplicationAnalysisResult> {
    const authorization = this.authorizations.get(authorizationId);
    const base = {
      schemaVersion: APPLICATION_ANALYSIS_SCHEMA_VERSION,
      authorizationId,
      workspaceId: authorization?.sourceAuthorization.workspaceId ?? '',
      projectId: authorization?.sourceAuthorization.projectId ?? '',
      snapshotId: authorization?.sourceAuthorization.snapshotId ?? '',
      status: 'FAILED' as ApplicationAnalysisStatus,
      routes: [] as ApiRouteEvidence[],
      middleware: [] as MiddlewareEvidence[],
      controllers: [] as ApplicationEntityEvidence[],
      services: [] as ApplicationEntityEvidence[],
      frontendComponents: [] as ApplicationEntityEvidence[],
      applications: [] as ApplicationEntityEvidence[],
      routers: [] as ApplicationEntityEvidence[],
      mounts: [] as RouterMountEvidence[],
      routeRegistrationCount: 0,
      uniqueEndpointCount: 0,
      middlewareCount: 0,
      controllerCount: 0,
      serviceCount: 0,
      frontendComponentCount: 0,
      analyzedFileCount: 0,
      rejectedEntries: [] as ApplicationAnalysisResult['rejectedEntries'],
      diagnostics: [] as string[],
      limitations: [
        'Static syntax evidence only; runtime route reachability and middleware execution are not verified.',
        'Dynamic paths, computed methods and semantic framework resolution remain unsupported.',
      ],
      coverage: undefined as CoverageReport | undefined,
    };
    if (!authorization)
      return { ...base, status: 'BLOCKED', diagnostics: ['APPLICATION_AUTHORIZATION_UNKNOWN'] };
    const source = await this.sourceAnalysis.analyze(
      authorization.sourceAuthorization.authorizationId,
      entryIds,
      signal,
      undefined,
      'APPLICATION',
    );
    base.status = source.status;
    base.diagnostics.push(...source.diagnostics);
    base.rejectedEntries = source.rejectedEntries;
    base.analyzedFileCount = source.analyzedEntryCount;
    base.coverage = source.coverage;
    if (source.status === 'FAILED' || source.status === 'BLOCKED' || source.status === 'CANCELLED')
      return base;

    const allFacts: Array<{ path: string; revision: string; fact: ApplicationSyntaxEvidence }> = [];
    for (const file of source.files)
      for (const fact of file.parser.application)
        allFacts.push({ path: file.relativePath, revision: file.sha256, fact });
    const mounts = allFacts.filter(({ fact }) => fact.kind === 'MOUNT');
    const applications = new Set(
      allFacts
        .filter(({ fact }) => fact.kind === 'APPLICATION' && fact.name)
        .map(({ fact }) => fact.name as string),
    );
    const endpointKeys = new Set<string>();
    for (const { path, revision, fact } of allFacts) {
      const evidence = baseEvidence(source.projectId, source.snapshotId, revision, path, fact);
      if (fact.kind === 'ROUTE' && fact.method && fact.routePath && fact.container) {
        const directApplicationRoute = applications.has(fact.container);
        const matches = mounts.filter(
          ({ fact: mount }) => mount.kind === 'MOUNT' && mount.target === fact.container,
        );
        const mount = matches[0]?.fact;
        const composed = directApplicationRoute
          ? fact.routePath
          : matches.length === 1 && mount?.kind === 'MOUNT' && mount.mountPath
            ? appendPrefix(mount.mountPath, fact.routePath)
            : undefined;
        const resolutionStatus: ApplicationResolutionStatus = directApplicationRoute
          ? 'RESOLVED'
          : matches.length > 1
            ? 'AMBIGUOUS'
            : matches.length === 1
              ? 'RESOLVED'
              : 'UNRESOLVED';
        const route: ApiRouteEvidence = {
          ...evidence,
          evidenceKind: 'ROUTE',
          method: fact.method,
          declaredPath: fact.routePath,
          ...(composed ? { composedPath: composed } : {}),
          ...(fact.handler ? { handler: fact.handler } : {}),
          resolutionStatus,
        };
        base.routes.push(route);
        endpointKeys.add(`${route.method}:${route.composedPath ?? route.declaredPath}`);
      } else if (fact.kind === 'MIDDLEWARE') {
        base.middleware.push({
          ...evidence,
          evidenceKind: 'MIDDLEWARE',
          ...(fact.container ? { container: fact.container } : {}),
          ...(fact.method ? { method: fact.method } : {}),
          ...(fact.routePath ? { routePath: fact.routePath } : {}),
          ...(fact.handler ? { handler: fact.handler } : {}),
          ...(fact.order === undefined ? {} : { order: fact.order }),
        });
      } else if (fact.kind === 'MOUNT') {
        if (fact.mountPath && fact.target) {
          base.mounts.push({
            ...evidence,
            evidenceKind: 'MOUNT',
            mountPath: fact.mountPath,
            target: fact.target,
            ...(fact.container ? { container: fact.container } : {}),
            ...(fact.order === undefined ? {} : { order: fact.order }),
          });
        }
      } else if (
        fact.kind === 'APPLICATION' ||
        fact.kind === 'ROUTER' ||
        fact.kind === 'CONTROLLER' ||
        fact.kind === 'SERVICE' ||
        fact.kind === 'FRONTEND_COMPONENT'
      ) {
        const entity: ApplicationEntityEvidence = {
          ...evidence,
          evidenceKind: fact.kind,
          ...(fact.name ? { name: fact.name } : {}),
          ...(fact.container ? { container: fact.container } : {}),
        };
        if (fact.kind === 'APPLICATION') base.applications.push(entity);
        else if (fact.kind === 'ROUTER') base.routers.push(entity);
        else if (fact.kind === 'CONTROLLER') base.controllers.push(entity);
        else if (fact.kind === 'SERVICE') base.services.push(entity);
        else base.frontendComponents.push(entity);
      }
    }
    base.routes.sort(
      (a, b) =>
        a.relativeSourcePath.localeCompare(b.relativeSourcePath) ||
        a.sourceLocation.startOffset - b.sourceLocation.startOffset,
    );
    base.middleware.sort(
      (a, b) =>
        a.relativeSourcePath.localeCompare(b.relativeSourcePath) || (a.order ?? 0) - (b.order ?? 0),
    );
    const sortEntities = (items: ApplicationEntityEvidence[]) =>
      items.sort(
        (a, b) =>
          a.relativeSourcePath.localeCompare(b.relativeSourcePath) ||
          a.sourceLocation.startOffset - b.sourceLocation.startOffset ||
          (a.name ?? '').localeCompare(b.name ?? ''),
      );
    sortEntities(base.applications);
    sortEntities(base.routers);
    sortEntities(base.controllers);
    sortEntities(base.services);
    sortEntities(base.frontendComponents);
    base.routeRegistrationCount = base.routes.length;
    base.uniqueEndpointCount = endpointKeys.size;
    base.middlewareCount = base.middleware.length;
    base.controllerCount = base.controllers.length;
    base.serviceCount = base.services.length;
    base.frontendComponentCount = base.frontendComponents.length;
    if (base.coverage) {
      base.coverage = appendCoverageDiagnostics(
        base.coverage,
        base.routes
          .filter((route) => route.resolutionStatus !== 'RESOLVED')
          .map((route) => ({
            id: `route:${route.relativeSourcePath}:${route.sourceLocation.startOffset}`,
            category: 'UNRESOLVED_RELATIONSHIP' as const,
            code: route.resolutionStatus,
            message: 'A route or handler relationship could not be resolved uniquely.',
            relativeSourcePath: route.relativeSourcePath,
            sourceLocation: route.sourceLocation,
            nextAction: 'Review the bounded route pattern; runtime reachability is not inferred.',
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
