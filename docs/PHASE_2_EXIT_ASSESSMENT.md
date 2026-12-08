# DevAtlas Phase 2 exit assessment

Date: 2026-12-08

Assessment branch: `feature/DEVATLAS-phase2-exit-review`

## Recommendation

**NOT READY for Phase 2 exit.** The repository has a reproducible 152-test automated baseline and the
Task #023-R2 merge is present on `origin/dev`, but mandatory independent acceptance evidence is incomplete.
This assessment does not promote `IMPLEMENTED_UNVERIFIED` or `PLANNED` feature-register rows and does not
authorize Phase 3 implementation.

## Preconditions and baseline

- Historical assessment baseline: `363134a6da73b9886b12f028fa4612663bb4574f`, the Task #023 merge.
- Current merged baseline: `c26e7907f9b59a2ef37233b123718d4fec853cc0`, the Phase 3 planning PR #25 merge;
  the older `dcb83d3712d43b79d16b7147ab35e0d36885c915` planning baseline is its direct predecessor.
- Task #023-R2 implementation `c3628c0bf0d8d8ec27375b7838bbd330643107bd` is an ancestor of `origin/dev`.
- Task #023-R1 implementation `34ab04fb40442bf2478edd251307fa72b41ec2c4` is an ancestor of `origin/dev`.
- The working tree was clean before this review branch was created.
- An unprivileged `git fetch origin` initially failed at `.git/FETCH_HEAD` with `Operation not permitted`;
  the authorized escalated fetch and branch creation succeeded. No source or fixture was changed.
- `pnpm install --frozen-lockfile`: PASS, pnpm `11.25.0`.
- R1 focused core suite: 81 tests passed. Full `pnpm check`: 27 Python tests plus 125 Vitest tests
  (11 fixture, 2 configuration, 3 contracts, 3 design-token, 3 module-registry, 81 core-engine and 22
  desktop), for 152 automated tests; lint, typecheck and builds also passed.
- Owner clean-clone evidence for current `c26e790` records Node.js `v24.15.0`, pnpm `11.25.0`,
  `pnpm install --frozen-lockfile`, `pnpm validate:blueprint`, full `pnpm check`, and verification exit code
  `0`. The clean clone was at `## dev...origin/dev` and the log records 152 automated tests, lint,
  typecheck and builds passing.
- Node.js `v20.19.0` was available locally; the owner supplied the required Node.js `24.15.0` clean-clone
  evidence.
- Exact GitHub Actions workflow/job status and URLs for `c26e790` were not supplied and could not be verified
  through the available unauthenticated API; no CI PASS is claimed.
- Historical local R1 clone verification at `/private/tmp/DevAtlas-phase2-r1-fresh-20261208` reached commit
  `99b21a1` but could not install because registry access failed with repeated `ENOTFOUND` errors. This is
  superseded for the current baseline by the owner’s successful clean clone at `c26e790`, while the historical
  failure remains preserved.

## Phase 2 feature gate matrix

The implementation column records repository evidence. The exit status separately records whether the
acceptance gate is independently verified. “Owner reported” is not substituted for missing local GUI or CI
evidence.

