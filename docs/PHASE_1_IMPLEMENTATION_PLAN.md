# Phase 1 implementation plan — Desktop workspace and project connectivity

Status: proposed roadmap only. Task #006 does not implement these increments.

## Design guardrails

Phase 1 starts from the existing secure Electron shell, `@devatlas/configuration`, `@devatlas/core-engine`, contracts and Obsidian Amber tokens. The first real project is selected explicitly from a local folder. Source inspection remains read-only by default, AI/Jira remain disabled or disconnected by default, and every observation carries project scope, revision and evidence status. Realpath containment, symlink policy, revocation-at-use and no-egress tests are release gates.

## Incremental tasks

| Task | Objective and dependencies | Feature IDs | Files and boundaries | Acceptance, desktop demo and learning |
|---|---|---|---|---|
| #007 Workspace selection | Add a synthetic local-folder wizard and capability-based grants. Depends on the existing preload allowlist and core policy functions. | 1.01, 1.17, 1.18 | `apps/desktop/src/renderer/`, `apps/desktop/src/preload/`, `apps/desktop/src/main/`, `services/core-engine/src/`, contracts and tests. Main owns grants; renderer never receives arbitrary filesystem authority. | Select/reopen a fixture folder; reject traversal, symlink escape and cross-project access; demonstrate empty/permission-denied states. Learn canonical paths, capabilities and TOCTOU limits. |
| #008 Workspace persistence | Persist workspace/project descriptors and revocations through the approved local storage boundary without starting production persistence. | 1.12, 1.13, 1.16, 1.19 | configuration, contracts, future storage adapter, IPC handlers and migration tests. No real user data or migration is used. | Restart and reopen a synthetic workspace; revoke a grant and verify access fails at use time. Learn normalization, migrations and transactional boundaries. |
| #009 Managed project observations | Connect the core engine to a selected project for bounded, read-only observations: folder metadata, technology hints and connection health. | 1.11, 1.17, 1.20 | `services/core-engine/`, typed contracts, preload API, desktop empty/error/loading views. Exclude files and cap traversal before any scan. | Show real folder observations with provenance and honest unavailable states; no fabricated metrics. Learn bounded discovery and evidence provenance. |
| #010 Secure desktop integration | Replace placeholder IPC wiring with a small managed core-engine request flow and explicit protocol/version validation. | 1.13, 1.16, 36.03 | preload allowlist, main IPC handlers, contract validators, core service adapter and security tests. No remote content or shell interpolation. | Keyboard-accessible connect/reopen flow; unknown command/version rejected; no network egress. Learn trust boundaries and validated IPC. |
| #011 Centralized module registry | Build the authoritative 45-module registry and coverage validator as a dedicated increment, not a set of fake screens. | Catalogue-wide; preserve all 45 module IDs and exact names | `docs/modules.json`, `FEATURE_REGISTER.csv`, future `packages/module-registry/`, navigation metadata and validation tests. Planned modules remain non-operational; optional Jira/AI are explicit availability states. | Assert 45 IDs exactly once, seven navigation groups, no omissions/duplicates and route/capability metadata; desktop shows planned states honestly. Learn catalogue-driven UI and traceability. |
| #012 Resource-aware discovery | Add bounded discovery scheduling, exclusions and observation summaries after #007–#010 are stable. | 1.14, 1.15, 2.01, 2.02, 2.03 | core job boundary, configuration limits, progress/evidence contracts and integration fixtures. No AST indexing or production tracing yet. | Demonstrate cancellation, stale/error states and resource limits on the synthetic fixture. Learn state machines, idempotency and resource budgets. |

## Phase 1 exit gate

The first vertical slice must select and reopen a synthetic folder, reject escapes, preserve read-only behavior, display evidence-backed observations, pass IPC/security/integration tests and leave planned modules visibly planned. No Task #007 implementation begins as part of Task #006.
