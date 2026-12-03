# Task #009 Completion Report — Bounded Project Observations and Workspace UX

## Baseline and status

Task #008 was verified merged into `origin/dev` at `f6aa09e7e00712969182de6cdb2815c339305f47`. The existing `feature/DEVATLAS-009-project-observations` branch was clean and had no unique commits; it was fast-forwarded to that baseline. Task #009 implementation is complete on that branch and is not merged into `dev`.

The centralized module registry, Task #010, AST indexing, production persistence migration and AI/Jira integrations were not started.

## Observation implementation

- `services/core-engine/src/observations.ts` adds a deterministic read-only `ProjectObservationService`.
- Authorization requires the active session grant, session ID, workspace ID, project ID and `READ_SOURCE` capability before any filesystem read.
- The trusted canonical root is re-realpathed and checked as a directory before traversal; each traversal step rechecks authorization.
- Traversal uses async directory iteration, skips symlinks, `.git` contents, `node_modules`, build/cache/coverage directories, `.env` files, private-key extensions and special files.
- Defaults: depth 4, 2,000 entries, 64 KiB per manifest, 512 KiB total manifest content, 5-second deadline. Results report `COMPLETED`, `PARTIAL`, `FAILED` or `CANCELLED` and include limits/errors.
- Supported evidence: counts, extension distribution, TypeScript/JavaScript/Vue/Python hints, `package.json`/`pyproject.toml`/`requirements.txt` detection, declared Express/Vue/React/Angular/Quasar/Python framework dependencies, Git marker and timestamp. Manifest findings explicitly say they are declarations only.
- No source execution, AST parsing, commands, network, AI calls, writes or employer repository access was added.

Synthetic verification observed a project containing `package.json`, TypeScript and Vue files: 3 files, 1 directory, TypeScript/Vue language hints, declared Express/Vue frameworks and a Git marker. `.env`, `node_modules` content and an outside-root symlink were excluded.

## IPC and Inspector

Added the allowlisted `workspace.observe` IPC operation and `observeProject` preload method. The renderer can request observation only with the trusted project descriptor and opaque grant ID; it cannot submit a path. The Inspector displays actual status, counts, language hints, declared frameworks, manifest paths, Git marker and partial-limit state. Disconnected projects cannot initiate observation.

## Five workspace UX corrections

1. Sidebar branding and collapse control are integrated into a compact fixed header; only the navigation region scrolls, with approximately 34px navigation rows.
2. The empty workspace uses a 58px logo, compact title/form spacing and a visible primary Connect button at supported desktop sizes.
3. AI Disabled, Jira Disconnected and Source Read-only are now a persistent integration-status strip above the activity/status bars, independent of project-list length.
4. Add project is an accessible modal with a read-only workspace name, focus restoration, Tab trapping, Escape cancellation, retained values on picker cancellation and the existing trusted native picker action.
5. Registered workspace heading/counts now live inside the naturally scrolling project content, use compact sizing, and say `Saved workspace · Session-based read-only access`.

## Launcher correction

`scripts/dev_desktop.mjs` now probes an available loopback port, passes it to Vite with `--strictPort`, and passes the same verified URL to Electron. `scripts/dev_desktop_port.test.mjs` verifies an occupied port is skipped. The launcher no longer allows Electron to attach to an unrelated service on 5173.

## Security and limitations

Task #008 Electron security and capability controls remain enabled: sandbox, context isolation, disabled node integration, web security, trusted IPC sender/frame/origin validation, canonical roots, scoped opaque grants and revocation. Symlinks are skipped and root identity is checked at observation start, but file-open containment, descriptor-level no-follow behavior, symlink replacement and TOCTOU hardening remain future work. Observation results are not production indexing or complete inventories.

## Validation

| Command | Result |
|---|---|
| `pnpm check` | PASS, exit 0 |
| `python3 scripts/validate_blueprint.py` | PASS; 45 modules, 1,026 entries, 994 original IDs, 32 Jira IDs |
| `python3 scripts/validate_phase03.py` | PASS; 20 contracts |
| `python3 -m unittest discover -s tests -v` | PASS; 26 tests |
| workspace tests via `pnpm check` | PASS; 44 TypeScript tests across packages/services/apps/fixture |
| total standard tests via `pnpm check` | PASS; 70 tests (26 Python + 44 TypeScript) |
| `pnpm exec vitest run scripts/dev_desktop_port.test.mjs` | PASS; 1 test |
| `DEVATLAS_ELECTRON_SMOKE=1 DEVATLAS_USER_DATA_DIR=/tmp/devatlas-task009-smoke pnpm dev:desktop` | PASS; bridge exposed observation method; launcher used verified loopback port |

The Electron smoke test is runtime evidence of startup and bridge availability, not full visual acceptance. Interactive folder-dialog, Inspector, modal keyboard and multi-window responsive acceptance were not automated in this run and must be owner-verified.

## Files changed

- `services/core-engine/src/observations.ts`
- `services/core-engine/src/index.ts`
- `services/core-engine/tests/observations.test.ts`
- `apps/desktop/src/main/main.ts`
- `apps/desktop/src/main/workspace-ipc.ts`
- `apps/desktop/src/preload/preload.cts`
- `apps/desktop/src/renderer/env.d.ts`
- `apps/desktop/src/renderer/App.vue`
- `scripts/dev_desktop.mjs`
- `scripts/dev_desktop_port.mjs`
- `scripts/dev_desktop_port.test.mjs`
- `docs/learning/PHASE_1_009_PROJECT_OBSERVATIONS.md`
- `docs/TASK_009_COMPLETION_REPORT.md`
- `docs/PHASE_1_TRACEABILITY.md`
- `PROJECT_STATUS.md`

Generated builds, observations, storage, logs and temporary folders are excluded.

## Manual acceptance

Run `pnpm dev:desktop` and use only disposable folders. Verify the first-time Connect action, compact sidebar, Add project modal and native picker. Connect an empty folder and the synthetic fixture at `fixtures/express-demo/`, then select Observe and confirm real Inspector evidence. Add another small synthetic Python or frontend folder, verify the persistent integration strip, disconnect a project and confirm Observe is unavailable. Test 1440×900, 1280×800 and 1024×700 or the documented minimum, with expanded and collapsed navigation.

## Recommendation

After owner/architect review and merge, proceed to Task #010: secure desktop integration and a small managed core-engine request flow. Keep the observation service bounded and read-only while deferring full AST indexing and production tracing.
