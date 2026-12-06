import { randomUUID } from 'node:crypto';
import { lstat, realpath } from 'node:fs/promises';
import type { WorkspaceSessionManager } from './workspace.js';
import {
  DISCOVERY_DEPTH_OPTIONS,
  isDiscoveryDepth,
  type DiscoveryDepth,
} from './discovery-policy.js';
import {
  nativeHelperAvailable,
  walkNativeFilesystem,
  type NativeWalkLimits,
} from './native-secure-fs.js';

export { DISCOVERY_DEPTH_OPTIONS } from './discovery-policy.js';
export type { DiscoveryDepth } from './discovery-policy.js';

export const PROJECT_STRUCTURE_SCHEMA_VERSION = '1.0';
export const PROJECT_STRUCTURE_DEPTH_OPTIONS = DISCOVERY_DEPTH_OPTIONS;
export type ProjectStructureDepth = DiscoveryDepth;

export interface StructureEntry {
  entryId: string;
  relativePath: string;
  kind: 'DIRECTORY' | 'FILE';
  parentEntryId?: string;
  extension?: string;
  device?: number;
  inode?: number;
}

export interface ProjectStructureSnapshot {
  schemaVersion: typeof PROJECT_STRUCTURE_SCHEMA_VERSION;
  workspaceId: string;
  projectId: string;
  /** Stable identity shared with source-analysis evidence and renderer selection guards. */
  snapshotId: string;
  observationId: string;
  observedAt: string;
  root: 'PROJECT_ROOT';
  entries: StructureEntry[];
  limits: NativeWalkLimits & { deadlineMs: number; maxRecordBytes: number };
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED';
  limitReached?: 'MAX_DEPTH' | 'MAX_ENTRIES' | 'DEADLINE';
  evidence: Array<{ evidenceId: string; relativePath: string; detail: string }>;
  errors: string[];
}

export interface ProjectStructureLimits extends NativeWalkLimits {
  deadlineMs: number;
  maxRecordBytes: number;
}

const DEFAULT_STRUCTURE_LIMITS: ProjectStructureLimits = {
  maxDepth: 8,
  maxEntries: 2000,
  maxManifestBytes: 64 * 1024,
  maxTotalManifestBytes: 512 * 1024,
  deadlineMs: 5000,
  maxRecordBytes: 128 * 1024,
};

function validRelativePath(value: string): boolean {
  if (value === '' || value.startsWith('/') || value.includes('\\')) return value === '';
  return value.split('/').every((part) => part.length > 0 && part !== '.' && part !== '..');
}

function entryId(projectId: string, relativePath: string): string {
  return `${projectId}:${relativePath || 'PROJECT_ROOT'}`;
}

function parentPath(relativePath: string): string | undefined {
  if (!relativePath) return undefined;
  const index = relativePath.lastIndexOf('/');
  return index < 0 ? '' : relativePath.slice(0, index);
}

function nativeErrorCode(error: unknown): string {
  if (error instanceof Error && 'code' in error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (typeof code === 'string') return code;
  }
  return error instanceof Error ? error.message : 'STRUCTURE_DISCOVERY_FAILED';
}

export class ProjectStructureService {
  public constructor(
    private readonly manager: WorkspaceSessionManager,
    private readonly limits: ProjectStructureLimits = DEFAULT_STRUCTURE_LIMITS,
  ) {}

