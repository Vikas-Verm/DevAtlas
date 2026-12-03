# DEVATLAS-010 Completion Report

Date: 2026-12-03  
Branch: `feature/DEVATLAS-010-managed-core-engine`  
Base: `origin/dev` at `dce43f46dfce34e0cf425fc41320c97404266cc4` (Task #009 merge)

## Status

Implementation complete for the approved managed local core-engine and secure desktop integration slice. The requested downloaded file `/Users/apple/Downloads/DEVATLAS_TASK_010_PROMPT.md` was not present in the environment; the explicit task requirements and repository Phase 1 plan were used as the available specification. Task #011 was not started and no merge into `dev` was performed.

## Implementation

- Added a versioned line-delimited JSON protocol in `services/core-engine/src/managed-protocol.ts`.
- Added the managed child runtime in `services/core-engine/src/managed-process.ts`.
- Added `ManagedCoreEngineClient` in `services/core-engine/src/managed-client.ts`.
- Startup uses the Electron Node runtime with `ELECTRON_RUN_AS_NODE=1`, a trusted compiled entrypoint, a readiness handshake, protocol-version validation, request IDs, bounded timeouts, cancellation messages, failure state, graceful shutdown and a parent-PID monitor to reduce orphan risk.
- The only current command is the restricted `health` command. Unknown fields, unknown commands and unsupported protocol versions are rejected by the protocol parser.
- Added the allowlisted `core.status` IPC operation and `getCoreStatus` preload method. Renderer code receives no generic IPC, filesystem or shell capability.
- The toolbar reports actual core state, e.g. `Core engine READY`.
- Fixed Add project text color on the QInput native element with `color: #EDEDED` and `-webkit-text-fill-color: #EDEDED`, preserving dark backgrounds, amber focus borders and the local dropdown chevron.

## Security boundaries

Preserved controls: context isolation, sandbox, disabled Node integration, web security, same-origin renderer checks, navigation restrictions, denied permission requests, explicit preload methods, trusted sender/frame validation and no remote renderer loading in packaged mode. The managed child receives only the protocol messages defined for this increment and does not receive project paths, credentials or source content.

The parent-PID monitor is a best-effort orphan safeguard; it does not replace OS-level job objects, process groups or supervisor guarantees. A crash between an authorization decision and a future filesystem operation could still require stronger process isolation. No additional filesystem access was added, and no source scanning or project writes were implemented.

## Automated evidence

Targeted managed-client tests passed:

- Strict unknown-field protocol rejection.
- Actual child startup and readiness handshake.
- Correlated health request/response.
- Clean stop and `STOPPED` state.
- Already-aborted request cancellation.

Final `pnpm check` passed with exit code 0:

- Blueprint validation: PASS — 45 modules, 1,026 entries, 994 original IDs, 32 Jira IDs, product-verified count 0.
- Phase 0.3 validation: PASS — 20 contracts.
- Python specification tests: 26 passed, 0 failed.
- Workspace TypeScript tests: 51 passed, 0 failed: core engine 19, desktop 13, Express fixture 11, contracts 3, configuration 2, design tokens 3.
- Combined standard regression total: 77 passed, 0 failed. The original 72-test baseline remains covered; five focused tests were added for the managed process, IPC status boundary and input styling.
- Formatting, ESLint and TypeScript checks: PASS.
- All workspace builds, including the desktop renderer and core-engine child artifact: PASS.

## Electron verification

The actual standalone Electron application was launched with:

```text
DEVATLAS_USER_DATA_DIR=/tmp/devatlas-task010-ui pnpm dev:desktop
```

Observed results:

- Empty workspace loaded in Electron, not Chrome.
- Toolbar displayed `Local-first · Read-only · Core engine READY`.
- The real Add project/first-project input accepted `Backend Service 010` and rendered it clearly in light text.
- The field was blurred, refocused, selected and edited to `Backend Service 010 Updated`; the edited value remained visible.
- The role dropdown opened with readable `Other`, `Frontend`, `Backend` and `Full-stack` options.
- Native folder selection opened and was cancelled; the session remained at `0 registered · 0 active`.
- The Electron smoke launcher was also executed with `DEVATLAS_ELECTRON_SMOKE=1`; it reported the bridge available and exited successfully. The first smoke run predated the final smoke-method list update, so the UI run is the authoritative evidence for `Core engine READY`.

The desktop surface did not expose computed CSS values or a reliable native DOM bounding-box API. The exact computed color was therefore validated by the explicit CSS declarations, source test, and visible typed-value screenshot; no claim is made that browser-devtools computed-style output was captured.

## Files changed

- `services/core-engine/src/managed-protocol.ts`
- `services/core-engine/src/managed-process.ts`
- `services/core-engine/src/managed-client.ts`
- `services/core-engine/src/index.ts`
- `services/core-engine/tests/managed-client.test.ts`
- `apps/desktop/src/main/main.ts`
- `apps/desktop/src/main/workspace-ipc.ts`
- `apps/desktop/src/preload/preload.cts`
- `apps/desktop/src/renderer/App.vue`
- `apps/desktop/src/renderer/env.d.ts`
- `apps/desktop/tests/preload.test.ts`
- `apps/desktop/tests/security.test.ts`
- `apps/desktop/tests/workspace-ipc.test.ts`
- `docs/TASK_010_COMPLETION_REPORT.md`

No dependency or lockfile change was required. Temporary user-data directories, generated build output, runtime logs and private data were not committed.

## Clean-checkout validation

An isolated detached clone was created at `/tmp/devatlas-task010-clean` from implementation commit `b3a4d7816b6bf97560bd3ed65cc04a3dd3007666`. The repository worktree API could not create metadata under the sandbox-restricted `.git/worktrees` directory, so the clone was used instead; the owner working directory was not altered.

```text
pnpm install --frozen-lockfile
pnpm check
```

The isolated clone ran the required commands successfully:

```text
pnpm install --frozen-lockfile  # exit 0, pnpm 11.25.0
pnpm check                      # exit 0
```

The clean check reproduced 26 Python tests and 51 TypeScript tests (77 total, 0 failures), plus formatting, lint, typecheck and all package/desktop builds. The clone was disposable and was not added to the DevAtlas repository.

## Final verification

- Implementation commit: `b3a4d7816b6bf97560bd3ed65cc04a3dd3007666`.
- Evidence documentation commit: `985dd50ace108cbcc2c60e18fc37d57924bf2c8d`.
- Isolated validation: `/tmp/devatlas-task010-clean` detached clone.
- Clean install exit code: `0`.
- Clean `pnpm check` exit code: `0`.
- Final Electron smoke: exit `0`; `DEVATLAS_ELECTRON_SMOKE` reported `getMetadata`, `getCoreStatus`, `selectFolder`, `listWorkspace`, `disconnectProject`, `reconnectProject`, `observeProject`.
- Remote branch SHA verified after push: `985dd50ace108cbcc2c60e18fc37d57924bf2c8d`.
- Remote GitHub Actions status: not observed; `gh run list` requires authentication in this environment.

## Remaining limitations

- The complete downloaded Task #010 specification could not be read because the file was missing.
- Core-engine functionality is intentionally limited to health/readiness; workspace and observation operations remain in the existing trusted main/core boundary.
- No OS-specific process-group or descriptor-based child isolation is claimed.
- Remote GitHub Actions status may be unavailable if GitHub DNS/authentication is unavailable.

## Handoff

Final commit SHA, remote branch SHA, clean-checkout results and observed CI status are recorded after commit and push verification below.

## Final process lifecycle verification

The focused regression suite was expanded from 19 to 25 core-engine tests. The health-only scope is unchanged.

| Verification | Evidence | Result |
|---|---|---|
| Startup/readiness timeout | Child handshake delayed with `DEVATLAS_CORE_ENGINE_READY_DELAY_MS=100`; `start(10)` rejected with `CORE_ENGINE_START_TIMEOUT`, delayed child was terminated and failure state preserved | PASS |
| Unexpected child termination | Delayed health request followed by SIGTERM; pending request rejected and client entered `FAILED` | PASS |
| Pending cleanup | Abort during delayed request; pending map returned to zero and cancellation was sent | PASS |
| Malformed/unsolicited/unsupported responses | Invalid message fails closed; unsolicited IDs are ignored; unsupported protocol responses do not resolve requests | PASS |
| Request timeout/cancellation | Existing timeout/cancel paths plus deterministic delayed-health cancellation coverage | PASS |
| Message and concurrency bounds | 64 KiB message limit and 32 in-flight request limit enforced and tested | PASS |
| Repeated start/stop | Repeated start reuses one ready child; stop then start creates a fresh child; no duplicate child was observed | PASS |
| Renderer degraded mode | Normal Electron smoke reported `coreState:"READY"`; delayed-handshake smoke reported `available:true` and `coreState:"FAILED"` | PASS |

Updated validation results:

- `pnpm --filter @devatlas/core-engine build && pnpm --filter @devatlas/core-engine test`: exit `0`; 25 tests passed.
- `pnpm check`: exit `0`; 26 Python tests and 57 TypeScript tests passed (83 total, 0 failed). The previous 77 standard tests remain passing; six focused lifecycle tests were added.
- `DEVATLAS_USER_DATA_DIR=/tmp/devatlas-task010-lifecycle-ready DEVATLAS_ELECTRON_SMOKE=1 pnpm dev:desktop`: exit `0`; bridge available, core state `READY`.
- `DEVATLAS_CORE_ENGINE_READY_DELAY_MS=3000 DEVATLAS_USER_DATA_DIR=/tmp/devatlas-task010-lifecycle-degraded DEVATLAS_ELECTRON_SMOKE=1 pnpm dev:desktop`: exit `0`; bridge available, core state `FAILED`, renderer remained available.

The implementation correction in this increment is lifecycle hardening: timed-out startup and all fail-closed protocol errors now terminate the child, failed states are not overwritten by the resulting exit event, and protocol input/output and request concurrency are bounded. No filesystem, observation, AI, Jira or dashboard functionality was expanded.