| IDs       | Scope and evidence                                                                    | Automated evidence                                                                        | Acceptance status       | Reason / required follow-up                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.01      | Project structure; `project-structure.ts`, native helper and Task #015 report         | `project-structure.test.ts`, native-secure-fs and observation suites                      | NOT VERIFIED            | Bounded implementation is present; current Electron and Linux/native CI evidence is unavailable.                                                     |
| 2.02–2.03 | Language/framework adapters; `language-framework-adapters.ts`, Task #016 report       | `language-framework-adapters.test.ts`, full check                                         | NOT VERIFIED            | Deterministic adapter tests pass; independent desktop and Linux gate evidence is absent.                                                             |
| 2.04      | Syntax AST analysis; parser adapter and Task #017/R1 evidence                         | `parser-adapters.test.ts`                                                                 | NOT VERIFIED            | Syntax-only facts are tested; connected semantic completeness and GUI acceptance are not established.                                                |
| 2.05      | Semantic analysis                                                                     | Explicitly blocked/deferred by ADR-0045 and Task #017 boundary                            | DEFERRED                | No semantic resolver may be inferred from syntax tests. Requires a separately approved secure scope.                                                 |
| 2.06      | Functions/classes and locations                                                       | `parser-adapters.test.ts`, `source-analysis.test.ts`, Inspector selection tests           | NOT VERIFIED            | Runtime renderer selection was owner-tested in earlier work, but independent Phase 2 GUI evidence is absent.                                         |
| 2.07–2.10 | Dependencies, call-graph inputs and internal/external relationships; Task #018 report | `dependency-analysis.test.ts`, parser and IPC suites                                      | NOT VERIFIED            | Static evidence and revocation tests pass; full Electron interaction and CI evidence are unavailable.                                                |
| 2.11–2.14 | Application discovery; Task #019 report                                               | `application-analysis.test.ts`, IPC and parser suites                                     | NOT VERIFIED            | Static route/application evidence passes; target viewport and GUI acceptance are not independently verified.                                         |
| 2.15–2.20 | Data/execution boundaries; Task #020 report                                           | `data-boundaries.test.ts`, parser and IPC suites                                          | NOT VERIFIED            | Static facts and authorization tests pass; actual renderer acceptance and Linux CI remain unavailable.                                               |
| 2.21–2.23 | Configuration, learned rules and runtime placeholders; Task #021 report               | `configuration-rules-analysis.test.ts`, parser and IPC suites                             | NOT VERIFIED            | Owner reports the required counts and sanitization; local Electron interaction and CI evidence are absent.                                           |
| 2.24      | Cross-repository relationships; `cross-repository.ts`, Task #022 report               | `incremental-knowledge.test.ts` explicit package identity, ambiguity and revocation cases | NOT VERIFIED            | Static relationship behavior is tested; cross-project GUI presentation and CI are unavailable.                                                       |
| 2.25      | Incremental indexing                                                                  | `incremental-knowledge.test.ts` five-view equivalence, add/edit/delete/rename and cache-capacity cases | NOT VERIFIED | Clean/incremental facts and coverage now compare deterministically; GUI, owner-sized fixtures and fresh-checkout evidence remain unavailable. |
| 2.26      | Automatic knowledge updates                                                           | `incremental-knowledge.test.ts` coalescing, bounded scheduling, cancellation, invalidation and stale-publication cases | NOT VERIFIED | Explicit refresh is serialized with four queued jobs and same-project requests coalesce; automatic monitoring and durable restart recovery remain authorized deferrals. |
| 2.27      | Unsupported pattern detection; `coverage.ts`, Task #023 report                        | `coverage.test.ts`, parser/configuration tests                                            | NOT VERIFIED            | Sanitized diagnostics and partial/unsupported cases pass; actual Electron disclosure acceptance is owner-reported, not independently verified.       |
| 2.28      | Analysis coverage report; `coverage.ts`, App.vue and Task #023-R2 report              | coverage, source-analysis and desktop security tests                                      | NOT VERIFIED            | Empty scope, root semantics and accessible control are automated; viewport measurements, screenshots and GUI matrix are unavailable.                 |

The feature register remains authoritative: 2.01–2.03 and 2.21–2.28 are `IMPLEMENTED_UNVERIFIED` where
recorded, while 2.04–2.20 remain `PLANNED` in the catalogue. This assessment does not silently change those
statuses.

## Task #022 reconciliation

Verified in repository tests and implementation:

- Current authorized acquisition and digest comparison precede fact reuse.
- Unchanged facts are reused; changed/new facts are reparsed; complete scans confirm removals; partial scans
  preserve unknown state rather than claiming deletion.
- Publication is project-scoped, snapshot/revision-aware, authorization-aware and stale-result suppressed.
- Cancellation, worker termination, source budgets, deadlines, concurrency-one, revision and revocation
  paths are covered by the existing core, native and IPC tests.
- Cross-project relationships require independently active authorized projects, explicit package identity and
  supported dependency evidence; ambiguous and revoked endpoints are suppressed.

Closed by this R1 remediation:

- Clean versus incremental parser facts and coverage are compared for `SYMBOLS`, `DEPENDENCIES`,
  `APPLICATION`, `DATA_BOUNDARIES` and `CONFIGURATION_RULES`; the only normalized difference is the
  documented `reusedCompatibleFacts` coverage metric.
- Additions, edits, deletions, rename-shaped changes and dependent import edits are covered. Complete scans
  confirm removals; partial scans retain unknowns. Aborted refreshes do not publish cache entries.
- The session cache now exposes and enforces eight cached projects, 32 files per project and an aggregate
  byte bound derived from the existing eight 512 KiB source-analysis budgets. Eviction is deterministic LRU
  by access timestamp and never evicts the project currently being published.
- Same-project refreshes coalesce to one promise. Different-project refreshes serialize at concurrency one
  with a maximum of four queued jobs and an explicit `REFRESH_QUEUE_FULL` result beyond that bound.

Not established as complete:

- Full renderer-level equivalence across all five analysis tabs and the owner-sized 200-route/400-function
  fixtures. The deterministic core comparison covers all five parser-backed view kinds, not Electron UI.
- Actual owner-sized fixture coverage under the supported 32-file/512 KiB source budgets; no limits were
  widened for this remediation.
- Automatic filesystem monitoring and durable restart recovery. The Phase 2 plan explicitly records
  unrestricted watchers and durable indexing as outside this slice; they remain permitted deferrals, not
  completed requirements.
- Actual Electron cross-repository presentation, project switching and target viewport measurements. The R1
  launcher retry reproduced `No available loopback port in 5173-5192` under Node `v20.19.0`; neither
  1280×800 nor 1440×900 GUI interaction was independently captured.

## Task #023 reconciliation

Repository and owner evidence cover the requested corrections: valid empty and excluded-only scope semantics,
sanitized malformed TypeScript diagnostics, supported/unsupported patterns, partial coverage, root-inclusive
observed-entry semantics, stale diagnostic invalidation, genuine failures versus filtered zero findings,
five source-analysis tabs, Coverage disclosure and Inspector compatibility. The automated baseline includes
the R1/R2 regressions. Local Electron interaction and 1280×800/1440×900 rectangles/screenshots remain
**NOT VERIFIED**; the supported launcher returned:

