# Task #007-R3 Remediation Report

## Status

Implemented as a focused V0.1 correction on `feature/DEVATLAS-007-workspace-selection`. Task #008 was not started and no merge or promotion was performed.

## Confirmed root causes

- The selection validator converted an omitted `workspaceName` into `Local workspace`. After the first project chose a custom workspace name, every later add-project request compared that fallback value with the authoritative session name and returned `WORKSPACE_NAME_MISMATCH`.
- The registered-project renderer retained the empty-state hero and a full connection form after registration. This consumed central vertical space and left project controls/counts partially below the visible workspace.

## Corrections

- `services/core-engine/src/workspace.ts` now treats `workspaceName` as optional metadata. The first registration may establish the session workspace identity; subsequent registrations omit the name and are accepted into the existing workspace. Explicit conflicting names still return `WORKSPACE_NAME_MISMATCH`, preserving one workspace per session and preventing silent rename.
- `apps/desktop/src/renderer/App.vue` sends `workspaceName` only before the first registration. The registered state displays the authoritative workspace name as non-editable presentation, provides Add project without a second workspace-name field, and retains the existing project role/name controls.
- Registered state visibly reports trusted counts such as `3 registered · 3 active`. Counts update from session state after connect, disconnect, reconnect and refresh; the footer uses the same values.
- Empty and registered dashboard states are separate. The registered state removes the large hero, uses a compact workspace header, keeps project content independently scrollable, and places a small logo/wordmark at the bottom-right above the status bar. Sidebar navigation padding was reduced without changing its collapse or scroll behavior.
- Existing active-root duplicate detection, revoked project history, explicit reconnection and fresh grants remain unchanged.

## External-folder evidence

The focused real-filesystem test creates and removes disposable directories in all three locations:

- repository working tree: `process.cwd()` temporary directory;
- user HOME: `homedir()` temporary directory;
- `/tmp`: `tmpdir()` temporary directory.

All three registered in one workspace with the default realpath/stat adapter. No source files were read or modified.

Interactive Electron acceptance also connected `/Users/apple/Desktop/DevAtlas`, `/Users/apple/backend_mastery_journey` under HOME, and `/tmp/devatlas-r3-c`. The observed transitions were:

| Action | Observed state |
| --- | --- |
| Repository project connected | 1 registered · 1 active |
| HOME project connected | 2 registered · 2 active |
| HOME project disconnected | 2 registered · 1 active |
| `/tmp` project connected | 3 registered · 2 active |
| HOME project reconnected | 3 registered · 3 active |
| Active-folder reselection | Project-specific duplicate message; counts unchanged |
| Native dialog cancellation | “Folder selection cancelled.”; counts unchanged |

The HOME project received a new grant on reconnection. The previous grant remains revoked by the core lifecycle tests.

## Responsive-layout verification

Actual Electron UI verification confirmed:

- registered workspace name and `3 registered · 3 active` counts remain visible without scrolling;
- registered project cards, Add project, role selector and connection action are visible in the central content area;
- project content scrolls independently;
- logo/wordmark is below the project/status content and above the global activity/status bars;
- sidebar, toolbar, inspector, activity panel, status bar, Obsidian Amber colors and collapse control remain present.

The interactive run used the available native Electron window. Separate scripted resize assertions at exactly 1280×800 and 1024×700 were not executed; those breakpoints are covered by the responsive CSS rules and remain an owner follow-up for visual acceptance. No visual result is claimed for those exact dimensions.

## Validation results

- `pnpm check`: exit code 0.
- Blueprint validation: passed; 45 modules, 1,026 entries, 994 original IDs, 32 Jira IDs, 18 phases, product-verified count 0.
- Specification validation: passed; 20 contracts.
- Python specification tests: 26 passed.
- TypeScript tests: 39 passed across the workspace (9 core-engine, 11 desktop, 11 fixture, 3 contracts, 2 configuration and 3 design-tokens); Python plus TypeScript total 65. No prior assertions were removed.
- Formatting, linting, typechecking and all package builds: passed.
- Electron bridge smoke: passed with `DEVATLAS_ELECTRON_SMOKE {"available":true,"methods":["getMetadata","selectFolder","listWorkspace","disconnectProject"]}`.
- Native Electron UI acceptance: performed for the flow and dimensions available in the desktop session; exact 1280×800 and 1024×700 resize runs remain NOT VERIFIED.

## Security and scope

The correction retains sandboxing, context isolation, disabled node integration, web security, trusted IPC sender checks, native dialog authorization, canonical path validation, read-only scoped grants and revocation. It adds no persistence, source scanning, writes, network, AI, Jira or arbitrary renderer path access. All 45 modules, 1,026 entries, 25 specialized agents and 20 contracts remain preserved.

## Files changed

- `services/core-engine/src/workspace.ts`
- `services/core-engine/tests/workspace.test.ts`
- `apps/desktop/src/renderer/App.vue`
- `PROJECT_STATUS.md`
- `docs/TASK_007_R3_REMEDIATION_REPORT.md`

The implementation commit is `0dd965d9686b5da4f77ec4807e33c80759f61aca`; it is pushed to `origin/feature/DEVATLAS-007-workspace-selection`, and GitHub Actions `foundation` completed successfully for that SHA. The final branch remains `feature/DEVATLAS-007-workspace-selection`.
