import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type { ProjectRole, WorkspaceDescriptor } from './workspace.js';

export const WORKSPACE_STORAGE_VERSION = 1 as const;

export interface PersistedProjectDescriptor {
  projectId: string;
  workspaceId: string;
  name: string;
  role: ProjectRole;
  state: 'ACTIVE' | 'STALE' | 'ARCHIVED';
  canonicalRoot: string;
}

export interface PersistedWorkspaceDocument {
  schemaVersion: typeof WORKSPACE_STORAGE_VERSION;
  workspace: WorkspaceDescriptor;
  projects: PersistedProjectDescriptor[];
}

export type WorkspaceStorageLoad =
  | { status: 'EMPTY' }
  | { status: 'LOADED'; document: PersistedWorkspaceDocument }
  | { status: 'CORRUPT' | 'UNSUPPORTED_VERSION' };

export interface WorkspacePersistence {
  load(): Promise<WorkspaceStorageLoad>;
  save(document: PersistedWorkspaceDocument): Promise<void>;
}

const roles = new Set<ProjectRole>(['FRONTEND', 'BACKEND', 'FULL_STACK', 'OTHER']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown, maxLength = 1024): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

function isWorkspaceDescriptor(value: unknown): value is WorkspaceDescriptor {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.workspaceId, 100) &&
    isNonEmptyString(value.name, 120) &&
    (value.state === 'ACTIVE' || value.state === 'STALE' || value.state === 'REVOKED')
  );
}

function isPersistedProject(value: unknown): value is PersistedProjectDescriptor {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.projectId, 100) &&
    isNonEmptyString(value.workspaceId, 100) &&
    isNonEmptyString(value.name, 120) &&
    typeof value.role === 'string' &&
    roles.has(value.role as ProjectRole) &&
    (value.state === 'ACTIVE' || value.state === 'STALE' || value.state === 'ARCHIVED') &&
    isNonEmptyString(value.canonicalRoot)
  );
}

export function validatePersistedWorkspace(
  value: unknown,
):
  | { ok: true; document: PersistedWorkspaceDocument }
  | { ok: false; reason: 'CORRUPT' | 'UNSUPPORTED_VERSION' } {
  if (!isRecord(value)) return { ok: false, reason: 'CORRUPT' };
  if (value.schemaVersion !== WORKSPACE_STORAGE_VERSION) {
    return { ok: false, reason: 'UNSUPPORTED_VERSION' };
  }
  if (!isWorkspaceDescriptor(value.workspace) || !Array.isArray(value.projects)) {
    return { ok: false, reason: 'CORRUPT' };
  }
  const projects = value.projects;
  if (!projects.every(isPersistedProject)) return { ok: false, reason: 'CORRUPT' };
  const ids = new Set<string>();
  const roots = new Set<string>();
  for (const project of projects) {
    if (project.workspaceId !== value.workspace.workspaceId || ids.has(project.projectId)) {
      return { ok: false, reason: 'CORRUPT' };
    }
    if (roots.has(project.canonicalRoot)) return { ok: false, reason: 'CORRUPT' };
    ids.add(project.projectId);
    roots.add(project.canonicalRoot);
  }
  return {
    ok: true,
    document: {
      schemaVersion: WORKSPACE_STORAGE_VERSION,
      workspace: { ...value.workspace },
      projects: projects.map((project) => ({ ...project })),
    },
  };
}

export class JsonWorkspacePersistence implements WorkspacePersistence {
  public constructor(private readonly filePath: string) {}

  public async load(): Promise<WorkspaceStorageLoad> {
    let raw: string;
    try {
      raw = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        (error as NodeJS.ErrnoException).code === 'ENOENT'
      ) {
        return { status: 'EMPTY' };
      }
      return { status: 'CORRUPT' };
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      const validated = validatePersistedWorkspace(parsed);
      return validated.ok
        ? { status: 'LOADED', document: validated.document }
        : { status: validated.reason };
    } catch {
      return { status: 'CORRUPT' };
    }
  }

  public async save(document: PersistedWorkspaceDocument): Promise<void> {
    const validated = validatePersistedWorkspace(document);
    if (!validated.ok) throw new Error(`INVALID_STORAGE_DOCUMENT:${validated.reason}`);
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, `${JSON.stringify(validated.document, null, 2)}\n`, {
        encoding: 'utf8',
        mode: 0o600,
      });
      await rename(temporaryPath, this.filePath);
    } finally {
      await rm(temporaryPath, { force: true }).catch(() => undefined);
    }
  }
}