```text
Error: No available loopback port in 5173-5192
```

No GUI PASS is inferred from source assertions or owner screenshots.

## Security gate audit

The following boundaries are preserved and have direct implementation/test references:

- Descriptor-relative native acquisition and root identity: `native-secure-fs.ts`, `project-structure.ts`,
  `native-secure-fs.test.ts`, `observations.test.ts`.
- Symlink/hard-link rejection and regular-file checks: native filesystem tests and source-analysis tests.
- Trusted renderer origin, IPC shape and explicit authorization/revocation: `workspace-ipc.ts`,
  `workspace-ipc.test.ts`, `workspace.test.ts`.
- 32-file, 128 KiB per-file, 512 KiB aggregate, parser/overall deadline and concurrency-one budgets:
  `source-analysis.ts`, `parser-adapters.ts`, `parser-adapters.test.ts`, `source-analysis.test.ts`.
- Worker termination and cancellation: `source-analysis.ts`, `parser-worker.js`, `managed-client.test.ts`,
  source/parser cancellation tests.
- SHA-256 source identity, snapshot/revision validation and stale-result suppression:
  `source-analysis.ts`, `incremental-knowledge.ts`, `inspector-selection.test.ts`, incremental tests.
- Secret/raw-source/absolute-path protection: parser, coverage, configuration and structure tests plus the
  task reports. No database connection, network request, project execution, Git mutation, AI/vector/RAG,
  MCP or persistent graph capability was added in Phase 2.

Outstanding platform evidence: Linux native execution, packaged helper inclusion, OS-level isolation and
remote CI are not observed here. These are blockers to a full release-gate claim, not reasons to weaken the
existing fail-closed boundary.

## Scope preservation audit

- Blueprint validator reports 45 modules and 1,026 entries: 994 preserved original entries plus 32 Jira
  entries. No catalogue IDs were added or removed by this assessment.
- The repository preserves 25 specialized-agent requirements and 18 development phases.
- Module 04 requirements 4.01–4.24 remain preserved and planned, including 4.11 Request sequence diagrams
  and the documented one-click Architecture Explorer clarification.
- Module 15 Intelligent API Workbench requirements 15.01–15.26 remain preserved and planned. Static API
  predictions are documented separately from future authorized HTTP execution; no HTTP execution or runtime
  instrumentation was implemented.
- Git/worktree mutation, branch operations, Neo4j, graph UI, runtime tracing, vectors, RAG, AI agents, MCP
  and Jira remain future scope.

## Phase 3 prerequisites

The canonical Phase 3 plan is `docs/PHASE_3_IMPLEMENTATION_PLAN.md` and is documentation-only. Before any
implementation, the following must be validated and approved:

1. Reuse stable project/workspace identity and authorized scope from Modules 01–02.
2. Preserve evidence provenance, source locations, parser facts, coverage and source/analysis revisions.
3. Define graph identity, revision compatibility, invalidation and stale-result suppression before any graph
   projection or persistence.
4. Keep observed, inferred, unresolved and runtime-observed relationships distinct; partial coverage cannot
   be treated as absence.
5. Gate one-click Architecture Explorer entry on compatible authorized knowledge, with accessible table
   fallback, bounded progressive expansion, redaction and export parity.
6. Keep API Workbench, Debugging Studio, Change Impact, Git operations and runtime tracing as separately
   authorized integrations.

## Canonical next task

No canonical Task #024 is defined in the repository plan. The canonical next scope is **Phase 3 — Architecture
Explorer, Module 04**, subject to the prerequisites above and explicit owner authorization. The approved review
branch used for this assessment is the prompt-defined fallback `feature/DEVATLAS-phase2-exit-review`; it is
not a Phase 3 implementation branch.

## Required owner actions before exit approval

- Run `pnpm install --frozen-lockfile && pnpm check` from a clean clone at `origin/dev`.
- Obtain CI results at the exact merged SHA and Linux/native helper evidence.
- Run Electron with available loopback ports and isolated user data. Exercise all six tabs, Coverage expand/
  collapse/focus, Inspector open/collapsed, project switching, incremental refresh, cross-project evidence,
  Empty-Demo, Partial-Demo and large owner fixtures at 1280×800 and 1440×900; capture rectangles and
  screenshots.
- Supply owner/Electron evidence for the refreshed cache and equivalence behavior, including the large
  fixtures, while retaining the documented monitoring/restart deferral.
- Re-review the Phase 3 prerequisite matrix and explicitly approve or reject the NOT READY recommendation.

## Final record

- Assessment implementation SHA: `99b21a15fe2fce682eeb2335d2f78a69f95fae25`.
- Prior assessment publication SHA: `7a706c7643e7c8b7a073af97053664fcc1f3a606`.
- R1 remote branch SHA at the completed documentation push: `3e4a1e2`.
- CI: NOT OBSERVED.
- Phase 2 exit: NOT APPROVED by this assessment; no merge or Phase 3 implementation performed.
