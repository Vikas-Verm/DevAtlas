import { randomUUID } from 'node:crypto';
import { basename, normalize } from 'node:path';
import { realpath, stat } from 'node:fs/promises';
import {
  type PersistedWorkspaceDocument,
  type WorkspacePersistence,
  WORKSPACE_STORAGE_VERSION,
} from './workspace-persistence.js';

export type ProjectRole = 'FRONTEND' | 'BACKEND' | 'FULL_STACK' | 'OTHER';
export type GrantCapability = 'READ_SOURCE';
export type GrantState = 'ACTIVE' | 'REVOKED';

export interface WorkspaceSelectionRequest {
  workspaceName?: string;
  projectName?: string;
  role?: ProjectRole;
  reconnectProjectId?: string;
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
  folderState: 'AVAILABLE' | 'MISSING' | 'INACCESSIBLE' | 'UNKNOWN';
}

export interface WorkspaceSessionState {
  workspace: WorkspaceDescriptor | undefined;
  projects: ProjectSessionDescriptor[];
  activeProjectCount: number;
  registeredProjectCount: number;
  readOnly: true;
  storageStatus: 'READY' | 'EMPTY' | 'CORRUPT' | 'UNSUPPORTED_VERSION' | 'WRITE_FAILED';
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
  | { status: 'RECONNECTED'; state: WorkspaceSessionState; project: ProjectSessionDescriptor }
  | { status: 'DUPLICATE'; project: ProjectSessionDescriptor }
  | { status: 'RECONNECT_REQUIRED'; project: ProjectSessionDescriptor }
  | {
      status: 'ERROR';
      code:
        | 'NOT_FOUND'
        | 'NOT_DIRECTORY'
        | 'ACCESS_DENIED'
        | 'INVALID_PATH'
        | 'INVALID_REQUEST'
        | 'WORKSPACE_NAME_MISMATCH'
        | 'RECONNECT_ROOT_MISMATCH'
        | 'STORAGE_WRITE_FAILED';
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

function cleanIdentifier(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 100 ? trimmed : undefined;
}

export function validateWorkspaceSelectionRequest(
  value: unknown,
): { ok: true; value: WorkspaceSelectionRequest } | { ok: false; code: 'INVALID_REQUEST' } {
  if (value === undefined) return { ok: true, value: {} };
  if (!isRecord(value)) return { ok: false, code: 'INVALID_REQUEST' };
  const allowedKeys = new Set(['workspaceName', 'projectName', 'role', 'reconnectProjectId']);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }
  const workspaceName =
    value.workspaceName === undefined ? undefined : cleanName(value.workspaceName, '');
  const projectName = cleanName(value.projectName, '');
  const role = value.role === undefined ? 'OTHER' : value.role;
  const reconnectProjectId =
    value.reconnectProjectId === undefined ? undefined : cleanIdentifier(value.reconnectProjectId);
  if (value.workspaceName !== undefined && !workspaceName) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }
  if (projectName === undefined && value.projectName !== undefined) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }
  if (value.reconnectProjectId !== undefined && !reconnectProjectId) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }
  if (typeof role !== 'string' || !roles.has(role as ProjectRole)) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }
  return {
    ok: true,
    value: {
      ...(workspaceName ? { workspaceName } : {}),
      ...(projectName ? { projectName } : {}),
      role: role as ProjectRole,
      ...(reconnectProjectId ? { reconnectProjectId } : {}),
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
  private workspaceId: string = randomUUID();
  private readonly sessionId = randomUUID();
  private workspace: WorkspaceDescriptor;
  private readonly projects = new Map<string, ProjectSessionDescriptor>();
  private readonly grants = new Map<string, ActiveFolderGrant>();
  private readonly activeRoots = new Map<string, string>();
  private readonly projectRoots = new Map<string, string>();
  private initialized = false;
  private storageStatus: WorkspaceSessionState['storageStatus'] = 'READY';

  public constructor(
    private readonly directories: DirectoryAdapter = defaultDirectoryAdapter,
    workspaceName = 'Local workspace',
    private readonly persistence?: WorkspacePersistence,
  ) {
    this.workspace = { workspaceId: this.workspaceId, name: workspaceName, state: 'ACTIVE' };
  }

  public async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    if (!this.persistence) return;
    const loaded = await this.persistence.load();
    this.storageStatus = loaded.status === 'LOADED' ? 'READY' : loaded.status;
    if (loaded.status !== 'LOADED') return;
    this.workspaceId = loaded.document.workspace.workspaceId;
    this.workspace = { ...loaded.document.workspace };
    for (const persisted of loaded.document.projects) {
      this.projects.set(persisted.projectId, {
        projectId: persisted.projectId,
        workspaceId: persisted.workspaceId,
        name: persisted.name,
        role: persisted.role,
        state: persisted.state,
        sessionState: 'REVOKED',
        grantId: randomUUID(),
        folderState: 'UNKNOWN',
      });
      this.projectRoots.set(persisted.projectId, persisted.canonicalRoot);
    }
    await this.refreshFolderStates();
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public async registerSelectedFolder(
    selectedPath: string,
    request: WorkspaceSelectionRequest = {},
  ): Promise<WorkspaceSelectionResult> {
    await this.initialize();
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

    if (
      this.projects.size > 0 &&
      request.workspaceName &&
      request.workspaceName !== this.workspace.name
    ) {
      return { status: 'ERROR', code: 'WORKSPACE_NAME_MISMATCH' };
    }

    const existingProjectId = this.activeRoots.get(canonicalRoot);
    if (existingProjectId) {
      const existingProject = this.projects.get(existingProjectId);
      if (existingProject) return { status: 'DUPLICATE', project: { ...existingProject } };
    }

    const historicalProjectId = [...this.projectRoots.entries()].find(
      ([, root]) => root === canonicalRoot,
    )?.[0];
    if (historicalProjectId) {
      const historicalProject = this.projects.get(historicalProjectId);
      if (historicalProject?.sessionState === 'REVOKED' && !request.reconnectProjectId) {
        return { status: 'RECONNECT_REQUIRED', project: { ...historicalProject } };
      }
    }

    if (request.reconnectProjectId) {
      const historicalProject = this.projects.get(request.reconnectProjectId);
      if (!historicalProject || historicalProject.workspaceId !== this.workspaceId) {
        return { status: 'ERROR', code: 'RECONNECT_ROOT_MISMATCH' };
      }
      if (historicalProject.sessionState !== 'REVOKED') {
        return { status: 'DUPLICATE', project: { ...historicalProject } };
      }
      if (this.projectRoots.get(historicalProject.projectId) !== canonicalRoot) {
        return { status: 'ERROR', code: 'RECONNECT_ROOT_MISMATCH' };
      }
      const grantId = randomUUID();
      historicalProject.grantId = grantId;
      historicalProject.sessionState = 'ACTIVE';
      historicalProject.folderState = 'AVAILABLE';
      this.activeRoots.set(canonicalRoot, historicalProject.projectId);
      this.grants.set(grantId, {
        grantId,
        sessionId: this.sessionId,
        workspaceId: this.workspaceId,
        projectId: historicalProject.projectId,
        canonicalRoot,
        capability: 'READ_SOURCE',
        state: 'ACTIVE',
      });
      if (!(await this.persistCurrentState())) {
        historicalProject.sessionState = 'REVOKED';
        historicalProject.folderState = 'AVAILABLE';
        this.activeRoots.delete(canonicalRoot);
        this.grants.delete(grantId);
        return { status: 'ERROR', code: 'STORAGE_WRITE_FAILED' };
      }
      return {
        status: 'RECONNECTED',
        state: this.getState(),
        project: { ...historicalProject },
      };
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
      folderState: 'AVAILABLE',
    };
    this.projects.set(projectId, project);
    this.activeRoots.set(canonicalRoot, projectId);
    this.projectRoots.set(projectId, canonicalRoot);
    this.grants.set(grantId, {
      grantId,
      sessionId: this.sessionId,
      workspaceId: this.workspaceId,
      projectId,
      canonicalRoot,
      capability: 'READ_SOURCE',
      state: 'ACTIVE',
    });
    if (!(await this.persistCurrentState())) {
      this.projects.delete(projectId);
      this.activeRoots.delete(canonicalRoot);
      this.projectRoots.delete(projectId);
      this.grants.delete(grantId);
      return { status: 'ERROR', code: 'STORAGE_WRITE_FAILED' };
    }
    return { status: 'REGISTERED', state: this.getState(), project: { ...project } };
  }

  public getState(): WorkspaceSessionState {
    return {
      workspace: { ...this.workspace },
      projects: [...this.projects.values()].map((project) => ({ ...project })),
      activeProjectCount: [...this.projects.values()].filter(
        (project) => project.sessionState === 'ACTIVE',
      ).length,
      registeredProjectCount: this.projects.size,
      readOnly: true,
      storageStatus: this.storageStatus,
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

  public async revokeProject(workspaceId: string, projectId: string): Promise<boolean> {
    await this.initialize();
    const project = this.projects.get(projectId);
    if (!project || project.workspaceId !== workspaceId) return false;
    const grant = this.grants.get(project.grantId);
    const previousState = project.sessionState;
    if (grant) grant.state = 'REVOKED';
    project.sessionState = 'REVOKED';
    const canonicalRoot = this.projectRoots.get(projectId);
    if (canonicalRoot && this.activeRoots.get(canonicalRoot) === projectId) {
      this.activeRoots.delete(canonicalRoot);
    }
    if (!(await this.persistCurrentState())) {
      project.sessionState = previousState;
      if (grant) grant.state = 'ACTIVE';
      if (canonicalRoot) this.activeRoots.set(canonicalRoot, projectId);
      return false;
    }
    return true;
  }

  public async reconnectProject(
    workspaceId: string,
    projectId: string,
  ): Promise<WorkspaceSelectionResult> {
    await this.initialize();
    const project = this.projects.get(projectId);
    const root = this.projectRoots.get(projectId);
    if (!project || project.workspaceId !== workspaceId || !root) {
      return { status: 'ERROR', code: 'RECONNECT_ROOT_MISMATCH' };
    }
    if (project.sessionState === 'ACTIVE') return { status: 'DUPLICATE', project: { ...project } };
    try {
      const canonicalRoot = normalizeCanonicalPath(await this.directories.realpath(root));
      if (canonicalRoot !== root) return { status: 'ERROR', code: 'RECONNECT_ROOT_MISMATCH' };
      if (!(await this.directories.stat(canonicalRoot)).isDirectory()) {
        return { status: 'ERROR', code: 'NOT_DIRECTORY' };
      }
      const grantId = randomUUID();
      const previousGrantId = project.grantId;
      project.grantId = grantId;
      project.sessionState = 'ACTIVE';
      project.folderState = 'AVAILABLE';
      this.activeRoots.set(root, projectId);
      this.grants.set(grantId, {
        grantId,
        sessionId: this.sessionId,
        workspaceId,
        projectId,
        canonicalRoot: root,
        capability: 'READ_SOURCE',
        state: 'ACTIVE',
      });
      if (!(await this.persistCurrentState())) {
        project.grantId = previousGrantId;
        project.sessionState = 'REVOKED';
        this.activeRoots.delete(root);
        this.grants.delete(grantId);
        return { status: 'ERROR', code: 'STORAGE_WRITE_FAILED' };
      }
      return { status: 'RECONNECTED', state: this.getState(), project: { ...project } };
    } catch (error) {
      project.folderState =
        mapFilesystemError(error) === 'ACCESS_DENIED' ? 'INACCESSIBLE' : 'MISSING';
      return { status: 'ERROR', code: mapFilesystemError(error) };
    }
  }

  public async cleanup(): Promise<void> {
    for (const project of this.projects.values()) {
      const grant = this.grants.get(project.grantId);
      if (grant) grant.state = 'REVOKED';
      project.sessionState = 'REVOKED';
    }
    this.activeRoots.clear();
    await this.persistCurrentState();
  }

  private async refreshFolderStates(): Promise<void> {
    await Promise.all(
      [...this.projects.values()].map(async (project) => {
        const root = this.projectRoots.get(project.projectId);
        if (!root) return;
        try {
          const canonical = normalizeCanonicalPath(await this.directories.realpath(root));
          project.folderState =
            canonical === root && (await this.directories.stat(root)).isDirectory()
              ? 'AVAILABLE'
              : 'MISSING';
        } catch (error) {
          project.folderState =
            mapFilesystemError(error) === 'ACCESS_DENIED' ? 'INACCESSIBLE' : 'MISSING';
        }
      }),
    );
  }

  private toPersistedDocument(): PersistedWorkspaceDocument {
    return {
      schemaVersion: WORKSPACE_STORAGE_VERSION,
      workspace: { ...this.workspace },
      projects: [...this.projects.values()].map((project) => ({
        projectId: project.projectId,
        workspaceId: project.workspaceId,
        name: project.name,
        role: project.role,
        state: project.state,
        canonicalRoot: this.projectRoots.get(project.projectId) ?? '',
      })),
    };
  }

  private async persistCurrentState(): Promise<boolean> {
    if (!this.persistence) return true;
    try {
      await this.persistence.save(this.toPersistedDocument());
      this.storageStatus = 'READY';
      return true;
    } catch {
      this.storageStatus = 'WRITE_FAILED';
      return false;
    }
  }
}
