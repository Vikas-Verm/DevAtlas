# Task #007-R2 Remediation Report

## Status

Implemented on `feature/DEVATLAS-007-workspace-selection`. The remediation addresses the two owner-reported issues without starting Task #008: stale duplicate detection after disconnect and loss of the central workspace heading during multi-project use.

## Confirmed root causes

1. `WorkspaceSessionManager` used one canonical-root map for both active authorization and historical registrations. `revokeProject()` changed the grant/project state but did not remove the root from that map, so a disconnected project could incorrectly continue to produce `DUPLICATE`.
2. The renderer placed the branding header and all project content in one scrolling `.workspace` container. As projects accumulated, the heading could scroll out of view.

## Corrections

- `services/core-engine/src/workspace.ts` now keeps `activeRoots` separate from `projectRoots` history. Disconnect removes only the active-root index; the revoked project and old grant remain in history.
- A normal selection of a revoked root returns `RECONNECT_REQUIRED`. The renderer provides `Reconnect`, opens the native directory dialog again, and the manager requires the selected canonical root to match the intended revoked project.
- Reconnection creates a new opaque grant and leaves the previous grant `REVOKED`. Symlink/alias selections still resolve to the same canonical root and cannot bypass active duplicate detection.
- Distinct roots register normally after another project is disconnected. Workspace-name changes after the first registration return `WORKSPACE_NAME_MISMATCH` instead of being silently ignored.
- Session state now reports `activeProjectCount` and `registeredProjectCount`; the UI displays revoked history and active/revoked actions accurately.
- `apps/desktop/src/renderer/App.vue` separates `.workspace-header` from independently scrolling `.project-content`, preserving the fixed shell, sidebar, inspector and status areas.

## Files changed

- `services/core-engine/src/workspace.ts`
- `services/core-engine/tests/workspace.test.ts`
- `apps/desktop/src/renderer/App.vue`
- `PROJECT_STATUS.md`
- `docs/TASK_007_R2_REMEDIATION_REPORT.md`

## Verification

Targeted core and desktop checks passed after correction:

- Core engine: 8 tests passed.
- Desktop: 11 tests passed across 4 files.
- Full `pnpm check`: exit code 0.
  - Blueprint: 45 modules, 1,026 entries, 994 original IDs, 32 Jira IDs, 18 phases; product verified count remains 0.
  - Specification validation: 20 contracts; exit code 0.
  - Python specification tests: 26 passed.
  - TypeScript workspace tests: 38 passed across packages/services/apps/fixture. This is the prior 36 TypeScript tests plus 2 focused reconnection tests; no existing assertions were removed.
  - Formatting, linting, typechecking and builds: passed.
- Standalone Electron smoke: passed with
  `DEVATLAS_ELECTRON_SMOKE {"available":true,"methods":["getMetadata","selectFolder","listWorkspace","disconnectProject"]}`.
  This verifies the actual built Electron preload bridge; native folder selection and multi-project acceptance remain owner GUI checks.
- The smoke run used `pnpm dev:desktop`; the development server selected `http://127.0.0.1:5174/` because port 5173 was already occupied.

## Manual acceptance sequence

Run `pnpm dev:desktop`, enter a workspace name, project name and role, then:

1. Connect disposable folder A and folder B.
2. Select A again and confirm the error identifies the already-connected project without exposing its path.
3. Disconnect B; confirm it remains in registered history with `Reconnect` and the active count decreases.
4. Connect a distinct disposable folder C.
5. Choose `Reconnect` for B and select B again in the native dialog. Confirm a new active grant is issued.
6. Cancel a reconnect and confirm state is unchanged. Selecting a different folder for B must fail with a root-mismatch message.
7. Use a symlink to active A, where supported, and confirm duplicate detection remains canonical.

Use only disposable local directories such as `/tmp/devatlas-007-a`, `/tmp/devatlas-007-b` and `/tmp/devatlas-007-c`. The implementation performs no source scanning, writes, persistence, network access or employer-repository access.

## Remaining limitations

Native dialog interaction, symlink behavior on every supported OS, and visual small-window layout were not automated in this headless run. Realpath/TOCTOU hardening, persistent workspace storage, production filesystem enforcement and managed core-engine integration remain later Phase 1 work. No product feature status was promoted to `VERIFIED`.

The implementation commit was `df3ad40185bb14bed2b158d3c0691816252310fe`, and that SHA was pushed to `origin/feature/DEVATLAS-007-workspace-selection`. GitHub Actions check `foundation` completed successfully for this SHA. A subsequent documentation-only commit may update this report; the final branch SHA is supplied in the handoff. No merge into `dev`, `stage` or `master` was performed, and Task #008 was not started.
