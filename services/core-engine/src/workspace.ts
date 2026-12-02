import { randomUUID } from 'node:crypto';
import { basename, normalize } from 'node:path';
import { realpath, stat } from 'node:fs/promises';

export type ProjectRole = 'FRONTEND' | 'BACKEND' | 'FULL_STACK' | 'OTHER';
export type GrantCapability = 'READ_SOURCE';
export type GrantState = 'ACTIVE' | 'REVOKED';

export interface WorkspaceSelectionRequest {
  workspaceName?: string;
  projectName?: string;
  role?: ProjectRole;
}

export interface WorkspaceDescriptor {
  workspaceId: string;
  name: string;
  state: 'ACTIVE' | 'STALE' | 'REVOKED';
}

export interface ProjectSessionDescriptor {
  projectId: string;
  workspaceId: string;
  name: string;
  role: ProjectRole;
  state: 'ACTIVE' | 'STALE' | 'ARCHIVED';
  sessionState: 'ACTIVE' | 'REVOKED';
  grantId: string;
}

export interface WorkspaceSessionState {
  workspace: WorkspaceDescriptor | undefined;
  projects: ProjectSessionDescriptor[];
  readOnly: true;
}

export interface ActiveFolderGrant {
  grantId: string;
  sessionId: string;
  workspaceId: string;
  projectId: string;
  canonicalRoot: string;
  capability: GrantCapability;
  state: GrantState;
}

export interface DirectoryAdapter {
  realpath(path: string): Promise<string>;
  stat(path: string): Promise<{ isDirectory(): boolean }>;
}

export type WorkspaceSelectionResult =
  | { status: 'REGISTERED'; state: WorkspaceSessionState; project: ProjectSessionDescriptor }
  | { status: 'DUPLICATE'; project: ProjectSessionDescriptor }
  | {
      status: 'ERROR';
      code: 'NOT_FOUND' | 'NOT_DIRECTORY' | 'ACCESS_DENIED' | 'INVALID_PATH' | 'INVALID_REQUEST';
    };

export type CapabilityAuthorizationResult =
  | { allowed: true; canonicalRoot: string }
  | {
      allowed: false;
      code: 'UNKNOWN_GRANT' | 'REVOKED_GRANT' | 'WRONG_SCOPE' | 'UNSUPPORTED_CAPABILITY';
    };

const roles = new Set<ProjectRole>(['FRONTEND', 'BACKEND', 'FULL_STACK', 'OTHER']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanName(value: unknown, fallback: string): string | undefined {
  if (value === undefined) return fallback;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 120 ? trimmed : undefined;
}

export function validateWorkspaceSelectionRequest(
  value: unknown,
): { ok: true; value: WorkspaceSelectionRequest } | { ok: false; code: 'INVALID_REQUEST' } {
  if (value === undefined) return { ok: true, value: {} };
  if (!isRecord(value)) return { ok: false, code: 'INVALID_REQUEST' };
  const allowedKeys = new Set(['workspaceName', 'projectName', 'role']);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }
  const workspaceName = cleanName(value.workspaceName, 'Local workspace');
  const projectName = cleanName(value.projectName, '');
  const role = value.role === undefined ? 'OTHER' : value.role;
  if (!workspaceName || (projectName === undefined && value.projectName !== undefined)) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }
  if (typeof role !== 'string' || !roles.has(role as ProjectRole)) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }
  return {
    ok: true,
    value: {
      workspaceName,
      ...(projectName ? { projectName } : {}),
      role: role as ProjectRole,
    },
  };
}

function normalizeCanonicalPath(path: string): string {
  const normalized = normalize(path);
  return process.platform === 'win32' ? normalized.toLocaleLowerCase() : normalized;
}

function mapFilesystemError(error: unknown): 'NOT_FOUND' | 'ACCESS_DENIED' | 'INVALID_PATH' {
  if (error instanceof Error && 'code' in error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return 'NOT_FOUND';
    if (code === 'EACCES' || code === 'EPERM') return 'ACCESS_DENIED';
  }
  return 'INVALID_PATH';
}

const defaultDirectoryAdapter: DirectoryAdapter = { realpath, stat };

