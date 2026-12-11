import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import type { WorkspaceSessionManager } from './workspace.js';
import type { ProjectStructureService, ProjectStructureSnapshot } from './project-structure.js';
import { acquireNativeSource, type NativeSourceResult } from './native-secure-fs.js';
import {
  ParserCapabilityRegistry,
  type ParserLimits,
  type ParserResult,
} from './parser-adapters.js';
import { buildCoverageReport, type CoverageAnalysisKind, type CoverageReport } from './coverage.js';

export const SOURCE_ANALYSIS_SCHEMA_VERSION = '1.0' as const;
export const SOURCE_ANALYSIS_POLICY =
  'descriptor-relative-native-v1;extensions=js,jsx,ts,tsx;max-files=32;max-file-bytes=131072;max-total-bytes=524288';
const SOURCE_ANALYSIS_MAX_FILES = 32;
const ALLOWED_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx']);

export interface SourceAnalysisAuthorization {
  authorizationId: string;
  sessionId: string;
  workspaceId: string;
  projectId: string;
  grantId: string;
  snapshotId: string;
  expiresAt: number;
  entryIds: string[];
}

export const MULTI_BATCH_PLAN_SCHEMA_VERSION = '1.0' as const;
export const MULTI_BATCH_POLICY =
  'bounded-multi-batch-v1;batch-files=32;max-files=512;max-batches=64;max-total-bytes=8388608;max-duration-ms=120000';
export const MAX_MULTI_BATCH_FILES = 512;
export const MAX_MULTI_BATCH_BATCHES = 64;
export const MAX_MULTI_BATCH_TOTAL_BYTES = 8 * 1024 * 1024;
export const MAX_MULTI_BATCH_DURATION_MS = 120_000;

export interface MultiBatchPlanInput {
  batchSize: number;
  maxFiles: number;
  maxBatches: number;
  maxTotalBytes: number;
  maxDurationMs: number;
}

export interface EligibleSourceManifestEntry {
  entryId: string;
  relativePath: string;
  extension: '.js' | '.jsx' | '.ts' | '.tsx';
  ordinal: number;
  domain: string;
  layer: string;
  device?: number;
  inode?: number;
}

export interface MultiBatchAuthorization {
  schemaVersion: typeof MULTI_BATCH_PLAN_SCHEMA_VERSION;
  authorizationId: string;
  sessionId: string;
  workspaceId: string;
  projectId: string;
  grantId: string;
  snapshotId: string;
  manifestRevision: string;
  expiresAt: number;
  plan: MultiBatchPlanInput;
  manifest: EligibleSourceManifestEntry[];
}

export interface SourceSymbolAnalysis {
  schemaVersion: typeof SOURCE_ANALYSIS_SCHEMA_VERSION;
  authorizationId: string;
  workspaceId: string;
  projectId: string;
  snapshotId: string;
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'BLOCKED';
  files: Array<{
    entryId: string;
    relativePath: string;
    sha256: string;
    bytes: number;
    parser: ParserResult;
  }>;
  analyzedEntryCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage?: CoverageReport;
}

export interface SourceAnalysisLimits extends ParserLimits {
  maxOverallBytes: number;
  maxOutputBytes: number;
}

const DEFAULT_SOURCE_ANALYSIS_LIMITS: SourceAnalysisLimits = {
  maxSourceBytes: 128 * 1024,
  maxAggregateSourceBytes: 512 * 1024,
  maxFiles: SOURCE_ANALYSIS_MAX_FILES,
  maxAstNodes: 10_000,
  maxDiagnostics: 32,
  deadlineMs: 2_000,
  maxConcurrent: 1,
  maxOverallBytes: 512 * 1024,
  maxOutputBytes: 512 * 1024,
};

