import type { ParserResult } from './parser-adapters.js';
import type { ProjectStructureSnapshot } from './project-structure.js';
import type { SourceAnalysisService, SourceSymbolAnalysis } from './source-analysis.js';
import type { WorkspaceSessionManager } from './workspace.js';

export const INCREMENTAL_KNOWLEDGE_SCHEMA_VERSION = '1.0' as const;
const MAX_CACHED_PROJECTS = 8;
const MAX_CACHED_FILES = 32;
const MAX_CACHED_BYTES = MAX_CACHED_PROJECTS * 512 * 1024;
const MAX_PENDING_REFRESHES = 4;
const CACHE_POLICY =
  'source-read-only-v1;max-files=32;max-file-bytes=131072;max-total-bytes=524288';

interface CachedFile {
  relativePath: string;
  sha256: string;
  bytes: number;
  parser: ParserResult;
}

interface CachedKnowledge {
  workspaceId: string;
  projectId: string;
  snapshotId: string;
  parserVersion: string;
  policy: string;
  files: Map<string, CachedFile>;
  updatedAt: string;
}

interface InFlightUpdate {
  controller: AbortController;
  promise: Promise<KnowledgeUpdateSummary>;
}

interface RefreshJob {
  key: string;
  grantId: string;
  sessionId: string;
  workspaceId: string;
  projectId: string;
  controller: AbortController;
  promise: Promise<KnowledgeUpdateSummary>;
  resolve: (summary: KnowledgeUpdateSummary) => void;
}

export type KnowledgeUpdateState =
  | 'CURRENT'
  | 'STALE'
  | 'UPDATING'
  | 'PARTIAL'
  | 'FAILED'
  | 'CANCELLED'
  | 'PERMISSION_DENIED'
  | 'NOT_ANALYZED';

export interface KnowledgeUpdateSummary {
  schemaVersion: typeof INCREMENTAL_KNOWLEDGE_SCHEMA_VERSION;
  workspaceId: string;
  projectId: string;
  state: KnowledgeUpdateState;
  previousSnapshotId?: string;
  currentSnapshotId?: string;
  acquiredFiles: number;
  reusedFiles: number;
  reparsedFiles: number;
  addedFiles: number;
  changedFiles: number;
  confirmedRemovedFiles: number;
  unknownFiles: number;
  invalidatedFacts: number;
  publishedFiles: number;
  cacheEntries: number;
  cacheLimit: number;
  cacheBytes: number;
  cacheByteLimit: number;
  cachedProjects: number;
  cachedProjectLimit: number;
  queuedRefreshes: number;
  parserVersion: string;
  policy: string;
  diagnostics: string[];
  limitations: string[];
  changeDetails: Array<{
    relativePath: string;
    classification:
      'BASELINE' | 'ADDED' | 'CHANGED' | 'UNCHANGED' | 'CONFIRMED_REMOVED' | 'UNKNOWN_NOT_OBSERVED';
    processing: 'REPARSED' | 'REUSED' | 'NOT_OBSERVED';
    reason: string;
  }>;
}

function filesByPath(analysis: SourceSymbolAnalysis): Map<string, CachedFile> {
  return new Map(
    analysis.files.map((file) => [
      file.relativePath,
      {
        relativePath: file.relativePath,
        sha256: file.sha256,
        bytes: file.bytes,
        parser: file.parser,
      },
    ]),
  );
}

function sourceFiles(snapshot: ProjectStructureSnapshot): string[] {
  return snapshot.entries
    .filter((entry) => entry.kind === 'FILE' && /\.(?:js|jsx|ts|tsx)$/.test(entry.relativePath))
    .map((entry) => entry.relativePath)
    .slice(0, MAX_CACHED_FILES);
}

export class IncrementalKnowledgeService {
  private readonly cache = new Map<string, CachedKnowledge>();
  private readonly inFlight = new Map<string, InFlightUpdate>();
  private readonly refreshQueue: RefreshJob[] = [];
  private activeRefreshes = 0;