  public async discover(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
    requestedMaxDepth = this.limits.maxDepth,
  ): Promise<ProjectStructureSnapshot> {
    const effectiveLimits = { ...this.limits, maxDepth: requestedMaxDepth };
    const observationId = randomUUID();
    const observedAt = new Date().toISOString();
    const snapshot: ProjectStructureSnapshot = {
      schemaVersion: PROJECT_STRUCTURE_SCHEMA_VERSION,
      workspaceId,
      projectId,
      snapshotId: observationId,
      observationId,
      observedAt,
      root: 'PROJECT_ROOT',
      entries: [],
      limits: effectiveLimits,
      status: 'FAILED',
      evidence: [],
      errors: [],
    };
    if (!isDiscoveryDepth(requestedMaxDepth)) {
      snapshot.errors.push('INVALID_STRUCTURE_DEPTH');
      return snapshot;
    }
    const authorization = this.manager.authorize(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      'READ_SOURCE',
    );
    if (!authorization.allowed) {
      snapshot.errors.push(`UNAUTHORIZED:${authorization.code}`);
      return snapshot;
    }
    const root = authorization.canonicalRoot;
    const started = Date.now();
    const seen = new Set<string>();
    const checkAccess = (): boolean => {
      if (signal?.aborted) {
        snapshot.status = 'CANCELLED';
        snapshot.errors.push('CANCELLED');
        return false;
      }
      const current = this.manager.authorize(
        grantId,
        sessionId,
        workspaceId,
        projectId,
        'READ_SOURCE',
      );
      if (!current.allowed || current.canonicalRoot !== root) {
        snapshot.status = 'CANCELLED';
        snapshot.errors.push('ACCESS_REVOKED');
        return false;
      }
      if (Date.now() - started >= effectiveLimits.deadlineMs) {
        snapshot.status = 'PARTIAL';
        snapshot.limitReached = 'DEADLINE';
        return false;
      }
      return true;
    };
    try {
      const canonical = await realpath(root);
      const rootStat = await lstat(root);
      if (canonical !== root || !rootStat.isDirectory()) {
        snapshot.errors.push('ROOT_IDENTITY_CHANGED');
        return snapshot;
      }
      if (!(await nativeHelperAvailable())) {
        snapshot.errors.push('UNSUPPORTED_SAFE_TRAVERSAL');
        return snapshot;
      }
      snapshot.status = 'COMPLETED';
      const rootIdentity = `${rootStat.dev}:${rootStat.ino}`;
      await walkNativeFilesystem(root, effectiveLimits, signal, async (record) => {
        if (!checkAccess()) return false;
        if (record.kind === 'ROOT') {
          if (`${record.dev}:${record.ino}` !== rootIdentity) {
            snapshot.status = 'FAILED';
            snapshot.errors.push('ROOT_IDENTITY_CHANGED');
            snapshot.entries = [];
            snapshot.evidence = [];
            return false;
          }
          if (!seen.has('')) {
            seen.add('');
            snapshot.entries.push({
              entryId: entryId(projectId, ''),
              relativePath: '',
              kind: 'DIRECTORY',
            });
          }
          return true;
        }
        if (record.kind === 'LIMIT') {
          snapshot.status = 'PARTIAL';
          snapshot.limitReached = record.code;
          return true;
        }
        if (record.kind === 'ERROR') {
          snapshot.status = 'FAILED';
          snapshot.errors.push(record.code);
          snapshot.entries = [];
          snapshot.evidence = [];
          return false;
        }
        if (record.kind !== 'DIRECTORY' && record.kind !== 'FILE') return true;
        const relativePath = record.relativePath;
        if (!validRelativePath(relativePath) || seen.has(relativePath)) {
          snapshot.status = 'FAILED';
          snapshot.errors.push('MALFORMED_STRUCTURE_RECORD');
          snapshot.entries = [];
          snapshot.evidence = [];
          return false;
        }
        const parent = parentPath(relativePath);
        if (parent === undefined || !seen.has(parent)) {
          snapshot.status = 'FAILED';
          snapshot.errors.push('STRUCTURE_PARENT_MISSING');
          snapshot.entries = [];
          snapshot.evidence = [];
          return false;
        }
        seen.add(relativePath);
        snapshot.entries.push({
          entryId: entryId(projectId, relativePath),
          relativePath,
          kind: record.kind,
          parentEntryId: entryId(projectId, parent),
          ...(record.kind === 'FILE' && record.extension ? { extension: record.extension } : {}),
          ...(record.device !== undefined ? { device: record.device } : {}),
          ...(record.inode !== undefined ? { inode: record.inode } : {}),
        });
        snapshot.evidence.push({
          evidenceId: entryId(projectId, relativePath),
          relativePath,
          detail: 'Metadata-only project structure entry; source content was not returned.',
        });
        return true;
      });
      if (['CANCELLED', 'FAILED'].includes(snapshot.status as string)) {
        snapshot.entries = [];
        snapshot.evidence = [];
        return snapshot;
      }
      if (snapshot.errors.length > 0 && (snapshot.status as string) !== 'PARTIAL') {
        snapshot.status = 'PARTIAL';
      } else if (!snapshot.limitReached) {
        snapshot.status = 'COMPLETED';
      }
      snapshot.entries.sort(
        (left, right) =>
          left.relativePath.localeCompare(right.relativePath) ||
          left.kind.localeCompare(right.kind),
      );
      snapshot.evidence.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
      const finalRoot = await lstat(root);
      if (`${finalRoot.dev}:${finalRoot.ino}` !== rootIdentity) {
        snapshot.status = 'FAILED';
        snapshot.errors.push('ROOT_IDENTITY_CHANGED');
        snapshot.entries = [];
        snapshot.evidence = [];
      }
    } catch (error) {
      snapshot.status = snapshot.entries.length ? 'PARTIAL' : 'FAILED';
      const errorCode = nativeErrorCode(error);
      if (errorCode !== 'OBSERVATION_STOPPED') snapshot.errors.push(errorCode);
      if (snapshot.errors.includes('CANCELLED') || snapshot.errors.includes('ACCESS_REVOKED')) {
        snapshot.status = 'CANCELLED';
        snapshot.entries = [];
        snapshot.evidence = [];
      }
      snapshot.entries = snapshot.status === 'FAILED' ? [] : snapshot.entries;
      if (snapshot.status === 'FAILED') snapshot.evidence = [];
    }
    return snapshot;
  }
}
