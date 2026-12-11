import { randomUUID } from 'node:crypto';
import type { ParserResult } from './parser-adapters.js';
import type {
  EligibleSourceManifestEntry,
  MultiBatchAuthorization,
  MultiBatchPlanInput,
  SourceAnalysisService,
  SourceSymbolAnalysis,
} from './source-analysis.js';
import type { WorkspaceSessionManager } from './workspace.js';

export type { MultiBatchPlanInput } from './source-analysis.js';

export const MULTI_BATCH_INDEXING_SCHEMA_VERSION = '1.0' as const;
export const MULTI_BATCH_INDEXING_POLICY =
  'bounded-multi-batch-v1;round-robin-domain-layer;atomic-publication;session-scoped';

export type MultiBatchJobState =
  'AUTHORIZED' | 'RUNNING' | 'COMPLETED' | 'PARTIAL' | 'CANCELLED' | 'BLOCKED' | 'FAILED';

export interface PublishedDependency {
  sourcePath: string;
  targetPath?: string;
  target: string;
  relationship: string;
  status: 'RESOLVED' | 'UNRESOLVED';
  sourceLocation: string;
}

export interface MultiBatchPublication {
  generation: number;
  snapshotId: string;
  manifestRevision: string;
  files: Array<{ relativePath: string; sha256: string; bytes: number; parser: ParserResult }>;
  dependencies: PublishedDependency[];
}

export interface MultiBatchProgress {
  schemaVersion: typeof MULTI_BATCH_INDEXING_SCHEMA_VERSION;
  policy: typeof MULTI_BATCH_INDEXING_POLICY;
  jobId: string;
  workspaceId: string;
  projectId: string;
  snapshotId: string;
  manifestRevision: string;
  state: MultiBatchJobState;
  discoveredFiles: number;
  eligibleFiles: number;
  analyzedFiles: number;
  reusedFiles: number;
  pendingFiles: number;
  failedFiles: number;
  currentBatch: number;
  totalBatches: number;
  bytesRead: number;
  queueDepth: number;
  elapsedMs: number;
  cursor: number;
  diagnostics: string[];
  limitations: string[];
  publication?: MultiBatchPublication;
}

interface Job {
  auth: MultiBatchAuthorization;
  progress: MultiBatchProgress;
  batches: EligibleSourceManifestEntry[][];
  cursor: number;
  controller: AbortController;
  cancelRequested: boolean;
  facts: Map<string, { sha256: string; bytes: number; parser: ParserResult }>;
  reusable: Map<string, { sha256: string; parser: ParserResult }>;
}

function sourceLocation(path: string, line = 1): string {
  return `${path}:${line}`;
}