async function parseWithBoundedWorker(
  parser: ParserCapabilityRegistry,
  input: Parameters<ParserCapabilityRegistry['parse']>[0],
  limits: ParserLimits,
  signal: AbortSignal | undefined,
): Promise<ParserResult> {
  const workerUrl = new URL('./parser-worker.js', import.meta.url);
  const parserModuleUrl = new URL('./parser-adapters.js', import.meta.url);
  if (!existsSync(fileURLToPath(workerUrl)) || !existsSync(fileURLToPath(parserModuleUrl)))
    return parser.parse(input, limits, signal);
  return new Promise<ParserResult>((resolve, reject) => {
    const worker = new Worker(workerUrl);
    let settled = false;
    const finish = (callback: () => void): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
      void worker.terminate();
      callback();
    };
    const cancel = (): void => {
      finish(() =>
        resolve({
          schemaVersion: '1.0',
          projectId: input.projectId,
          relativePath: input.relativePath,
          snapshotId: input.snapshotId,
          language:
            input.language === 'JavaScript' || input.language === 'TypeScript'
              ? input.language
              : 'UNKNOWN',
          status: 'CANCELLED',
          symbols: [],
          dependencies: [],
          application: [],
          boundaries: [],
          configuration: [],
          businessRules: [],
          unsupportedPatterns: [],
          diagnostics: ['CANCELLED'],
          limitations: ['Parser worker terminated after cancellation.'],
          limits,
        }),
      );
    };
    const timeout = setTimeout(() => {
      finish(() =>
        resolve({
          schemaVersion: '1.0',
          projectId: input.projectId,
          relativePath: input.relativePath,
          snapshotId: input.snapshotId,
          language:
            input.language === 'JavaScript' || input.language === 'TypeScript'
              ? input.language
              : 'UNKNOWN',
          status: 'PARTIAL',
          symbols: [],
          dependencies: [],
          application: [],
          boundaries: [],
          configuration: [],
          businessRules: [],
          unsupportedPatterns: [],
          diagnostics: ['PARSER_WORKER_TIMEOUT'],
          limitations: ['Parser worker terminated at the bounded deadline.'],
          limits,
        }),
      );
    }, limits.deadlineMs);
    worker.once('error', (error) => finish(() => reject(error)));
    worker.on('message', (message: { ok: boolean; result?: ParserResult; error?: string }) => {
      if (!message.ok || !message.result) {
        finish(() => reject(new Error(message.error ?? 'PARSER_WORKER_FAILED')));
        return;
      }
      finish(() => resolve(message.result!));
    });
    signal?.addEventListener('abort', cancel, { once: true });
    worker.postMessage({ input, limits });
  });
}

function extension(relativePath: string): string {
  const dot = relativePath.lastIndexOf('.');
  return dot < 0 ? '' : relativePath.slice(dot);
}

function language(relativePath: string): 'JavaScript' | 'TypeScript' | undefined {
  const value = extension(relativePath);
  if (value === '.js' || value === '.jsx') return 'JavaScript';
  if (value === '.ts' || value === '.tsx') return 'TypeScript';
  return undefined;
}

function entryId(projectId: string, relativePath: string): string {
  return `${projectId}:${relativePath}`;
}

function manifestDomain(relativePath: string): string {
  const parts = relativePath.split('/');
  return parts.length > 1 && parts[1] ? parts[1] : 'root';
}

function manifestLayer(relativePath: string): string {
  const value = relativePath.toLocaleLowerCase();
  if (value.includes('/middleware/') || value.includes('/middlewares/')) return 'Middleware';
  if (value.includes('/controller') || value.includes('/controllers/')) return 'Controllers';
  if (value.includes('/service') || value.includes('/services/')) return 'Services';
  if (value.includes('/model') || value.includes('/models/')) return 'Models';
  if (value.includes('/route') || value.includes('/routes/')) return 'Routes';
  if (value.includes('/util') || value.includes('/utils/')) return 'Utilities';
  if (value.includes('/helper') || value.includes('/helpers/')) return 'Helpers';
  if (value.includes('/config') || value.includes('/configuration/')) return 'Configuration';
  return 'Other';
}

