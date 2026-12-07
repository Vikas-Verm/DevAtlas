import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, opendir, readFile, realpath } from 'node:fs/promises';
import { extname, isAbsolute, join, relative, sep } from 'node:path';
import type { WorkspaceSessionManager } from './workspace.js';
import { isDiscoveryDepth } from './discovery-policy.js';
import { buildAdapterEvidence, type AdapterEvidence } from './language-framework-adapters.js';
import { nativeHelperAvailable, walkNativeFilesystem } from './native-secure-fs.js';

export type ObservationStatus = 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED';

export interface ObservationLimits {
  maxDepth: number;
  maxEntries: number;
  maxManifestBytes: number;
  maxTotalManifestBytes: number;
  deadlineMs: number;
  maxConcurrent?: number;
}

export interface ObservationManifest {
  path: string;
  kind: 'package.json' | 'pyproject.toml' | 'requirements.txt';
  packageIdentity?: string;
  declaredFrameworks: string[];
  declaredLanguages: string[];
}

export interface ProjectObservation {
  observationId: string;
  projectId: string;
  status: ObservationStatus;
  startedAt: string;
  completedAt: string;
  fileCount: number;
  directoryCount: number;
  extensionDistribution: Record<string, number>;
  languageHints: string[];
  manifests: ObservationManifest[];
  declaredFrameworks: string[];
  gitMarkerPresent: boolean;
  evidence: Array<{ kind: string; relativePath?: string; detail: string }>;
  adapterEvidence: AdapterEvidence[];
  extensionEvidence: Record<string, string[]>;
  limits: ObservationLimits;
  limitReached?: 'MAX_DEPTH' | 'MAX_ENTRIES' | 'MANIFEST_SIZE' | 'DEADLINE' | 'CONCURRENCY';
  errors: string[];
}

export interface ObservationDirectoryEntry {
  name: string;
  isDirectory(): boolean;
  isFile(): boolean;
  isSymbolicLink(): boolean;
}

export interface ObservationFilesystem {
  /**
   * Production traversal must use descriptor-relative, no-follow operations for
   * every path component. The bundled Node adapter does not provide that API and
   * therefore remains explicitly unsupported rather than falling back to paths.
   */
  securityMode?: 'native' | 'descriptor-relative' | 'test-only' | 'unsupported';
  realpath(path: string): Promise<string>;
  lstat(path: string): Promise<{
    isDirectory(): boolean;
    isSymbolicLink(): boolean;
    isFile?(): boolean;
    dev?: number;
    ino?: number;
  }>;
  openDirectory(path: string): Promise<AsyncIterable<ObservationDirectoryEntry>>;
  /** Legacy path read retained only for test adapters; observations never call it. */
  readFile?: (path: string, options: { encoding: 'utf8' }) => Promise<string>;
  /** Must open the final file with O_NOFOLLOW before reading its contents. */
  readFileNoFollow?: (path: string, maxBytes?: number) => Promise<string>;
}

async function readFileNoFollow(path: string, maxBytes = 64 * 1024): Promise<string> {
  if (typeof constants.O_NOFOLLOW !== 'number' || constants.O_NOFOLLOW === 0) {
    throw Object.assign(new Error('UNSUPPORTED_SAFE_OPEN'), { code: 'UNSUPPORTED_SAFE_OPEN' });
  }
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const buffer = Buffer.alloc(maxBytes + 1);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    if (bytesRead > maxBytes) {
      throw Object.assign(new Error('MANIFEST_SIZE'), { code: 'MANIFEST_SIZE' });
    }
    return buffer.subarray(0, bytesRead).toString('utf8');
  } finally {
    await handle.close();
  }
}

const defaultFilesystem: ObservationFilesystem = {
  securityMode: 'native',
  realpath,
  lstat,
  openDirectory: async (path) => opendir(path),
  readFile,
  readFileNoFollow,
};

const DEFAULT_LIMITS: ObservationLimits = {
  maxDepth: 8,
  maxEntries: 2000,
  maxManifestBytes: 64 * 1024,
  maxTotalManifestBytes: 512 * 1024,
  deadlineMs: 5000,
  maxConcurrent: 2,
};

