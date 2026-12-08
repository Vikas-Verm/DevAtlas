import type { ParserResult } from './parser-adapters.js';
import type { ProjectStructureSnapshot } from './project-structure.js';
import type { SourceAnalysisService, SourceSymbolAnalysis } from './source-analysis.js';
import type { WorkspaceSessionManager } from './workspace.js';

export const INCREMENTAL_KNOWLEDGE_SCHEMA_VERSION = '1.0' as const;
const MAX_CACHED_PROJECTS = 8;
const MAX_CACHED_FILES = 32;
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
  private readonly inFlight = new Map<string, AbortController>();

  public constructor(
    private readonly manager: WorkspaceSessionManager,
    private readonly source: SourceAnalysisService,
    private readonly parserVersion = 'parser-capability-registry-v1',
  ) {}

  public getStatus(workspaceId: string, projectId: string): KnowledgeUpdateSummary {
    const cached = this.cache.get(this.key(workspaceId, projectId));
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

  public async update(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
  ): Promise<KnowledgeUpdateSummary> {
    const key = this.key(workspaceId, projectId);
    this.inFlight.get(key)?.abort();
    const controller = new AbortController();
    const onAbort = (): void => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    this.inFlight.set(key, controller);
    const previous = this.cache.get(key);
    const base = this.emptySummary(workspaceId, projectId, previous);
    try {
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
        previous &&
        previous.parserVersion === this.parserVersion &&
        previous.policy === CACHE_POLICY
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
    } finally {
      signal?.removeEventListener('abort', onAbort);
      if (this.inFlight.get(key) === controller) this.inFlight.delete(key);
    }
  }

  public invalidate(workspaceId: string, projectId: string): void {
    this.cache.delete(this.key(workspaceId, projectId));
    this.inFlight.get(this.key(workspaceId, projectId))?.abort();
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
    };
  }

  private evictIfNeeded(protectedKey: string): void {
    while (this.cache.size > MAX_CACHED_PROJECTS) {
      const first = this.cache.keys().next().value as string | undefined;
      if (!first || first === protectedKey) break;
      this.cache.delete(first);
    }
  }
}