  public constructor(
    private readonly manager: WorkspaceSessionManager,
    private readonly source: SourceAnalysisService,
    private readonly parserVersion = 'parser-capability-registry-v1',
  ) {}

  public getStatus(workspaceId: string, projectId: string): KnowledgeUpdateSummary {
    const cached = this.touch(this.key(workspaceId, projectId));
    return {
      schemaVersion: INCREMENTAL_KNOWLEDGE_SCHEMA_VERSION,
      workspaceId,
      projectId,
      state: cached ? 'CURRENT' : 'NOT_ANALYZED',
      ...(cached ? { currentSnapshotId: cached.snapshotId } : {}),
      acquiredFiles: 0,
      reusedFiles: cached?.files.size ?? 0,
      reparsedFiles: 0,
      addedFiles: 0,
      changedFiles: 0,
      confirmedRemovedFiles: 0,
      unknownFiles: 0,
      invalidatedFacts: 0,
      publishedFiles: cached?.files.size ?? 0,
      cacheEntries: cached?.files.size ?? 0,
      cacheLimit: MAX_CACHED_FILES,
      cacheBytes: this.totalCacheBytes(),
      cacheByteLimit: MAX_CACHED_BYTES,
      cachedProjects: this.cache.size,
      cachedProjectLimit: MAX_CACHED_PROJECTS,
      queuedRefreshes: this.refreshQueue.length,
      parserVersion: this.parserVersion,
      policy: CACHE_POLICY,
      diagnostics: [],
      limitations: [
        'Knowledge is session-scoped and is not restored after restart.',
        'Automatic monitoring is deferred; use the explicit authorized refresh action.',
      ],
      changeDetails: [],
    };
  }

  public update(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
  ): Promise<KnowledgeUpdateSummary> {
    const key = this.key(workspaceId, projectId);
    const existing = this.inFlight.get(key);
    if (existing) return existing.promise;
    const controller = new AbortController();
    const onAbort = (): void => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    if (signal?.aborted) controller.abort();
    const previous = this.cache.get(key);
    let resolveJob!: (summary: KnowledgeUpdateSummary) => void;
    const promise = new Promise<KnowledgeUpdateSummary>((resolve) => {
      resolveJob = resolve;
    });
    const job: RefreshJob = {
      key,
      grantId,
      sessionId,
      workspaceId,
      projectId,
      controller,
      promise,
      resolve: resolveJob,
    };
    this.inFlight.set(key, { controller, promise });
    if (this.activeRefreshes === 0) this.startRefresh(job);
    else if (this.refreshQueue.length < MAX_PENDING_REFRESHES) this.refreshQueue.push(job);
    else {
      this.inFlight.delete(key);
      signal?.removeEventListener('abort', onAbort);
      resolveJob({
        ...this.emptySummary(workspaceId, projectId, previous),
        state: 'FAILED',
        diagnostics: ['REFRESH_QUEUE_FULL'],
        limitations: ['Refresh scheduling is bounded; retry after an active refresh completes.'],
      });
    }
    void promise.finally(() => signal?.removeEventListener('abort', onAbort));
    return promise;
  }

  private startRefresh(job: RefreshJob): void {
    this.activeRefreshes += 1;
    void this.performUpdate(job)
      .then(job.resolve)
      .catch((error: unknown) =>
        job.resolve({
          ...this.emptySummary(job.workspaceId, job.projectId, this.cache.get(job.key)),
          state: 'FAILED',
          diagnostics: [error instanceof Error ? error.message : 'REFRESH_FAILED'],
        }),
      )
      .finally(() => {
        this.activeRefreshes -= 1;
        if (this.inFlight.get(job.key)?.promise === job.promise) this.inFlight.delete(job.key);
        const next = this.refreshQueue.shift();
        if (next) this.startRefresh(next);
      });
  }