function manifestRevision(entries: readonly EligibleSourceManifestEntry[]): string {
  return createHash('sha256')
    .update(
      JSON.stringify(
        entries.map(
          ({ entryId, relativePath, extension, ordinal, domain, layer, device, inode }) => ({
            entryId,
            relativePath,
            extension,
            ordinal,
            domain,
            layer,
            device,
            inode,
          }),
        ),
      ),
    )
    .digest('hex');
}

function validateMultiBatchPlan(plan: MultiBatchPlanInput): string | undefined {
  if (
    !Number.isInteger(plan.batchSize) ||
    plan.batchSize < 1 ||
    plan.batchSize > SOURCE_ANALYSIS_MAX_FILES
  )
    return 'INVALID_BATCH_SIZE';
  if (
    !Number.isInteger(plan.maxFiles) ||
    plan.maxFiles < 1 ||
    plan.maxFiles > MAX_MULTI_BATCH_FILES
  )
    return 'INVALID_MAX_FILES';
  if (
    !Number.isInteger(plan.maxBatches) ||
    plan.maxBatches < 1 ||
    plan.maxBatches > MAX_MULTI_BATCH_BATCHES
  )
    return 'INVALID_MAX_BATCHES';
  if (
    !Number.isInteger(plan.maxTotalBytes) ||
    plan.maxTotalBytes < 1 ||
    plan.maxTotalBytes > MAX_MULTI_BATCH_TOTAL_BYTES
  )
    return 'INVALID_MAX_TOTAL_BYTES';
  if (
    !Number.isInteger(plan.maxDurationMs) ||
    plan.maxDurationMs < 1 ||
    plan.maxDurationMs > MAX_MULTI_BATCH_DURATION_MS
  )
    return 'INVALID_MAX_DURATION';
  if (Math.ceil(plan.maxFiles / plan.batchSize) > plan.maxBatches)
    return 'PLAN_BATCH_LIMIT_TOO_SMALL';
  return undefined;
}

export class SourceAnalysisService {
  private readonly authorizations = new Map<string, SourceAnalysisAuthorization>();
  private readonly snapshots = new Map<string, ProjectStructureSnapshot>();
  private readonly parser = new ParserCapabilityRegistry();

  public constructor(
    private readonly manager: WorkspaceSessionManager,
    private readonly structures: ProjectStructureService,
    private readonly limits: SourceAnalysisLimits = DEFAULT_SOURCE_ANALYSIS_LIMITS,
  ) {}

  public async authorize(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
  ): Promise<
    | {
        status: 'AUTHORIZED';
        authorization: SourceAnalysisAuthorization;
        snapshot: ProjectStructureSnapshot;
      }
    | { status: 'BLOCKED' | 'FAILED' | 'CANCELLED'; errors: string[] }
  > {
    const permission = this.manager.authorize(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      'READ_SOURCE',
    );
    if (!permission.allowed)
      return { status: 'FAILED', errors: [`UNAUTHORIZED:${permission.code}`] };
    const snapshot = await this.structures.discover(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      signal,
      8,
    );
    if (snapshot.status === 'CANCELLED') return { status: 'CANCELLED', errors: snapshot.errors };
    if (snapshot.status === 'FAILED') return { status: 'FAILED', errors: snapshot.errors };
    const entryIds = snapshot.entries
      .filter(
        (entry) => entry.kind === 'FILE' && ALLOWED_EXTENSIONS.has(extension(entry.relativePath)),
      )
      .map((entry) => entry.entryId)
      .slice(0, SOURCE_ANALYSIS_MAX_FILES);
    const authorization: SourceAnalysisAuthorization = {
      authorizationId: randomUUID(),
      sessionId,
      workspaceId,
      projectId,
      grantId,
      snapshotId: snapshot.observationId,
      expiresAt: Date.now() + this.limits.deadlineMs,
      entryIds,
    };
    this.authorizations.set(authorization.authorizationId, authorization);
    this.snapshots.set(authorization.authorizationId, snapshot);
    return { status: 'AUTHORIZED', authorization, snapshot };
  }

