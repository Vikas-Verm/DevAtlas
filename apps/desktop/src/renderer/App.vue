<script setup lang="ts">
import { onMounted, ref } from 'vue';

const collapsed = ref(false);
const metadata = ref<{
  name: string;
  version: string;
  aiEnabled: boolean;
  jiraConnected: boolean;
} | null>(null);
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
  if (window.devatlas) metadata.value = await window.devatlas.getMetadata();
});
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
        <div class="welcome">
          <img class="welcome-logo" src="/branding/devatlas-logo.png" alt="DevAtlas AI logo" />
          <p class="eyebrow">WELCOME</p>
          <h1>DevAtlas AI</h1>
          <p class="tagline">Don't just read your code. See it execute.</p>
          <h2>No project connected</h2>
          <p>
            Connect a local project when the workspace foundation is ready. DevAtlas has not indexed
            source files or attached a runtime session.
          </p>
          <div class="status-grid">
            <div><strong>AI</strong><span>Disabled</span></div>
            <div><strong>Jira</strong><span>Not connected</span></div>
            <div><strong>Source</strong><span>Read-only</span></div>
          </div>
          <small v-if="metadata"
            >{{ metadata.name }} {{ metadata.version }} · No service health claim</small
          >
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
      <span>Ready for local setup</span><span>0 connected projects</span>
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
  overflow: auto;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 48px;
}
.welcome {
  max-width: 620px;
  width: min(100%, 620px);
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
.welcome h1 {
  font-size: 40px;
  margin: 8px 0 16px;
}
.welcome h2 {
  margin: 28px 0 10px;
  font-size: 18px;
}
.tagline {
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
  .welcome h1 {
    font-size: 32px;
  }
}
</style>