  private async performUpdate(job: RefreshJob): Promise<KnowledgeUpdateSummary> {
    const { controller, grantId, sessionId, workspaceId, projectId } = job;
    const key = job.key;
    const previous = this.touch(key);
    const base = this.emptySummary(workspaceId, projectId, previous);
    if (controller.signal.aborted) {
      return { ...base, state: 'CANCELLED', diagnostics: ['CANCELLED'] };
    }
    const authorized = await this.source.authorize(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      controller.signal,
    );
    if (authorized.status !== 'AUTHORIZED') {
      return {
        ...base,
        state:
          authorized.status === 'CANCELLED'
            ? 'CANCELLED'
            : authorized.errors.some((error) => error.includes('UNAUTHORIZED'))
              ? 'PERMISSION_DENIED'
              : 'FAILED',
        diagnostics: authorized.errors,
        unknownFiles: previous ? previous.files.size : 0,
      };
    }
    const snapshot = authorized.snapshot;
    const paths = sourceFiles(snapshot);
    const current = new Set(paths);
    const previousPaths = new Set(previous?.files.keys() ?? []);
    const addedFiles = paths.filter((path) => !previousPaths.has(path)).length;
    const confirmedRemovedFiles =
      snapshot.status === 'COMPLETED'
        ? [...previousPaths].filter((path) => !current.has(path)).length
        : 0;
    const unknownFiles = snapshot.status === 'COMPLETED' ? 0 : paths.length;
    const reusable =
      previous && previous.parserVersion === this.parserVersion && previous.policy === CACHE_POLICY
        ? new Map(
            [...previous.files].map(([path, file]) => [
              path,
              { sha256: file.sha256, parser: file.parser },
            ]),
          )
        : undefined;
    const analysis = await this.source.analyze(
      authorized.authorization.authorizationId,
      authorized.authorization.entryIds.filter((entryId) =>
        paths.some((path) => entryId.endsWith(`:${path}`)),
      ),
      controller.signal,
      reusable,
      'INCREMENTAL_KNOWLEDGE',
    );
    const resultFiles = filesByPath(analysis);
    const reusedFiles = [...resultFiles].filter(
      ([path, file]) => reusable?.get(path)?.sha256 === file.sha256,
    ).length;
    const changedFiles = [...resultFiles].filter(
      ([path, file]) =>
        previous?.files.has(path) && previous.files.get(path)?.sha256 !== file.sha256,
    ).length;
    const reparsedFiles = Math.max(0, resultFiles.size - reusedFiles);
    const changeDetails: KnowledgeUpdateSummary['changeDetails'] = [];
    for (const [path, file] of resultFiles) {
      const prior = previous?.files.get(path);
      changeDetails.push({
        relativePath: path,
        classification: !previous
          ? 'BASELINE'
          : !prior
            ? 'ADDED'
            : prior.sha256 === file.sha256
              ? 'UNCHANGED'
              : 'CHANGED',
        processing: reusable?.get(path)?.sha256 === file.sha256 ? 'REUSED' : 'REPARSED',
        reason: !previous
          ? 'Initial bounded analysis established the baseline.'
          : !prior
            ? 'File is present in the current complete eligible set but not the previous cache.'
            : prior.sha256 === file.sha256
              ? 'Current authorized content digest matches the cached fact.'
              : 'Current authorized content digest differs from the cached fact.',
      });
    }
    if (previous && snapshot.status === 'COMPLETED') {
      for (const path of previous.files.keys()) {
        if (!resultFiles.has(path) && !current.has(path)) {
          changeDetails.push({
            relativePath: path,
            classification: 'CONFIRMED_REMOVED',
            processing: 'NOT_OBSERVED',
            reason: 'Complete structure enumeration confirmed the file is absent.',
          });
        }
      }
    } else if (previous && snapshot.status !== 'COMPLETED') {
      for (const path of previous.files.keys()) {
        if (!resultFiles.has(path) && !current.has(path)) {
          changeDetails.push({
            relativePath: path,
            classification: 'UNKNOWN_NOT_OBSERVED',
            processing: 'NOT_OBSERVED',
            reason: 'The structure scan was incomplete; absence was not established.',
          });
        }
      }
    }
    const summary: KnowledgeUpdateSummary = {
      ...base,
      state:
        analysis.status === 'CANCELLED'
          ? 'CANCELLED'
          : analysis.status === 'COMPLETED'
            ? 'CURRENT'
            : 'PARTIAL',
      currentSnapshotId: snapshot.snapshotId,
      acquiredFiles: resultFiles.size,
      reusedFiles,
      reparsedFiles,
      addedFiles,
      changedFiles,
      confirmedRemovedFiles,
      unknownFiles,
      invalidatedFacts: previous ? changedFiles + confirmedRemovedFiles + addedFiles : 0,
      publishedFiles:
        analysis.status === 'COMPLETED' ? resultFiles.size : (previous?.files.size ?? 0),
      cacheEntries:
        analysis.status === 'COMPLETED' ? resultFiles.size : (previous?.files.size ?? 0),
      cacheBytes: this.totalCacheBytes(),
      cacheByteLimit: MAX_CACHED_BYTES,
      cachedProjects: this.cache.size,
      cachedProjectLimit: MAX_CACHED_PROJECTS,
      queuedRefreshes: this.refreshQueue.length,
      diagnostics: analysis.diagnostics,
      limitations: [
        'Static syntax facts only; runtime behavior and business meaning are not verified.',
        ...(snapshot.status === 'PARTIAL'
          ? ['The structure scan was incomplete; deletions are unknown and were not published.']
          : []),
      ],
      changeDetails: changeDetails.slice(0, MAX_CACHED_FILES),
    };
    if (analysis.status === 'COMPLETED' && snapshot.status === 'COMPLETED') {
      this.cache.set(key, {
        workspaceId,
        projectId,
        snapshotId: snapshot.snapshotId,
        parserVersion: this.parserVersion,
        policy: CACHE_POLICY,
        files: resultFiles,
        updatedAt: new Date().toISOString(),
      });
      this.evictIfNeeded(key);
    }
    return summary;
  }

