# DEVATLAS-007 — Secure workspace selection and capability-based folder grants

Date: 2026-12-02
Status: Implementation complete; manual desktop acceptance and review pending.
Branch: `feature/DEVATLAS-007-workspace-selection`
Base: `origin/dev` Task #006 merge `acc5654e6962beb5e1a626b4d3967f17f1d3fcb9`

## Implementation

Implemented a session-only workspace boundary for feature IDs 1.01 and 1.17. Native Electron directory selection is handled in the main process. The selected path is canonicalized and checked as a directory before registration; renderer metadata is strictly validated and cannot contain a path field. Multiple canonical roots are supported and duplicate canonical roots are rejected.

`services/core-engine/src/workspace.ts` owns workspace/project descriptors, session-bound opaque `READ_SOURCE` grants, workspace/project scope checks, revocation and cleanup. `apps/desktop/src/main/workspace-ipc.ts` exposes only `workspace.selectFolder`, `workspace.list` and `workspace.disconnect`, with main-frame and trusted-origin checks. The preload has no generic `ipcRenderer`, filesystem, shell or arbitrary read/write method.

The Vue dashboard presents actual session projects, role, active/revoked state, connected count, cancellation, duplicate and error messages, and a read-only/session-only indicator. Browser preview remains graceful when preload is absent. No source files are read or modified.

## Security boundaries and limitations

- context isolation, sandbox, disabled node integration, web security, navigation restrictions and denied permission requests remain enabled;
- packaged mode ignores `DEVATLAS_RENDERER_URL` and production navigation is restricted to the bundled renderer file URL;
- development IPC accepts only the approved loopback renderer origin;
- grants are opaque, session-bound, workspace/project-scoped and revoked on disconnect/window cleanup;
- canonical root selection uses `realpath`; file-open-time containment, symlink replacement protection, TOCTOU defense and OS-level enforcement remain deferred to later work;
- no persistence, source traversal, writes, commands, network, AI, Jira or employer repository access was introduced.

Decision record: `docs/adr/ADR-0043-workspace-selection-and-session-grants.md`. Traceability: `docs/PHASE_1_TRACEABILITY.md`. Learning: `docs/learning/PHASE_1_007_WORKSPACE_GRANTS.md`.

## Tests

Targeted results before the final full check:

| Command                                    | Result                                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `pnpm --filter @devatlas/core-engine test` | exit 0; 6 tests passed                                                                     |
| `pnpm --filter @devatlas/desktop test`     | exit 0; 9 tests passed                                                                     |
| core/desktop typechecks                    | exit 0                                                                                     |
| `pnpm fixture:test:allure`                 | exit 0; 13 tests passed                                                                    |
| `pnpm fixture:report`                      | exit 0; optional HTML report generated                                                     |
| `pnpm check`                               | exit 0; 26 Python and 34 TypeScript tests passed; lint, format, typecheck and build passed |

The 34 standard TypeScript tests comprise 2 configuration, 3 contracts, 3 design-token, 6 core-engine, 9 desktop and 11 fixture tests. The pre-existing 52 standard tests remain represented by the original 26 Python and 26 TypeScript assertions; Task #007 adds eight focused tests without weakening them. The fixture continues to execute once through recursive `pnpm test`; no explicit duplicate fixture command was added to `pnpm check`.

Coverage includes native dialog cancellation, strict payload/version rejection, missing/non-directory/access-denied paths, canonical duplicate detection, multiple roots, symlink-alias normalization, session binding, unknown/wrong-scope/revoked grants, cleanup, unauthorized frames, remote/file-origin restrictions and production renderer URL policy. GUI/manual selection was not executed in this headless verification context.

## Manual desktop acceptance

From the repository root:

```sh
nvm use 24.15.0
pnpm install --frozen-lockfile
pnpm dev:desktop
```

In the standalone Electron window, click **Connect local folder**, select `fixtures/express-demo/`, choose a role, and confirm the project appears with a read-only grant. Select a second disposable local directory (for example, a temporary directory created outside the repository) and confirm both appear. Select the first directory again to confirm the duplicate message; cancel the dialog to confirm cancellation; disconnect and confirm the active count decreases and the grant is revoked. No employer repository is required.

## Scope preservation and remaining work

Blueprint and foundation scope remains unchanged: 45 modules, 1,026 entries, 994 original IDs, 32 Jira IDs, 25 specialized agents, 18 phases and 20 contracts. Optional Allure, the Express fixture and official branding remain intact. Task #008 persistence, Task #009 bounded observations and Task #011 module registry were not started.

Final commit SHA, push verification and remote CI status are added after final validation. Proposed PR title: `feat(DEVATLAS-007): implement secure workspace selection and folder grants` targeting `dev`.

## Final validation evidence

- Implementation commit: `bebed583aa29f5a1a6bdb0c8638cc87da1360d87`.
- A fresh detached worktree at that exact SHA completed `pnpm install --frozen-lockfile` and `pnpm check` with exit code 0, producing the same 26 Python and 34 standard TypeScript passing tests and successful builds.
- GitHub Actions `foundation` for that SHA completed successfully: run `46832292168`, job `143292105583`.
- The branch was pushed to `origin/feature/DEVATLAS-007-workspace-selection`. A later report-only documentation commit may change the branch tip; the final branch SHA is reported separately with push verification.