function pathVariants(value: string): string[] {
  const normalized = value.replaceAll('\\', '/').replace(/^\.\//, '');
  const variants = [normalized];
  if (!/\.[cm]?[jt]sx?$/.test(normalized)) {
    variants.push(`${normalized}.ts`, `${normalized}.tsx`, `${normalized}.js`, `${normalized}.jsx`);
  }
  if (normalized.endsWith('/index')) {
    variants.push(...pathVariants(normalized.slice(0, -6)).map((item) => `${item}/index`));
  }
  return [...new Set(variants)];
}

function resolveDependency(source: string, target: string, known: Set<string>): string | undefined {
  if (!target.startsWith('.')) return undefined;
  const parts = source.split('/');
  parts.pop();
  const base = `${parts.join('/')}/${target}`.split('/');
  const clean: string[] = [];
  for (const part of base) {
    if (!part || part === '.') continue;
    if (part === '..') clean.pop();
    else clean.push(part);
  }
  return pathVariants(clean.join('/')).find((candidate) => known.has(candidate));
}

function fairBatches(
  manifest: readonly EligibleSourceManifestEntry[],
  size: number,
): EligibleSourceManifestEntry[][] {
  const groups = new Map<string, EligibleSourceManifestEntry[]>();
  for (const entry of manifest) {
    const key = `${entry.domain}\u0000${entry.layer}`;
    const group = groups.get(key) ?? [];
    group.push(entry);
    groups.set(key, group);
  }
  const queues = [...groups.values()].map((group) => [...group]);
  const ordered: EligibleSourceManifestEntry[] = [];
  while (queues.some((queue) => queue.length > 0)) {
    for (const queue of queues) {
      const entry = queue.shift();
      if (entry) ordered.push(entry);
    }
  }
  const batches: EligibleSourceManifestEntry[][] = [];
  for (let index = 0; index < ordered.length; index += size)
    batches.push(ordered.slice(index, index + size));
  return batches;
}

function digestFacts(
  analysis: SourceSymbolAnalysis,
): Map<string, { sha256: string; bytes: number; parser: ParserResult }> {
  return new Map(
    analysis.files.map((file) => [
      file.relativePath,
      { sha256: file.sha256, bytes: file.bytes, parser: file.parser },
    ]),
  );
}

export class MultiBatchIndexingService {
  private readonly jobs = new Map<string, Job>();
  private readonly published = new Map<string, MultiBatchPublication>();

  public constructor(
    private readonly manager: WorkspaceSessionManager,
    private readonly source: SourceAnalysisService,
  ) {}

  public async authorize(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    plan: MultiBatchPlanInput,
    signal?: AbortSignal,
  ): Promise<
    MultiBatchProgress | { state: 'FAILED' | 'BLOCKED' | 'CANCELLED'; diagnostics: string[] }
  > {
    const result = await this.source.authorizeMultiBatch(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      plan,
      signal,
    );
    if (result.status !== 'AUTHORIZED') return { state: result.status, diagnostics: result.errors };
    const batches = fairBatches(result.authorization.manifest, plan.batchSize);
    const jobId = randomUUID();
    const previous = this.published.get(`${workspaceId}:${projectId}`);
    const progress: MultiBatchProgress = {
      schemaVersion: MULTI_BATCH_INDEXING_SCHEMA_VERSION,
      policy: MULTI_BATCH_INDEXING_POLICY,
      jobId,
      workspaceId,
      projectId,
      snapshotId: result.authorization.snapshotId,
      manifestRevision: result.authorization.manifestRevision,
      state: 'AUTHORIZED',
      discoveredFiles: result.snapshot.entries.filter((entry) => entry.kind === 'FILE').length,
      eligibleFiles: result.authorization.manifest.length,
      analyzedFiles: 0,
      reusedFiles: 0,
      pendingFiles: result.authorization.manifest.length,
      failedFiles: 0,
      currentBatch: 0,
      totalBatches: batches.length,
      bytesRead: 0,
      queueDepth: 0,
      elapsedMs: 0,
      cursor: 0,
      diagnostics: [],
      limitations: [
        'Static syntax evidence only; imports do not prove runtime calls.',
        'Jobs are session-scoped and are not restored after restart.',
        ...(previous
          ? ['A prior publication exists but is replaced only after atomic validation.']
          : []),
      ],
    };
    this.jobs.set(jobId, {
      auth: result.authorization,
      progress,
      batches,
      cursor: 0,
      controller: new AbortController(),
      cancelRequested: false,
      facts: new Map(),
      reusable: new Map(
        (previous?.files ?? []).map((file) => [
          file.relativePath,
          { sha256: file.sha256, parser: file.parser },
        ]),
      ),
    });
    return progress;
  }

  public start(jobId: string): MultiBatchProgress {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('MULTI_BATCH_JOB_NOT_FOUND');
    if (job.progress.state === 'AUTHORIZED' || job.progress.state === 'PARTIAL') void this.run(job);
    return job.progress;
  }

  public getStatus(jobId: string): MultiBatchProgress | undefined {
    return this.jobs.get(jobId)?.progress;
  }

  public resume(jobId: string): MultiBatchProgress {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('MULTI_BATCH_JOB_NOT_FOUND');
    if (job.progress.state !== 'CANCELLED' && job.progress.state !== 'PARTIAL') return job.progress;
    const permission = this.manager.authorize(
      job.auth.grantId,
      job.auth.sessionId,
      job.auth.workspaceId,
      job.auth.projectId,
      'READ_SOURCE',
    );
    if (!permission.allowed) {
      job.progress.state = 'BLOCKED';
      job.progress.diagnostics.push(`ACCESS_REVOKED:${permission.code}`);
      return job.progress;
    }
    job.cancelRequested = false;
    job.controller = new AbortController();
    void this.run(job);
    return job.progress;
  }

  public cancel(jobId: string): MultiBatchProgress {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('MULTI_BATCH_JOB_NOT_FOUND');
    job.cancelRequested = true;
    job.controller.abort();
    return job.progress;
  }

  public revoke(jobId: string): MultiBatchProgress {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error('MULTI_BATCH_JOB_NOT_FOUND');
    job.cancelRequested = true;
    job.controller.abort();
    job.progress.state = 'BLOCKED';
    job.progress.diagnostics.push('ACCESS_REVOKED');
    return job.progress;
  }

  public getPublication(workspaceId: string, projectId: string): MultiBatchPublication | undefined {
    return this.published.get(`${workspaceId}:${projectId}`);
  }

  private async run(job: Job): Promise<void> {
    const started = Date.now();
    job.progress.state = 'RUNNING';
    try {
      while (job.cursor < job.batches.length) {
        if (job.cancelRequested || job.controller.signal.aborted) {
          job.progress.state = 'CANCELLED';
          job.progress.diagnostics.push('CANCELLED');
          return;
        }
        if (Date.now() - started >= job.auth.plan.maxDurationMs) {
          job.progress.state = 'PARTIAL';
          job.progress.diagnostics.push('JOB_DEADLINE');
          return;
        }
        const permission = this.manager.authorize(
          job.auth.grantId,
          job.auth.sessionId,
          job.auth.workspaceId,
          job.auth.projectId,
          'READ_SOURCE',
        );
        if (!permission.allowed) {
          job.progress.state = 'BLOCKED';
          job.progress.diagnostics.push(`ACCESS_REVOKED:${permission.code}`);
          return;
        }
        const batch = job.batches[job.cursor];
        if (!batch) throw new Error('MULTI_BATCH_CURSOR_INVALID');
        const analysis = await this.source.analyze(
          job.auth.authorizationId,
          batch.map((entry) => entry.entryId),
          job.controller.signal,
          job.reusable,
          'INCREMENTAL_KNOWLEDGE',
        );
        if (analysis.status === 'CANCELLED') {
          job.progress.state = 'CANCELLED';
          job.progress.diagnostics.push(...analysis.diagnostics);
          return;
        }
        if (analysis.status === 'BLOCKED') {
          job.progress.state = 'BLOCKED';
          job.progress.diagnostics.push(...analysis.diagnostics);
          return;
        }
        if (analysis.status !== 'COMPLETED') {
          job.progress.state = 'PARTIAL';
          job.progress.diagnostics.push(...analysis.diagnostics);
          return;
        }
        const nextFacts = digestFacts(analysis);
        for (const [path, fact] of nextFacts) {
          if (job.reusable.get(path)?.sha256 === fact.sha256) job.progress.reusedFiles += 1;
          job.facts.set(path, fact);
          job.progress.bytesRead += fact.bytes;
        }
        job.progress.analyzedFiles = job.facts.size;
        job.progress.pendingFiles = job.progress.eligibleFiles - job.progress.analyzedFiles;
        job.cursor += 1;
        job.progress.currentBatch = job.cursor;
        job.progress.cursor = job.cursor * job.auth.plan.batchSize;
        job.progress.elapsedMs = Date.now() - started;
      }
      const publication = this.buildPublication(job);
      job.progress.publication = publication;
      job.progress.state = 'COMPLETED';
      this.published.set(`${job.auth.workspaceId}:${job.auth.projectId}`, publication);
    } catch (error) {
      job.progress.state = 'FAILED';
      job.progress.diagnostics.push(error instanceof Error ? error.message : 'MULTI_BATCH_FAILED');
    } finally {
      job.progress.elapsedMs = Date.now() - started;
    }
  }

  private buildPublication(job: Job): MultiBatchPublication {
    const files = [...job.facts.entries()].map(([relativePath, fact]) => ({
      relativePath,
      ...fact,
    }));
    const known = new Set(files.map((file) => file.relativePath));
    const dependencies: PublishedDependency[] = [];
    for (const file of files)
      for (const dependency of file.parser.dependencies) {
        const targetPath = resolveDependency(file.relativePath, dependency.target, known);
        dependencies.push({
          sourcePath: file.relativePath,
          ...(targetPath ? { targetPath } : {}),
          target: dependency.target,
          relationship: dependency.kind,
          status: targetPath ? 'RESOLVED' : 'UNRESOLVED',
          sourceLocation: sourceLocation(file.relativePath, dependency.span.startLine),
        });
      }
    const generation =
      (this.published.get(`${job.auth.workspaceId}:${job.auth.projectId}`)?.generation ?? 0) + 1;
    return {
      generation,
      snapshotId: job.auth.snapshotId,
      manifestRevision: job.auth.manifestRevision,
      files,
      dependencies,
    };
  }
}