export class WorkspaceSessionManager {
  private readonly workspaceId = randomUUID();
  private readonly sessionId = randomUUID();
  private readonly workspace: WorkspaceDescriptor;
  private readonly projects = new Map<string, ProjectSessionDescriptor>();
  private readonly grants = new Map<string, ActiveFolderGrant>();
  private readonly roots = new Map<string, string>();

  public constructor(
    private readonly directories: DirectoryAdapter = defaultDirectoryAdapter,
    workspaceName = 'Local workspace',
  ) {
    this.workspace = { workspaceId: this.workspaceId, name: workspaceName, state: 'ACTIVE' };
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public async registerSelectedFolder(
    selectedPath: string,
    request: WorkspaceSelectionRequest = {},
  ): Promise<WorkspaceSelectionResult> {
    const validated = validateWorkspaceSelectionRequest(request);
    if (!validated.ok) return { status: 'ERROR', code: 'INVALID_REQUEST' };
    request = validated.value;
    if (typeof selectedPath !== 'string' || selectedPath.trim() === '') {
      return { status: 'ERROR', code: 'INVALID_PATH' };
    }
    let canonicalRoot: string;
    try {
      canonicalRoot = normalizeCanonicalPath(await this.directories.realpath(selectedPath));
      if (!(await this.directories.stat(canonicalRoot)).isDirectory()) {
        return { status: 'ERROR', code: 'NOT_DIRECTORY' };
      }
    } catch (error) {
      const code = mapFilesystemError(error);
      return { status: 'ERROR', code };
    }

    const existingProjectId = this.roots.get(canonicalRoot);
    if (existingProjectId) {
      const existingProject = this.projects.get(existingProjectId);
      if (existingProject) return { status: 'DUPLICATE', project: { ...existingProject } };
    }

    const projectId = randomUUID();
    const grantId = randomUUID();
    if (this.projects.size === 0 && request.workspaceName) {
      this.workspace.name = request.workspaceName;
    }
    const project: ProjectSessionDescriptor = {
      projectId,
      workspaceId: this.workspaceId,
      name: request.projectName ?? basename(canonicalRoot),
      role: request.role ?? 'OTHER',
      state: 'ACTIVE',
      sessionState: 'ACTIVE',
      grantId,
    };
    this.projects.set(projectId, project);
    this.roots.set(canonicalRoot, projectId);
    this.grants.set(grantId, {
      grantId,
      sessionId: this.sessionId,
      workspaceId: this.workspaceId,
      projectId,
      canonicalRoot,
      capability: 'READ_SOURCE',
      state: 'ACTIVE',
    });
    return { status: 'REGISTERED', state: this.getState(), project: { ...project } };
  }

  public getState(): WorkspaceSessionState {
    return {
      workspace: { ...this.workspace },
      projects: [...this.projects.values()].map((project) => ({ ...project })),
      readOnly: true,
    };
  }

  public authorize(
    grantId: string,
    sessionId: string,
    workspaceId: string,
    projectId: string,
    capability: GrantCapability,
  ): CapabilityAuthorizationResult {
    const grant = this.grants.get(grantId);
    if (!grant) return { allowed: false, code: 'UNKNOWN_GRANT' };
    if (grant.state !== 'ACTIVE') return { allowed: false, code: 'REVOKED_GRANT' };
    if (grant.sessionId !== sessionId) return { allowed: false, code: 'WRONG_SCOPE' };
    if (grant.workspaceId !== workspaceId || grant.projectId !== projectId) {
      return { allowed: false, code: 'WRONG_SCOPE' };
    }
    if (grant.capability !== capability) return { allowed: false, code: 'UNSUPPORTED_CAPABILITY' };
    return { allowed: true, canonicalRoot: grant.canonicalRoot };
  }

  public revokeProject(workspaceId: string, projectId: string): boolean {
    const project = this.projects.get(projectId);
    if (!project || project.workspaceId !== workspaceId) return false;
    const grant = this.grants.get(project.grantId);
    if (grant) grant.state = 'REVOKED';
    project.sessionState = 'REVOKED';
    return true;
  }

  public cleanup(): void {
    for (const project of this.projects.values()) {
      const grant = this.grants.get(project.grantId);
      if (grant) grant.state = 'REVOKED';
      project.sessionState = 'REVOKED';
    }
  }
}
