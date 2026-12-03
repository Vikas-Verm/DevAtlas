import { randomUUID } from 'node:crypto';
import { opendir, readFile, realpath, lstat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import type { WorkspaceSessionManager } from './workspace.js';

export type ObservationStatus = 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED';

export interface ObservationLimits {
  maxDepth: number;
  maxEntries: number;
  maxManifestBytes: number;
  maxTotalManifestBytes: number;
  deadlineMs: number;
}

export interface ObservationManifest {
  path: string;
  kind: 'package.json' | 'pyproject.toml' | 'requirements.txt';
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
  limits: ObservationLimits;
  limitReached?: 'MAX_DEPTH' | 'MAX_ENTRIES' | 'DEADLINE';
  errors: string[];
}

export interface ObservationDirectoryEntry {
  name: string;
  isDirectory(): boolean;
  isFile(): boolean;
  isSymbolicLink(): boolean;
}

export interface ObservationFilesystem {
  realpath(path: string): Promise<string>;
  lstat(path: string): Promise<{ isDirectory(): boolean; isSymbolicLink(): boolean }>;
  openDirectory(path: string): Promise<AsyncIterable<ObservationDirectoryEntry>>;
  readFile(path: string, options: { encoding: 'utf8' }): Promise<string>;
}

const defaultFilesystem: ObservationFilesystem = {
  realpath,
  lstat,
  openDirectory: async (path) => opendir(path),
  readFile,
};

const DEFAULT_LIMITS: ObservationLimits = {
  maxDepth: 4,
  maxEntries: 2000,
  maxManifestBytes: 64 * 1024,
  maxTotalManifestBytes: 512 * 1024,
  deadlineMs: 5000,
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
const excludedFiles = new Set(['.env', '.env.local', '.env.production', '.env.development']);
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
    if (code === 'EACCES' || code === 'EPERM') return 'ACCESS_DENIED';
    if (code === 'ENOENT' || code === 'ENOTDIR') return 'NOT_FOUND';
  }
  return 'OBSERVATION_FAILED';
}

function addUnique(values: string[], value: string): void {
  if (!values.includes(value)) values.push(value);
}

function parsePackageManifest(content: string): { frameworks: string[]; languages: string[] } {
  try {
    const parsed: unknown = JSON.parse(content);
    if (typeof parsed !== 'object' || parsed === null) return { frameworks: [], languages: [] };
    const record = parsed as Record<string, unknown>;
    const dependencies = [record.dependencies, record.devDependencies, record.peerDependencies]
      .filter(
        (value): value is Record<string, unknown> => typeof value === 'object' && value !== null,
      )
      .flatMap((value) => Object.keys(value));
    const frameworks = dependencies
      .map((dependency) => frameworkDependencies[dependency])
      .filter((value): value is string => Boolean(value));
    const languages = dependencies.includes('typescript') ? ['TypeScript'] : [];
    return { frameworks: [...new Set(frameworks)], languages };
  } catch {
    return { frameworks: [], languages: [] };
  }
}

function parsePythonManifest(content: string): { frameworks: string[]; languages: string[] } {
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
  ): Promise<ProjectObservation> {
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
      limits: { ...this.limits },
      errors: [],
    };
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
      if (canonical !== root || !(await this.filesystem.lstat(root)).isDirectory()) {
        result.errors.push('ROOT_IDENTITY_CHANGED');
        result.completedAt = new Date().toISOString();
        return result;
      }
      const started = Date.now();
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
        if (signal?.aborted) {
          result.status = 'CANCELLED';
          return;
        }
        const currentAuth = this.manager.authorize(
          grantId,
          sessionId,
          workspaceId,
          projectId,
          'READ_SOURCE',
        );
        if (!currentAuth.allowed) {
          result.status = 'CANCELLED';
          result.errors.push('ACCESS_REVOKED');
          return;
        }
        if (Date.now() - started >= this.limits.deadlineMs) {
          result.limitReached = 'DEADLINE';
          result.status = 'PARTIAL';
          return;
        }
        if (depth > this.limits.maxDepth) {
          result.limitReached = 'MAX_DEPTH';
          result.status = 'PARTIAL';
          return;
        }
        const entries = await this.filesystem.openDirectory(directory);
        for await (const entry of entries) {
          if (result.status === 'CANCELLED' || result.limitReached) return;
          if (result.fileCount + result.directoryCount >= this.limits.maxEntries) {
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
          const language = languageByExtension[extension];
          if (language) addUnique(result.languageHints, language);
          const relativePath = relative(root, fullPath);
          if (
            entry.name === 'package.json' ||
            entry.name === 'pyproject.toml' ||
            entry.name === 'requirements.txt'
          ) {
            const content = await this.filesystem.readFile(fullPath, { encoding: 'utf8' });
            const bytes = Buffer.byteLength(content);
            if (
              bytes > this.limits.maxManifestBytes ||
              totalManifestBytes + bytes > this.limits.maxTotalManifestBytes
            ) {
              result.limitReached = 'MAX_ENTRIES';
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
      if (result.status !== 'CANCELLED' && !result.limitReached) result.status = 'COMPLETED';
    } catch (error) {
      result.status = result.fileCount || result.directoryCount ? 'PARTIAL' : 'FAILED';
      result.errors.push(errorCode(error));
    }
    result.completedAt = new Date().toISOString();
    return result;
  }
}
