<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

type ProjectRole = 'FRONTEND' | 'BACKEND' | 'FULL_STACK' | 'OTHER';
interface ProjectSession {
  projectId: string;
  workspaceId: string;
  name: string;
  role: ProjectRole;
  state: 'ACTIVE' | 'STALE' | 'ARCHIVED';
  sessionState: 'ACTIVE' | 'REVOKED';
  grantId: string;
}
interface WorkspaceState {
  workspace?: { workspaceId: string; name: string; state: string };
  projects: ProjectSession[];
  activeProjectCount: number;
  registeredProjectCount: number;
  readOnly: true;
}

const collapsed = ref(false);
const metadata = ref<{
  name: string;
  version: string;
  aiEnabled: boolean;
  jiraConnected: boolean;
} | null>(null);
const workspaceState = ref<WorkspaceState>({
  projects: [],
  activeProjectCount: 0,
  registeredProjectCount: 0,
  readOnly: true,
});
const workspaceName = ref('Local workspace');
const projectName = ref('');
const projectRole = ref<ProjectRole>('OTHER');
const operationMessage = ref('');
const operationError = ref('');
const isConnecting = ref(false);
const desktopAvailable = ref(false);
const activeProjectCount = computed(() => workspaceState.value.activeProjectCount);
const requiredBridgeMethods = [
  'getMetadata',
  'selectFolder',
  'listWorkspace',
  'disconnectProject',
] as const;
const groups = [
  { label: 'Workspace', icon: '⌂' },
  { label: 'Intelligence', icon: '✦' },
  { label: 'Developer Tools', icon: '⌘' },
  { label: 'Planning & Verification', icon: '✓' },
  { label: 'Knowledge', icon: '▤' },
  { label: 'AI Engineering', icon: '◎' },
  { label: 'Administration', icon: '⚙' },
];
onMounted(async () => {
  const bridge = getDesktopBridge();
  if (!bridge) {
    operationError.value =
      'Desktop bridge unavailable. Launch `pnpm dev:desktop`; browser preview cannot open local folders.';
    return;
  }
  desktopAvailable.value = true;
  metadata.value = await bridge.getMetadata();
  await refreshWorkspace();
});

function getDesktopBridge(): Window['devatlas'] | undefined {
  const bridge = window.devatlas;
  if (!bridge) return undefined;
  return requiredBridgeMethods.every((method) => typeof bridge[method] === 'function')
    ? bridge
    : undefined;
}

async function refreshWorkspace(): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge) return;
  try {
    workspaceState.value = (await bridge.listWorkspace()) as WorkspaceState;
  } catch {
    operationError.value = 'The workspace session could not be read.';
  }
}

async function connectProject(): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge || isConnecting.value) return;
  isConnecting.value = true;
  operationMessage.value = '';
  operationError.value = '';
  try {
    const result = (await bridge.selectFolder({
      workspaceName: workspaceName.value,
      ...(projectName.value.trim() ? { projectName: projectName.value.trim() } : {}),
      role: projectRole.value,
    })) as {
      status?: string;
      code?: string;
      state?: WorkspaceState;
      project?: ProjectSession;
    };
    if (result.status === 'CANCELLED') operationMessage.value = 'Folder selection cancelled.';
    else if (result.status === 'DUPLICATE')
      operationError.value = `${result.project?.name ?? 'That project'} is already connected to this workspace.`;
    else if (result.status === 'RECONNECT_REQUIRED')
      operationError.value = `${result.project?.name ?? 'That project'} was disconnected. Use Reconnect to authorize its folder again.`;
    else if (result.status === 'WORKSPACE_NAME_MISMATCH')
      operationError.value = `This session uses workspace "${workspaceState.value.workspace?.name ?? 'Local workspace'}". Start a new session to use another workspace name.`;
    else if (result.status === 'ERROR')
      operationError.value = `Folder selection failed: ${result.code ?? 'unknown error'}.`;
    else if ((result.status === 'REGISTERED' || result.status === 'RECONNECTED') && result.state) {
      workspaceState.value = result.state;
      projectName.value = '';
      operationMessage.value =
        result.status === 'RECONNECTED'
          ? 'Project reconnected with a new read-only grant for this desktop session.'
          : 'Project connected for this desktop session only.';
    } else operationError.value = 'The desktop returned an invalid workspace response.';
  } catch {
    operationError.value = 'The folder could not be connected.';
  } finally {
    isConnecting.value = false;
  }
}