  public invalidate(workspaceId: string, projectId: string): void {
    const key = this.key(workspaceId, projectId);
    this.cache.delete(key);
    this.inFlight.get(key)?.controller.abort();
  }

  private key(workspaceId: string, projectId: string): string {
    return `${workspaceId}:${projectId}`;
  }

  private emptySummary(
    workspaceId: string,
    projectId: string,
    previous?: CachedKnowledge,
  ): KnowledgeUpdateSummary {
    return {
      ...this.getStatus(workspaceId, projectId),
      state: 'UPDATING',
      ...(previous ? { previousSnapshotId: previous.snapshotId } : {}),
      reusedFiles: 0,
      publishedFiles: previous?.files.size ?? 0,
      cacheEntries: previous?.files.size ?? 0,
      cacheBytes: this.totalCacheBytes(),
      cacheByteLimit: MAX_CACHED_BYTES,
      cachedProjects: this.cache.size,
      cachedProjectLimit: MAX_CACHED_PROJECTS,
      queuedRefreshes: this.refreshQueue.length,
    };
  }

  private evictIfNeeded(protectedKey: string): void {
    while (this.cache.size > MAX_CACHED_PROJECTS || this.totalCacheBytes() > MAX_CACHED_BYTES) {
      const candidate = [...this.cache.entries()]
        .filter(([key]) => key !== protectedKey)
        .sort(([, left], [, right]) => left.updatedAt.localeCompare(right.updatedAt))[0]?.[0];
      if (!candidate) break;
      this.cache.delete(candidate);
    }
  }

  private touch(key: string): CachedKnowledge | undefined {
    const cached = this.cache.get(key);
    if (!cached) return undefined;
    const touched = { ...cached, updatedAt: new Date().toISOString() };
    this.cache.set(key, touched);
    return touched;
  }

  private totalCacheBytes(): number {
    return [...this.cache.values()].reduce(
      (total, knowledge) =>
        total + [...knowledge.files.values()].reduce((bytes, file) => bytes + file.bytes, 0),
      0,
    );
  }
}
