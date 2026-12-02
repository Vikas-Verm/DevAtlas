# Task #008 Completion Report — Workspace Persistence, Safe Reconnection and Compact UX

## Status

Implementation is complete on `feature/DEVATLAS-008-workspace-persistence`, based on the verified merged Task #007 baseline in `origin/dev` (`d14fe71e5f1a54dd0123f8acc21097860c6ff85f`). The branch is not merged into `dev`. Task #009 and the module registry were not started.

The implementation is evidence-backed for core persistence, restoration, authorization and IPC behavior. Full interactive multi-folder restart acceptance and responsive visual inspection remain owner-manual checks.

## Storage and lifecycle

- Added `services/core-engine/src/workspace-persistence.ts`, a strict version-1 persistence adapter with application-owned JSON storage, validation, temporary-file write and atomic rename.
- Electron uses `app.getPath('userData')/workspace-state.json`; `DEVATLAS_USER_DATA_DIR` is available only for non-packaged development/test isolation.
- Persisted: workspace identity/name, project identity/name/role/state and canonical root.
- Not persisted: session ID, grant IDs, active grants or authorization tokens.
- Restart restoration preserves registered metadata and stable IDs but marks all projects revoked/disconnected. Direct reconnection uses the trusted stored root, revalidates `realpath` and directory status, then issues a fresh grant. Missing, inaccessible or changed roots return a failure requiring explicit native-picker recovery.
- Corrupt, missing and unsupported storage fail closed without creating authorization. Write failures roll back in-memory mutations and report `STORAGE_WRITE_FAILED`.
- ADR: `docs/adr/ADR-0044-workspace-metadata-persistence.md`. SQLite remains the approved long-term canonical direction in ADR-0009/0021; this JSON adapter is an explicit transitional boundary, not a claim that production SQLite is implemented.

## IPC and security

Added the allowlisted `workspace.reconnect` operation and preload method. Existing sender/frame/origin validation, context isolation, sandbox, disabled node integration, web security, navigation restrictions and native initial folder selection remain unchanged. The renderer receives descriptors, never arbitrary filesystem authority or storage access. No source scanning, writes, commands, network, AI or Jira access was added.

Remaining limitations include file-open containment, symlink replacement and TOCTOU hardening, which remain future work as documented by ADR-0043.

## UI corrections

- Active cards use a green success-token left border/status dot plus text labels and read-only state; disconnected cards use neutral styling and Reconnect/Choose folder actions.
- Reconnect first uses the trusted stored project ID/root without reopening the picker. Picker fallback is explicit when identity or accessibility cannot be verified.
- Sidebar branding and collapse control are fixed; navigation scrolls independently with compact spacing.
- Existing compact workspace header, counts, independent project scrolling, fixed toolbar/status bar and Obsidian Amber theme are preserved.

## Verification

| Command | Result |
|---|---|
| `pnpm --filter @devatlas/core-engine test -- --run` | PASS; 11 tests |
| `pnpm test` | PASS; 67 tests total: 26 Python + 41 TypeScript |
| `pnpm check` | PASS; exit code 0; blueprint 45 modules/1,026 entries/994 original/32 Jira; 20 contracts; format, lint, typecheck, tests and builds passed |
| `DEVATLAS_ELECTRON_SMOKE=1 DEVATLAS_USER_DATA_DIR=/tmp/devatlas-task008-smoke pnpm dev:desktop` | PASS; bridge available with `getMetadata`, `selectFolder`, `listWorkspace`, `disconnectProject`, `reconnectProject` |

The first sandboxed smoke attempt could not bind localhost (`listen EPERM`); the authorized host retry passed. The host had port 5173 occupied, so Vite selected 5174 while the existing launcher continued; this is recorded as an environment limitation for manual startup verification. No full interactive folder-dialog/restart GUI sequence was claimed here.

The standard recursive test command executes the fixture once through its workspace test script; no extra explicit fixture test is included in `pnpm check`.

## Files changed

- `services/core-engine/src/workspace.ts`
- `services/core-engine/src/workspace-persistence.ts`
- `services/core-engine/src/index.ts`
- `services/core-engine/tests/workspace.test.ts`
- `apps/desktop/src/main/main.ts`
- `apps/desktop/src/main/workspace-ipc.ts`
- `apps/desktop/src/preload/preload.cts`
- `apps/desktop/src/renderer/env.d.ts`
- `apps/desktop/src/renderer/App.vue`
- `apps/desktop/tests/workspace-ipc.test.ts`
- `docs/adr/ADR-0044-workspace-metadata-persistence.md`
- `docs/learning/PHASE_1_008_WORKSPACE_PERSISTENCE.md`
- `PROJECT_STATUS.md`

Generated `dist`, logs, storage files and temporary test directories are not committed.

## Manual acceptance

1. Run `DEVATLAS_USER_DATA_DIR=/tmp/devatlas-task008-owner pnpm dev:desktop`.
2. Connect three disposable empty folders outside the repository; confirm `3 registered · 3 active`.
3. Disconnect one; confirm `3 registered · 2 active` and its neutral disconnected card.
4. Click Reconnect; confirm the unchanged folder reconnects without a picker and receives a new grant.
5. Move/remove a registered folder; confirm direct reconnect fails with recovery guidance, then use Choose folder and the native dialog.
6. Quit and restart using the same data directory; confirm metadata and IDs remain, all projects are disconnected, and no previous grant works.
7. Exercise expanded/collapsed sidebar at 1440×900, 1280×800 and 1024×700 or the documented minimum.

## Remaining limitations and recommendation

The transitional JSON adapter must be migrated to the approved SQLite canonical store in a future storage increment with validated migration tests. OS-level file authorization, file-open containment, symlink replacement protection, TOCTOU defense, source observations and the centralized 45-module registry remain future work. Recommended next task is Task #009 bounded, read-only project observations after owner/architect review and merge of this branch.

Final implementation commit: `52df6c2c8a3397876ced6508ce76ff1de76d0fa1`. It was pushed successfully to `origin/feature/DEVATLAS-008-workspace-persistence` at the same SHA. A follow-up documentation-only commit may update this report; remote CI is not claimed as passed because no remote run was observed in this session.