async function reconnectProject(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge || isConnecting.value) return;
  isConnecting.value = true;
  operationMessage.value = '';
  operationError.value = '';
  try {
    const result = (await bridge.selectFolder({
      workspaceName: workspaceState.value.workspace?.name ?? workspaceName.value,
      projectName: project.name,
      role: project.role,
      reconnectProjectId: project.projectId,
    })) as { status?: string; code?: string; state?: WorkspaceState };
    if (result.status === 'CANCELLED')
      operationMessage.value = 'Reconnection cancelled; project state unchanged.';
    else if (result.status === 'RECONNECTED' && result.state) {
      workspaceState.value = result.state;
      operationMessage.value = `${project.name} reconnected with a new read-only grant.`;
    } else if (result.status === 'ERROR' && result.code === 'RECONNECT_ROOT_MISMATCH') {
      operationError.value = 'Select the original project folder to reconnect this project.';
    } else if (result.status === 'DUPLICATE') {
      operationError.value = `${project.name} is already connected to this workspace.`;
    } else {
      operationError.value = `Reconnection failed: ${result.code ?? 'unknown error'}.`;
    }
  } catch {
    operationError.value = 'The project could not be reconnected.';
  } finally {
    isConnecting.value = false;
  }
}

async function disconnectProject(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge) return;
  operationMessage.value = '';
  operationError.value = '';
  try {
    workspaceState.value = (await bridge.disconnectProject({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
    })) as WorkspaceState;
    operationMessage.value = `${project.name} disconnected; its read-only grant was revoked.`;
  } catch {
    operationError.value = 'The project could not be disconnected.';
  }
}
</script>

<template>
  <div class="shell">
    <header class="toolbar">
      <div class="wordmark" aria-label="DevAtlas AI">
        <img src="/branding/devatlas-logo.png" alt="" />
        <span>Dev<span>Atlas</span> <small>AI</small></span>
      </div>
      <div class="toolbar-title">Engineering intelligence workspace</div>
      <div class="toolbar-state">Local-first · Read-only</div>
    </header>
    <div class="body" :class="{ 'sidebar-collapsed': collapsed }">
      <aside class="sidebar" :class="{ collapsed }">
        <div class="brand-header">
          <img src="/branding/devatlas-logo.png" alt="DevAtlas AI" />
          <div v-if="!collapsed" class="brand-copy">
            <strong>DevAtlas AI</strong>
            <span>See it execute.</span>
          </div>
        </div>
        <button
          class="collapse"
          type="button"
          :aria-label="collapsed ? 'Expand navigation' : 'Collapse navigation'"
          @click="collapsed = !collapsed"
        >
          {{ collapsed ? '›' : '‹' }}
        </button>
        <nav aria-label="Primary navigation">
          <section v-for="group in groups" :key="group.label" class="nav-group">
            <h2 v-if="!collapsed">{{ group.label }}</h2>
            <button class="nav-item" type="button" disabled :title="`${group.label} planned`">
              <span class="nav-icon" aria-hidden="true">{{ group.icon }}</span><span
                v-if="!collapsed"
                >{{ group.label }}</span
              >
            </button>
          </section>
        </nav>
      </aside>
      <main class="workspace">
        <header class="workspace-header">
          <img class="welcome-logo" src="/branding/devatlas-logo.png" alt="DevAtlas AI logo" />
          <p class="eyebrow">WELCOME</p>
          <h1>DevAtlas AI</h1>
          <p class="tagline">Don't just read your code. See it execute.</p>
        </header>
        <div class="project-content">
          <div class="welcome">
            <h2>{{ activeProjectCount ? 'Registered projects' : 'No project connected' }}</h2>
            <p v-if="!workspaceState.registeredProjectCount">
              Select a local folder to register a read-only session grant. DevAtlas will not index
              source files or attach a runtime session in this increment.
            </p>
            <div v-else class="project-list" aria-label="Registered projects">
              <article
                v-for="project in workspaceState.projects"
                :key="project.projectId"
                class="project-card"
              >
                <div>
                  <strong>{{ project.name }}</strong>
                  <span
                    >{{ project.role.replace('_', ' ') }} ·
                    {{
                      project.sessionState === 'ACTIVE' ? 'Read-only grant active' : 'Grant revoked'
                    }}</span
                  >
                </div>
                <button
                  v-if="project.sessionState === 'ACTIVE'"
                  type="button"
                  @click="disconnectProject(project)"
                >
                  Disconnect
                </button>
                <button v-else type="button" @click="reconnectProject(project)">Reconnect</button>
              </article>
            </div>
            <form class="connect-form" @submit.prevent="connectProject">
              <label>Workspace name<input v-model="workspaceName" maxlength="120" /></label>
              <label
                >Project name <span>(optional)</span><input v-model="projectName" maxlength="120"
              /></label>
              <label
                >Project role<select v-model="projectRole">
                  <option value="OTHER">Other</option>
                  <option value="FRONTEND">Frontend</option>
                  <option value="BACKEND">Backend</option>
                  <option value="FULL_STACK">Full-stack</option>
                </select></label
              >
              <button
                class="primary-action"
                type="submit"
                :disabled="isConnecting || !desktopAvailable"
              >
                {{ isConnecting ? 'Waiting for folder…' : 'Connect local folder' }}
              </button>
            </form>
            <p v-if="operationMessage" class="operation-message" role="status">
              {{ operationMessage }}
            </p>
            <p v-if="operationError" class="operation-error" role="alert">{{ operationError }}</p>
            <div class="status-grid">
              <div><strong>AI</strong><span>Disabled</span></div>
              <div><strong>Jira</strong><span>Not connected</span></div>
              <div><strong>Source</strong><span>Read-only</span></div>
            </div>
            <small v-if="metadata"
              >{{ metadata.name }} {{ metadata.version }} · No service health claim</small
            >
          </div>
        </div>
      </main>
      <aside class="inspector" aria-label="Inspector">
        <h2>Inspector</h2>
        <p>Nothing selected.</p>
      </aside>
    </div>
    <section class="bottom-panel" aria-label="Bottom panel">
      <span>Activity panel · Planned</span>
    </section>
    <footer class="statusbar">
      <span>{{ workspaceState.readOnly ? 'Read-only session' : 'Session unavailable' }}</span><span
        >{{ activeProjectCount }} connected projects</span
      >
    </footer>
  </div>