  public async authorizeMultiBatch(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    plan: MultiBatchPlanInput,
    signal?: AbortSignal,
  ): Promise<
    | {
        status: 'AUTHORIZED';
        authorization: MultiBatchAuthorization;
        snapshot: ProjectStructureSnapshot;
      }
    | { status: 'BLOCKED' | 'FAILED' | 'CANCELLED'; errors: string[] }
  > {
    const invalidPlan = validateMultiBatchPlan(plan);
    if (invalidPlan) return { status: 'FAILED', errors: [invalidPlan] };
    const permission = this.manager.authorize(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      'READ_SOURCE',
    );
    if (!permission.allowed)
      return { status: 'FAILED', errors: [`UNAUTHORIZED:${permission.code}`] };
    const snapshot = await this.structures.discover(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      signal,
      8,
    );
    if (snapshot.status === 'CANCELLED') return { status: 'CANCELLED', errors: snapshot.errors };
    if (snapshot.status === 'FAILED') return { status: 'FAILED', errors: snapshot.errors };
    const manifest = snapshot.entries
      .filter(
        (entry): entry is typeof entry & { extension: '.js' | '.jsx' | '.ts' | '.tsx' } =>
          entry.kind === 'FILE' && ALLOWED_EXTENSIONS.has(extension(entry.relativePath)),
      )
      .sort((left, right) => left.relativePath.localeCompare(right.relativePath))
      .slice(0, plan.maxFiles)
      .map((entry, ordinal) => ({
        entryId: entry.entryId,
        relativePath: entry.relativePath,
        extension: extension(entry.relativePath) as '.js' | '.jsx' | '.ts' | '.tsx',
        ordinal,
        domain: manifestDomain(entry.relativePath),
        layer: manifestLayer(entry.relativePath),
        ...(entry.device !== undefined ? { device: entry.device } : {}),
        ...(entry.inode !== undefined ? { inode: entry.inode } : {}),
      }));
    const requiredBatches = Math.ceil(manifest.length / plan.batchSize);
    if (requiredBatches > plan.maxBatches) {
      return { status: 'FAILED', errors: ['PLAN_CANNOT_COVER_AUTHORIZED_MANIFEST'] };
    }
    const authorization: MultiBatchAuthorization = {
      schemaVersion: MULTI_BATCH_PLAN_SCHEMA_VERSION,
      authorizationId: randomUUID(),
      sessionId,
      workspaceId,
      projectId,
      grantId,
      snapshotId: snapshot.observationId,
      manifestRevision: manifestRevision(manifest),
      expiresAt: Date.now() + plan.maxDurationMs + 60_000,
      plan,
      manifest,
    };
    this.authorizations.set(authorization.authorizationId, {
      authorizationId: authorization.authorizationId,
      sessionId,
      workspaceId,
      projectId,
      grantId,
      snapshotId: authorization.snapshotId,
      expiresAt: authorization.expiresAt,
      entryIds: manifest.map((entry) => entry.entryId),
    });
    this.snapshots.set(authorization.authorizationId, snapshot);
    return { status: 'AUTHORIZED', authorization, snapshot };
  }