const excludedDirectories = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.next',
  '.nuxt',
  '.cache',
  '.vite',
  '__pycache__',
]);
const excludedFiles = new Set([
  '.DS_Store',
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
]);
const languageByExtension: Record<string, string> = {
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.js': 'JavaScript',
  '.jsx': 'JavaScript',
  '.vue': 'Vue',
  '.py': 'Python',
  '.json': 'JSON',
};
const frameworkDependencies: Record<string, string> = {
  express: 'Express',
  vue: 'Vue',
  react: 'React',
  '@angular/core': 'Angular',
  quasar: 'Quasar',
  fastapi: 'FastAPI',
  django: 'Django',
  flask: 'Flask',
};

function errorCode(error: unknown): string {
  if (error instanceof Error && 'code' in error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'UNSUPPORTED_SAFE_OPEN') return 'UNSUPPORTED_SAFE_OPEN';
    if (code === 'EACCES' || code === 'EPERM') return 'ACCESS_DENIED';
    if (code === 'ENOENT' || code === 'ENOTDIR') return 'NOT_FOUND';
    if (
      code === 'UNSUPPORTED_SAFE_TRAVERSAL' ||
      code === 'UNSUPPORTED_SAFE_OPEN' ||
      code === 'ROOT_IDENTITY_CHANGED' ||
      code === 'MANIFEST_SIZE' ||
      code === 'CANCELLED'
    )
      return code;
    if (code === 'MANIFEST_SIZE') return 'MANIFEST_SIZE';
  }
  return 'OBSERVATION_FAILED';
}

function addUnique(values: string[], value: string): void {
  if (!values.includes(value)) values.push(value);
}

function filesystemIdentity(stat: { dev?: number; ino?: number }): string | undefined {
  if (typeof stat.dev !== 'number' || typeof stat.ino !== 'number') return undefined;
  return `${stat.dev}:${stat.ino}`;
}

function clearUntrustedEvidence(result: ProjectObservation): void {
  result.fileCount = 0;
  result.directoryCount = 0;
  result.extensionDistribution = {};
  result.languageHints = [];
  result.manifests = [];
  result.declaredFrameworks = [];
  result.gitMarkerPresent = false;
  result.evidence = [];
  result.adapterEvidence = [];
  result.extensionEvidence = {};
}