</template>

<style>
@import url('@devatlas/design-tokens/tokens.css');
* {
  box-sizing: border-box;
}
body {
  margin: 0;
  min-width: 0;
  height: 100vh;
  overflow: hidden;
  background: var(--da-color-background);
  color: var(--da-color-text-primary);
  font-family: var(--da-font-interface);
}
button {
  font: inherit;
}
.shell,
#app {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}
.shell {
  display: grid;
  grid-template-rows: 56px minmax(0, 1fr) minmax(42px, auto) 28px;
  overflow: hidden;
  background: var(--da-color-background);
}
.toolbar,
.statusbar {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 0 20px;
  border-bottom: 1px solid var(--da-color-border);
  background: var(--da-color-sidebar);
}
.wordmark {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--da-color-primary);
  font-weight: 700;
  letter-spacing: 0.04em;
}
.wordmark img {
  width: 24px;
  height: 24px;
  object-fit: cover;
  border-radius: 5px;
}
.wordmark small {
  color: var(--da-color-primary);
  font-size: 10px;
  letter-spacing: 0.12em;
}
.wordmark span {
  color: var(--da-color-text-primary);
}
.toolbar-title {
  color: var(--da-color-text-secondary);
  font-size: 13px;
}
.toolbar-state {
  margin-left: auto;
  color: var(--da-color-success);
  font-size: 12px;
}
.body {
  min-height: 0;
  min-width: 0;
  display: grid;
  grid-template-columns: 220px 1fr 240px;
  overflow: hidden;
}
.body.sidebar-collapsed {
  grid-template-columns: 64px minmax(0, 1fr) 240px;
}
.sidebar,
.inspector,
.bottom-panel {
  min-width: 0;
  min-height: 0;
  background: var(--da-color-sidebar);
  border-right: 1px solid var(--da-color-border);
}
.sidebar.collapsed {
  width: 64px;
}
.sidebar {
  overflow-y: auto;
  overflow-x: hidden;
}
.brand-header {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 12px;
  border-bottom: 1px solid var(--da-color-border);
}
.brand-header img {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  object-fit: cover;
  border-radius: 7px;
}
.brand-copy {
  min-width: 0;
  display: grid;
  gap: 2px;
}
.brand-copy strong {
  color: var(--da-color-text-primary);
  font-size: 13px;
}
.brand-copy span {
  color: var(--da-color-text-secondary);
  font-size: 10px;
}
.sidebar.collapsed .brand-header {
  justify-content: center;
  padding-inline: 8px;
}
.collapse {
  float: right;
  margin: 12px;
  border: 1px solid var(--da-color-border);
  background: transparent;
  color: var(--da-color-text-primary);
  cursor: pointer;
}
.sidebar nav {
  padding: 24px 12px;
  clear: both;
}
.nav-group h2,
.inspector h2 {
  margin: 12px 8px;
  color: var(--da-color-text-secondary);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.nav-item {
  width: 100%;
  padding: 10px 8px;
  border: 0;
  background: transparent;
  color: var(--da-color-text-secondary);
  text-align: left;
  cursor: not-allowed;
  display: flex;
  align-items: center;
  gap: 9px;
  border-radius: var(--da-radius-sm);
}
.nav-item:hover {
  background: var(--da-color-hover);
  color: var(--da-color-text-primary);
}
.nav-icon {
  width: 20px;
  flex: 0 0 20px;
  color: var(--da-color-primary);
  text-align: center;
}
.nav-item:focus-visible,
.collapse:focus-visible {
  outline: 3px solid var(--da-color-primary);
  outline-offset: 2px;
}
.workspace {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  align-content: start;
  justify-items: center;
  gap: 18px;
  padding: 32px 48px 28px;
}
.workspace-header,
.project-content {
  min-width: 0;
  width: min(100%, 620px);
}
.workspace-header {
  flex: 0 0 auto;
}
.project-content {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.workspace-header .welcome-logo {
  display: block;
  margin: 0 auto;
}
.welcome {
  width: 100%;
}
.welcome-logo {
  width: 88px;
  height: 88px;
  object-fit: cover;
  border-radius: 18px;
  box-shadow:
    0 0 0 1px var(--da-color-border),
    0 12px 32px rgb(0 0 0 / 28%);
}
.eyebrow {
  color: var(--da-color-primary);
  font-size: 12px;
  letter-spacing: 0.12em;
}
.workspace-header h1 {
  font-size: 40px;
  margin: 8px 0 16px;
}
.welcome h2 {
  margin: 28px 0 10px;
  font-size: 18px;
}
.workspace-header .tagline {
  margin: -8px 0 0;
  color: var(--da-color-primary) !important;
  font-family: var(--da-font-code);
  font-size: 13px;
}
.welcome p:not(.eyebrow) {
  color: var(--da-color-text-secondary);
  line-height: 1.6;
}
.status-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 28px 0;
}
.status-grid div {
  border: 1px solid var(--da-color-border);
  background: var(--da-color-surface);
  border-radius: var(--da-radius-md);
  padding: 14px;
}
.status-grid strong,
.status-grid span {
  display: block;
}
.connect-form {
  display: grid;
  gap: 10px;
  margin: 20px 0;
  padding: 16px;
  border: 1px solid var(--da-color-border);
  background: var(--da-color-surface);
  border-radius: var(--da-radius-md);
}
.connect-form label {
  display: grid;
  gap: 5px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.connect-form label span {
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.connect-form input,
.connect-form select {
  min-height: 34px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-background);
  color: var(--da-color-text-primary);
  padding: 6px 9px;
}
.primary-action,
.project-card button {
  border: 1px solid var(--da-color-primary);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-primary);
  color: #101010;
  cursor: pointer;
  font-weight: 700;
  padding: 8px 12px;
}
.primary-action:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.project-list {
  display: grid;
  gap: 8px;
}
.project-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
}
.project-card div {
  min-width: 0;
  display: grid;
  gap: 4px;
}
.project-card span {
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.project-card button {
  flex: 0 0 auto;
  background: transparent;
  color: var(--da-color-primary);
}
.operation-message,
.operation-error {
  margin: 10px 0;
  font-size: 12px;
}
.operation-message {
  color: var(--da-color-success);
}
.operation-error {
  color: var(--da-color-error);
}
.status-grid span {
  margin-top: 6px;
  color: var(--da-color-text-secondary);
  font-size: 13px;
}
.inspector {
  padding: 18px;
  overflow: auto;
  border-left: 1px solid var(--da-color-border);
  border-right: 0;
}
.inspector p {
  color: var(--da-color-text-secondary);
  font-size: 13px;
}
.bottom-panel {
  padding: 12px 20px;
  border-top: 1px solid var(--da-color-border);
  border-right: 0;
  color: var(--da-color-text-secondary);
  font-size: 12px;
  overflow: auto;
}
.statusbar {
  justify-content: space-between;
  border-top: 1px solid var(--da-color-border);
  border-bottom: 0;
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
@media (max-width: 980px) {
  .body {
    grid-template-columns: 176px minmax(0, 1fr) 200px;
  }
  .body.sidebar-collapsed {
    grid-template-columns: 64px minmax(0, 1fr) 200px;
  }
  .workspace {
    padding: 28px;
  }
  .workspace-header h1 {
    font-size: 32px;
  }
}
</style>