  public async analyze(
    authorizationId: string,
    entryIds: string[],
    signal?: AbortSignal,
    reusableFiles?: ReadonlyMap<string, { sha256: string; parser: ParserResult }>,
    analysisKind: CoverageAnalysisKind = 'SYMBOLS',
  ): Promise<SourceSymbolAnalysis> {
    const authorization = this.authorizations.get(authorizationId);
    const result: SourceSymbolAnalysis = {
      schemaVersion: SOURCE_ANALYSIS_SCHEMA_VERSION,
      authorizationId,
      workspaceId: authorization?.workspaceId ?? '',
      projectId: authorization?.projectId ?? '',
      snapshotId: authorization?.snapshotId ?? '',
      status: 'FAILED',
      files: [],
      analyzedEntryCount: 0,
      rejectedEntries: [],
      diagnostics: [],
      limitations: [
        'Syntax-only analysis; semantic resolution and runtime behavior are not evaluated.',
        'Source bytes are acquired only through the trusted native descriptor-relative helper.',
      ],
    };
    if (!authorization || authorization.expiresAt <= Date.now()) {
      result.status = 'BLOCKED';
      result.diagnostics.push('SOURCE_ANALYSIS_AUTHORIZATION_EXPIRED');
      return result;
    }
    const snapshotForCoverage = this.snapshots.get(authorizationId);
    const finalize = (value: SourceSymbolAnalysis): SourceSymbolAnalysis => {
      if (snapshotForCoverage) {
        value.coverage = buildCoverageReport({
          analysisKind,
          snapshot: snapshotForCoverage,
          source: value,
          policy: SOURCE_ANALYSIS_POLICY,
          reusedCompatibleFacts: reusableFiles
            ? value.files.filter(
                (file) => reusableFiles.get(file.relativePath)?.sha256 === file.sha256,
              ).length
            : 0,
        });
      }
      return value;
    };
    if (!Array.isArray(entryIds) || entryIds.length > this.limits.maxFiles) {
      result.diagnostics.push('INVALID_SOURCE_ENTRY_IDS');
      return finalize(result);
    }
    if (entryIds.length === 0 && authorization.entryIds.length > 0) {
      result.diagnostics.push('SOURCE_ENTRY_NOT_AUTHORIZED');
      return finalize(result);
    }
    const selected = new Set(entryIds);
    if (
      selected.size !== entryIds.length ||
      entryIds.some((id) => !authorization.entryIds.includes(id))
    ) {
      result.diagnostics.push('SOURCE_ENTRY_NOT_AUTHORIZED');
      return finalize(result);
    }
    const permission = this.manager.authorize(
      authorization.grantId,
      authorization.sessionId,
      authorization.workspaceId,
      authorization.projectId,
      'READ_SOURCE',
    );
    if (!permission.allowed) {
      result.status = 'CANCELLED';
      result.diagnostics.push('ACCESS_REVOKED');
      return finalize(result);
    }
    const snapshot = this.snapshots.get(authorization.authorizationId);
    if (!snapshot || snapshot.observationId !== authorization.snapshotId) {
      result.status = 'BLOCKED';
      result.diagnostics.push('STALE_STRUCTURE_SNAPSHOT');
      return finalize(result);
    }
    const entries = snapshot.entries.filter((entry) => selected.has(entry.entryId));
    if (entries.length !== selected.size || entries.some((entry) => entry.kind !== 'FILE')) {
      result.diagnostics.push('SOURCE_ENTRY_NOT_FOUND');
      return finalize(result);
    }
    result.status = 'COMPLETED';
    let aggregateBytes = 0;
    const started = Date.now();
    for (const entry of entries.sort((left, right) =>
      left.relativePath.localeCompare(right.relativePath),
    )) {
      if (signal?.aborted) {
        result.status = 'CANCELLED';
        result.diagnostics.push('CANCELLED');
        result.files = [];
        return finalize(result);
      }
      if (Date.now() - started >= this.limits.deadlineMs) {
        result.status = 'PARTIAL';
        result.diagnostics.push('SOURCE_ANALYSIS_DEADLINE');
        break;
      }
      const permissionBeforeRead = this.manager.authorize(
        authorization.grantId,
        authorization.sessionId,
        authorization.workspaceId,
        authorization.projectId,
        'READ_SOURCE',
      );
      if (!permissionBeforeRead.allowed) {
        result.status = 'CANCELLED';
        result.diagnostics.push('ACCESS_REVOKED');
        result.files = [];
        return finalize(result);
      }
      const pathLanguage = language(entry.relativePath);
      if (!pathLanguage) continue;
      let acquired: NativeSourceResult;
      try {
        acquired = await acquireNativeSource(
          permissionBeforeRead.canonicalRoot,
          entry.relativePath,
          { maxSourceBytes: this.limits.maxSourceBytes },
          signal,
        );
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'SOURCE_ACQUISITION_FAILED';
        if (reason === 'HARD_LINK_REJECTED' || reason === 'SYMLINK_REJECTED') {
          result.rejectedEntries.push({
            entryId: entry.entryId,
            relativePath: entry.relativePath,
            reason,
          });
          result.diagnostics.push(`${reason}:${entry.relativePath}`);
          continue;
        }
        result.status = 'FAILED';
        result.diagnostics.push(reason);
        result.files = [];
        result.rejectedEntries = [];
        return finalize(result);
      }
      if (
        entry.device !== undefined &&
        entry.inode !== undefined &&
        (acquired.device !== entry.device || acquired.inode !== entry.inode)
      ) {
        result.status = 'BLOCKED';
        result.diagnostics.push('SOURCE_IDENTITY_CHANGED');
        result.files = [];
        return finalize(result);
      }
      aggregateBytes += acquired.bytes;
      if (
        aggregateBytes > this.limits.maxAggregateSourceBytes ||
        aggregateBytes > this.limits.maxOverallBytes
      ) {
        result.status = 'PARTIAL';
        result.diagnostics.push('SOURCE_AGGREGATE_SIZE');
        break;
      }
      const reusable = reusableFiles?.get(acquired.relativePath);
      const parsed =
        reusable?.sha256 === acquired.sha256
          ? { ...reusable.parser, snapshotId: authorization.snapshotId }
          : await parseWithBoundedWorker(
              this.parser,
              {
                sourceKind: 'IN_MEMORY_SYNTHETIC',
                projectId: authorization.projectId,
                relativePath: acquired.relativePath,
                snapshotId: authorization.snapshotId,
                language: pathLanguage,
                content: acquired.content,
              },
              this.limits,
              signal,
            );
      result.files.push({
        entryId: entryId(authorization.projectId, acquired.relativePath),
        relativePath: acquired.relativePath,
        sha256: acquired.sha256,
        bytes: acquired.bytes,
        parser: parsed,
      });
      if (parsed.diagnostics.length > 0) {
        // Keep parser text out of the source-level contract. Coverage maps the
        // nested parser diagnostics to safe codes and relative paths.
        result.diagnostics.push(`PARSER_DIAGNOSTIC:${acquired.relativePath}`);
      }
      result.analyzedEntryCount += 1;
      if (parsed.status === 'CANCELLED') {
        result.status = 'CANCELLED';
        result.files = [];
        return finalize(result);
      }
    }
    const permissionAfterRead = this.manager.authorize(
      authorization.grantId,
      authorization.sessionId,
      authorization.workspaceId,
      authorization.projectId,
      'READ_SOURCE',
    );
    if (!permissionAfterRead.allowed) {
      result.status = 'CANCELLED';
      result.diagnostics.push('ACCESS_REVOKED');
      result.files = [];
      return finalize(result);
    }
    result.status =
      result.rejectedEntries.length > 0 || result.diagnostics.length > 0 ? 'PARTIAL' : 'COMPLETED';
    return finalize(result);
  }

  public revoke(authorizationId: string): void {
    this.authorizations.delete(authorizationId);
    this.snapshots.delete(authorizationId);
  }
}

export function sourceBytesSha256(content: string): string {
  return createHash('sha256').update(Buffer.from(content, 'utf8')).digest('hex');
}