function parsePackageManifest(content: string): {
  frameworks: string[];
  languages: string[];
  packageIdentity?: string;
} {
  try {
    const parsed: unknown = JSON.parse(content);
    if (typeof parsed !== 'object' || parsed === null) return { frameworks: [], languages: [] };
    const record = parsed as Record<string, unknown>;
    const packageIdentity =
      typeof record.name === 'string' && /^(@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(record.name)
        ? record.name
        : undefined;
    const dependencies = [record.dependencies, record.devDependencies, record.peerDependencies]
      .filter(
        (value): value is Record<string, unknown> => typeof value === 'object' && value !== null,
      )
      .flatMap((value) => Object.keys(value));
    const frameworks = dependencies
      .map((dependency) => frameworkDependencies[dependency])
      .filter((value): value is string => Boolean(value));
    const languages = dependencies.includes('typescript') ? ['TypeScript'] : [];
    return {
      frameworks: [...new Set(frameworks)],
      languages,
      ...(packageIdentity ? { packageIdentity } : {}),
    };
  } catch {
    return { frameworks: [], languages: [] };
  }
}

function parsePythonManifest(content: string): {
  frameworks: string[];
  languages: string[];
  packageIdentity?: string;
} {
  const frameworks: string[] = [];
  for (const line of content.split(/\r?\n/)) {
    const name = line
      .trim()
      .split(/[<>=!~]/, 1)[0]
      ?.toLowerCase();
    const framework = name ? frameworkDependencies[name] : undefined;
    if (framework) addUnique(frameworks, framework);
  }
  return { frameworks, languages: ['Python'] };
}

export class ProjectObservationService {
  private activeObservations = 0;

  public constructor(
    private readonly manager: WorkspaceSessionManager,
    private readonly filesystem: ObservationFilesystem = defaultFilesystem,
    private readonly limits: ObservationLimits = DEFAULT_LIMITS,
  ) {}

  public async observe(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    signal?: AbortSignal,
    requestedMaxDepth = this.limits.maxDepth,
  ): Promise<ProjectObservation> {
    const effectiveLimits = { ...this.limits, maxDepth: requestedMaxDepth };
    const startedAt = new Date().toISOString();
    const result: ProjectObservation = {
      observationId: randomUUID(),
      projectId,
      status: 'FAILED',
      startedAt,
      completedAt: startedAt,
      fileCount: 0,
      directoryCount: 0,
      extensionDistribution: {},
      languageHints: [],
      manifests: [],
      declaredFrameworks: [],
      gitMarkerPresent: false,
      evidence: [],
      adapterEvidence: [],
      extensionEvidence: {},
      limits: effectiveLimits,
      errors: [],
    };
    if (!isDiscoveryDepth(requestedMaxDepth)) {
      result.errors.push('INVALID_OBSERVATION_DEPTH');
      result.completedAt = new Date().toISOString();
      return result;
    }
    if (this.activeObservations >= (this.limits.maxConcurrent ?? 2)) {
      result.limitReached = 'CONCURRENCY';
      result.errors.push('OBSERVATION_CONCURRENCY_LIMIT');
      result.completedAt = new Date().toISOString();
      return result;
    }
    this.activeObservations += 1;
    try {
      return await this.observeAuthorized(
        result,
        grantId,
        sessionId,
        workspaceId,
        projectId,
        effectiveLimits,
        signal,
      );
    } finally {
      this.activeObservations -= 1;
    }
  }

  private async observeAuthorized(
    result: ProjectObservation,
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    limits: ObservationLimits,
    signal?: AbortSignal,
  ): Promise<ProjectObservation> {
    const authorization = this.manager.authorize(
      grantId,
      sessionId,
      workspaceId,
      projectId,
      'READ_SOURCE',
    );
    if (!authorization.allowed) {
      result.errors.push(`UNAUTHORIZED:${authorization.code}`);
      result.completedAt = new Date().toISOString();
      return result;
    }
    const root = authorization.canonicalRoot;
    try {
      const canonical = await this.filesystem.realpath(root);
      const initialRootStat = await this.filesystem.lstat(root);
      if (canonical !== root || !initialRootStat.isDirectory()) {
        result.errors.push('ROOT_IDENTITY_CHANGED');
        result.completedAt = new Date().toISOString();
        return result;
      }
      const initialRootIdentity = filesystemIdentity(initialRootStat);
      if (!initialRootIdentity) {
        result.errors.push('ROOT_IDENTITY_UNAVAILABLE');
        result.completedAt = new Date().toISOString();
        return result;
      }
      if (this.filesystem.securityMode === 'native') {
        if (!(await nativeHelperAvailable())) {
          result.errors.push('UNSUPPORTED_SAFE_TRAVERSAL');
          result.completedAt = new Date().toISOString();
          return result;
        }
        return await this.observeNative(
          result,
          root,
          initialRootIdentity,
          grantId,
          sessionId,
          workspaceId,
          projectId,
          limits,
          signal,
        );
      }
      if (
        this.filesystem.securityMode !== 'descriptor-relative' &&
        this.filesystem.securityMode !== 'test-only'
      ) {
        result.errors.push('UNSUPPORTED_SAFE_TRAVERSAL');
        result.completedAt = new Date().toISOString();
        return result;
      }
      const started = Date.now();
      const withinRoot = (candidate: string): boolean => {
        const remainder = relative(root, candidate);
        return (
          remainder === '' ||
          (!isAbsolute(remainder) && remainder !== '..' && !remainder.startsWith(`..${sep}`))
        );
      };
      const checkAccess = (): boolean => {
        if (signal?.aborted) {
          result.status = 'CANCELLED';
          result.errors.push('CANCELLED');
          return false;
        }
        const currentAuth = this.manager.authorize(
          grantId,
          sessionId,
          workspaceId,
          projectId,
          'READ_SOURCE',
        );
        if (!currentAuth.allowed || currentAuth.canonicalRoot !== root) {
          result.status = 'CANCELLED';
          result.errors.push('ACCESS_REVOKED');
          return false;
        }
        if (Date.now() - started >= limits.deadlineMs) {
          result.limitReached = 'DEADLINE';
          result.status = 'PARTIAL';
          return false;
        }
        return true;
      };
      let totalManifestBytes = 0;
      try {
        if ((await this.filesystem.lstat(join(root, '.git'))).isDirectory()) {
          result.gitMarkerPresent = true;
          result.evidence.push({
            kind: 'GIT_MARKER',
            relativePath: '.git',
            detail: 'Git marker observed.',
          });
        }
      } catch {
        // A missing marker is an ordinary observation result.
      }
      const visit = async (directory: string, depth: number): Promise<void> => {
        if (!withinRoot(directory) || !checkAccess()) return;
        if (depth > limits.maxDepth) {
          result.limitReached = 'MAX_DEPTH';
          result.status = 'PARTIAL';
          return;
        }
        const entries = await this.filesystem.openDirectory(directory);
        for await (const entry of entries) {
          if (result.status === 'CANCELLED' || result.limitReached || !checkAccess()) return;
          if (result.fileCount + result.directoryCount >= limits.maxEntries) {
            result.limitReached = 'MAX_ENTRIES';
            result.status = 'PARTIAL';
            return;
          }
          if (entry.name === '.git') {
            result.gitMarkerPresent = true;
            result.evidence.push({
              kind: 'GIT_MARKER',
              relativePath: relative(root, join(directory, entry.name)),
              detail: 'Git marker observed.',
            });
            continue;
          }
          if (entry.isSymbolicLink() || excludedDirectories.has(entry.name)) continue;
          if (
            excludedFiles.has(entry.name) ||
            entry.name.endsWith('.pem') ||
            entry.name.endsWith('.key')
          )
            continue;
          const fullPath = join(directory, entry.name);
          if (!withinRoot(fullPath)) {
            result.errors.push('OUTSIDE_ROOT_REJECTED');
            continue;
          }
          if (entry.isDirectory()) {
            result.directoryCount += 1;
            await visit(fullPath, depth + 1);
            continue;
          }
          if (!entry.isFile()) continue;
          result.fileCount += 1;
          const extension = extname(entry.name).toLowerCase();
          if (extension)
            result.extensionDistribution[extension] =
              (result.extensionDistribution[extension] ?? 0) + 1;
          if (extension)
            (result.extensionEvidence[extension] ??= []).push(relative(root, fullPath));
          const language = languageByExtension[extension];
          if (language) addUnique(result.languageHints, language);
          const relativePath = relative(root, fullPath);
          if (
            entry.name === 'package.json' ||
            entry.name === 'pyproject.toml' ||
            entry.name === 'requirements.txt'
          ) {
            let canonicalFile: string;
            try {
              const manifestStat = await this.filesystem.lstat(fullPath);
              if (manifestStat.isSymbolicLink() || manifestStat.isFile?.() === false) {
                result.errors.push('FILE_IDENTITY_CHANGED');
                result.status = 'PARTIAL';
                continue;
              }
              canonicalFile = await this.filesystem.realpath(fullPath);
            } catch {
              result.errors.push('FILE_IDENTITY_UNAVAILABLE');
              result.status = 'PARTIAL';
              continue;
            }
            const accessOk = checkAccess();
            if (!withinRoot(canonicalFile) || !accessOk) {
              if (accessOk && !result.limitReached) {
                result.errors.push('FILE_IDENTITY_CHANGED');
                result.status = 'PARTIAL';
              }
              return;
            }
            if (!this.filesystem.readFileNoFollow) {
              result.errors.push('UNSUPPORTED_SAFE_OPEN');
              result.status = 'PARTIAL';
              return;
            }
            let content: string;
            try {
              const remainingBudget = limits.maxTotalManifestBytes - totalManifestBytes;
              if (remainingBudget <= 0) {
                result.limitReached = 'MANIFEST_SIZE';
                result.status = 'PARTIAL';
                return;
              }
              content = await this.filesystem.readFileNoFollow(
                fullPath,
                Math.min(limits.maxManifestBytes, remainingBudget),
              );
            } catch (error) {
              if (errorCode(error) === 'MANIFEST_SIZE') {
                result.limitReached = 'MANIFEST_SIZE';
                result.status = 'PARTIAL';
              }
              result.errors.push(errorCode(error));
              return;
            }
            if (!checkAccess()) return;
            const bytes = Buffer.byteLength(content);
            if (
              bytes > limits.maxManifestBytes ||
              totalManifestBytes + bytes > limits.maxTotalManifestBytes
            ) {
              result.limitReached = 'MANIFEST_SIZE';
              result.status = 'PARTIAL';
              return;
            }
            totalManifestBytes += bytes;
            const parsed =
              entry.name === 'package.json'
                ? parsePackageManifest(content)
                : parsePythonManifest(content);
            const manifest: ObservationManifest = {
              path: relativePath,
              kind: entry.name,
              ...(parsed.packageIdentity ? { packageIdentity: parsed.packageIdentity } : {}),
              declaredFrameworks: parsed.frameworks,
              declaredLanguages: parsed.languages,
            };
            result.manifests.push(manifest);
            parsed.frameworks.forEach((framework) =>
              addUnique(result.declaredFrameworks, framework),
            );
            parsed.languages.forEach((language) => addUnique(result.languageHints, language));
            result.evidence.push({
              kind: 'DECLARED_MANIFEST',
              relativePath,
              detail: 'Dependency declaration only; runtime was not evaluated.',
            });
          }
        }
      };
      await visit(root, 0);
      const finalRootStat = await this.filesystem.lstat(root);
      const finalRootIdentity = filesystemIdentity(finalRootStat);
      let rootIdentityChanged = false;
      if (!finalRootIdentity) {
        rootIdentityChanged = true;
        result.status = 'FAILED';
        result.errors.push('ROOT_IDENTITY_UNAVAILABLE');
        clearUntrustedEvidence(result);
      } else if (finalRootIdentity !== initialRootIdentity) {
        rootIdentityChanged = true;
        result.status = 'FAILED';
        result.errors.push('ROOT_IDENTITY_CHANGED');
        clearUntrustedEvidence(result);
      }
      if (
        !rootIdentityChanged &&
        result.status === 'FAILED' &&
        !result.limitReached &&
        checkAccess()
      )
        result.status = 'COMPLETED';
    } catch (error) {
      result.status = result.fileCount || result.directoryCount ? 'PARTIAL' : 'FAILED';
      result.errors.push(errorCode(error));
    }
    result.completedAt = new Date().toISOString();
    return result;
  }

  private async observeNative(
    result: ProjectObservation,
    root: string,
    initialRootIdentity: string,
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    limits: ObservationLimits,
    signal?: AbortSignal,
  ): Promise<ProjectObservation> {
    const started = Date.now();
    let totalManifestBytes = 0;
    const checkAccess = (): boolean => {
      if (signal?.aborted) {
        result.status = 'CANCELLED';
        result.errors.push('CANCELLED');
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
        result.status = 'CANCELLED';
        result.errors.push('ACCESS_REVOKED');
        return false;
      }
      if (Date.now() - started >= limits.deadlineMs) {
        result.limitReached = 'DEADLINE';
        result.status = 'PARTIAL';
        return false;
      }
      return true;
    };
    try {
      await walkNativeFilesystem(root, limits, signal, async (record) => {
        if (!checkAccess()) return false;
        if (record.kind === 'ROOT') {
          if (`${record.dev}:${record.ino}` !== initialRootIdentity) {
            result.errors.push('ROOT_IDENTITY_CHANGED');
            result.status = 'FAILED';
            clearUntrustedEvidence(result);
            return false;
          }
        } else if (record.kind === 'DIRECTORY') {
          result.directoryCount += 1;
        } else if (record.kind === 'FILE') {
          result.fileCount += 1;
          const extension = record.extension?.toLowerCase() ?? '';
          if (extension)
            result.extensionDistribution[extension] =
              (result.extensionDistribution[extension] ?? 0) + 1;
          if (extension) (result.extensionEvidence[extension] ??= []).push(record.relativePath);
          const language = languageByExtension[extension];
          if (language) addUnique(result.languageHints, language);
        } else if (record.kind === 'GIT') {
          result.gitMarkerPresent = true;
          result.evidence.push({
            kind: 'GIT_MARKER',
            relativePath: record.relativePath,
            detail: 'Git marker observed.',
          });
        } else if (record.kind === 'LIMIT') {
          result.limitReached = record.code;
          result.status = 'PARTIAL';
        } else if (record.kind === 'ERROR') {
          result.errors.push(record.code);
          result.status = record.code === 'UNSUPPORTED_SAFE_TRAVERSAL' ? 'FAILED' : 'PARTIAL';
        } else if (record.kind === 'MANIFEST') {
          const bytes = Buffer.byteLength(record.content);
          if (
            bytes > limits.maxManifestBytes ||
            totalManifestBytes + bytes > limits.maxTotalManifestBytes
          ) {
            result.limitReached = 'MANIFEST_SIZE';
            result.status = 'PARTIAL';
            return false;
          }
          totalManifestBytes += bytes;
          const kind = record.relativePath.split('/').pop() as ObservationManifest['kind'];
          const parsed =
            kind === 'package.json'
              ? parsePackageManifest(record.content)
              : parsePythonManifest(record.content);
          result.manifests.push({
            path: record.relativePath,
            kind,
            ...(parsed.packageIdentity ? { packageIdentity: parsed.packageIdentity } : {}),
            declaredFrameworks: parsed.frameworks,
            declaredLanguages: parsed.languages,
          });
          parsed.frameworks.forEach((value) => addUnique(result.declaredFrameworks, value));
          parsed.languages.forEach((value) => addUnique(result.languageHints, value));
          result.evidence.push({
            kind: 'DECLARED_MANIFEST',
            relativePath: record.relativePath,
            detail: 'Dependency declaration only; runtime was not evaluated.',
          });
        }
        return true;
      });
    } catch (error) {
      const code = errorCode(error);
      if (code === 'CANCELLED' || code === 'ACCESS_REVOKED') {
        result.status = 'CANCELLED';
        result.errors.push(code);
      } else if (code !== 'OBSERVATION_STOPPED') {
        result.status = result.status === 'FAILED' ? 'FAILED' : 'PARTIAL';
        result.errors.push(code);
      }
    }
    try {
      const finalRootStat = await this.filesystem.lstat(root);
      const finalRootIdentity = filesystemIdentity(finalRootStat);
      if (!finalRootIdentity || finalRootIdentity !== initialRootIdentity) {
        result.status = 'FAILED';
        result.errors.push(
          finalRootIdentity ? 'ROOT_IDENTITY_CHANGED' : 'ROOT_IDENTITY_UNAVAILABLE',
        );
        clearUntrustedEvidence(result);
      }
    } catch {
      result.status = 'FAILED';
      result.errors.push('ROOT_IDENTITY_UNAVAILABLE');
      clearUntrustedEvidence(result);
    }
    if (result.status === 'FAILED' && result.errors.length === 0)
      result.errors.push('OBSERVATION_FAILED');
    if (result.status === 'FAILED' && result.errors.includes('ROOT_IDENTITY_CHANGED'))
      return this.finish(result);
    if (result.status === 'CANCELLED') return this.finish(result);
    if (result.status === 'PARTIAL') return this.finish(result);
    if (
      result.status === 'FAILED' &&
      result.errors.length === 1 &&
      result.errors[0] === 'OBSERVATION_FAILED'
    ) {
      result.errors = [];
      result.status = 'COMPLETED';
    }
    return this.finish(result);
  }

  private finish(result: ProjectObservation): ProjectObservation {
    result.adapterEvidence = buildAdapterEvidence(
      result.projectId,
      result.extensionEvidence,
      result.manifests,
    );
    result.completedAt = new Date().toISOString();
    return result;
  }
}
