# DEVATLAS-022 — Incremental Knowledge Updates

## Scope and baseline

Implemented feature IDs 2.24–2.26 from `origin/dev` `ec9074e2e7b0c431dbfa0adfa3e97d373f9e3a4c`.
Task #021 R2 `aff9ba14d2f7632f5fee41fa933deb8a94873eab` was verified as an ancestor. The repository
baseline was 138 tests; Node.js 20.19.0 and pnpm 11.25.0 were available. Node.js 24.15.0 was not.

## Implementation

- `services/core-engine/src/incremental-knowledge.ts` adds a bounded session cache keyed by workspace and
  project. It records acquired, reused, reparsed, added, changed, confirmed removed and unknown files,
  with parser/policy compatibility and atomic publication.
- `services/core-engine/src/source-analysis.ts` reuses parser facts only after current authorized content
  acquisition and SHA-256 equality. Reused parser facts receive the current snapshot identity.
- `services/core-engine/src/cross-repository.ts` derives only explicit package-identity matches from
  independently active projects and static external dependency evidence. Ambiguous and revoked endpoints
  are suppressed.
- `apps/desktop/src/main/workspace-ipc.ts`, preload, main and renderer expose an explicit Refresh knowledge
  action and current/reused/reparsed/invalidation status. No watcher is claimed; automatic monitoring is
  PARTIAL/DEFERRED by design.
- Documentation: ADR-0047, engineering spec, module specification, Phase 2 plan, blueprint and learning
  note were updated. Feature-register rows 2.24–2.26 are `IMPLEMENTED_UNVERIFIED`.

## Security and limitations

The existing native descriptor-relative source boundary, root identity checks, symlink/hard-link rejection,
128 KiB per-file, 512 KiB aggregate, 32-file, parser/overall deadlines, concurrency one, worker
termination, cancellation, trusted IPC, authorization revocation, snapshot validation and stale-result
suppression are reused. No source contents, credentials, environment values, Git metadata, network data or
absolute project paths are returned in the new summary. There is no persistence migration, Git operation,
network access, runtime instrumentation or project execution. Automatic filesystem monitoring and durable
restart recovery remain deferred.

## Tests and evidence

The focused incremental suite covers unchanged reuse, changed-file reparse, confirmed deletion,
authorization revocation, explicit package identity cross-project evidence and endpoint revocation. Full
results, Electron interaction evidence, fixture commands, screenshots and final SHA are appended after
verification.

### Final verification record

- `python3 -m unittest tests.test_validate_blueprint -v`: 11 passed.
- Elevated `pnpm check`: exit 0. Blueprint/spec validation passed; 27 Python specification tests,
  11 fixture tests, 2 configuration tests, 3 contract tests, 3 design-token tests, 3 module-registry
  tests, 72 core-engine tests and 20 desktop tests passed: **141 tests total**. Formatting, lint,
  typecheck and production build passed. The Sass deprecation warnings are existing dependency warnings.
- Node.js `v20.19.0` and pnpm `11.25.0` were used. Node.js `24.15.0` was unavailable.
- Actual Electron commands attempted:
  `env DEVATLAS_USER_DATA_DIR=/private/tmp/DevAtlas-Task022-R2-UserData pnpm dev:desktop` failed with
  `Error: No available loopback port in 5173-5192`; a manual Vite launch on `127.0.0.1:5201` succeeded,
  but direct Electron launches terminated with `SIGABRT` or opened Electron's default app page. No GUI
  PASS, screenshot or target-viewport row measurement is claimed. Renderer interaction testing is therefore
  NOT VERIFIED in this environment.
- Synthetic fixture commands are safe, disposable and do not execute fixture source:
  `mkdir -p /private/tmp/devatlas-022-consumer/src /private/tmp/devatlas-022-library/src`, create a
  consumer TypeScript import of `@demo/library`, and create a library `package.json` with only the
  synthetic name `@demo/library`. Expected core evidence is one explicit supported cross-project match
  after both projects are observed/analyzed; revoking either project yields zero visible matches. The
  focused test creates equivalent temporary fixtures and verifies those counts.
- Owner-sized Configuration-Demo, Other-Config-Demo, Dependency-Demo, Large-Project-Demo and
  Boundaries-Demo Electron interactions are NOT VERIFIED because the Electron renderer could not start.
  No owner fixture counts are relabeled as tested.
- Security references: `services/core-engine/src/native-secure-fs.ts`, `source-analysis.ts`,
  `incremental-knowledge.ts`, `cross-repository.ts`, `apps/desktop/src/main/workspace-ipc.ts`, and
  existing tests for worker termination, cancellation, 128 KiB/file, 512 KiB aggregate, 32-file,
  deadline, concurrency-one, descriptor-relative acquisition, symlink/hard-link rejection, trusted
  IPC, authorization revocation, root identity and stale-result suppression. ADR-0047 records the new
  boundary. No universal security claim is made.
- Latest remote CI was not observable because GitHub CLI authentication was unavailable; no CI PASS is
  claimed.

### Delivery

- Implementation commit: `73fd7852c3c8aef8183868a0a594dce7be3fe0b1`.
- Fresh checkout `/private/tmp/DevAtlas-022-fresh` at that SHA was clean, installed with
  `pnpm install --frozen-lockfile`, and passed full `pnpm check` with 141 tests.
- The feature branch was pushed to `origin/feature/DEVATLAS-022-incremental-knowledge-updates`.
  Final remote tip after this report update is `ef9164663a1c766103b6d853dbb6f9b0ba5cd26d`.
  No merge into `dev` was performed and Task #023 was not started.

## DEVATLAS-022-R1 — Shared workspace consistency and acceptance correction

### Confirmed root causes and implementation

- The shared registered workspace shell used `display: block` while the child `.structure-view` relied
  on a height-constrained grid. Different content heights therefore caused excess blank space and made
  Structure controls compete with the tab/content flow. The correction makes `.workspace.registered` a
  one-row grid with `minmax(0, 1fr)`, bounded overflow and stretch sizing; `.structure-view` uses the
  same constrained grid for every project and tab. No project-specific selector or spacer was added.
- Knowledge summaries were aggregate-only and global in the renderer. The correction adds a bounded,
  project-keyed `changeDetails` DTO and renderer disclosure. Each detail is produced by core evidence:
  `BASELINE`, `ADDED`, `CHANGED`, `UNCHANGED`, `CONFIRMED_REMOVED` or `UNKNOWN_NOT_OBSERVED`, with
  `REUSED`, `REPARSED` or `NOT_OBSERVED` processing and a reason. Initial baseline files no longer count
  as invalidated facts; invalidation counts are only for a prior published cache. Project switching clears
  the summary and cross-project disclosure, and refresh invalidates existing analysis views before the
  new structure is shown.
- Cross-project presentation now appears in Dependencies after trusted analysis. It displays the supported
  package identity, source relative path, target project identity and both revision prefixes, with an
  explicit static-only limitation. The core service suppresses ambiguous matches (rather than publishing
  competing candidates) and filters inactive or revoked endpoints. No runtime communication is implied.

### Documentation-only Architecture Explorer clarification

Added exact per-requirement mappings and future acceptance gates in:

- `MASTER_PRODUCT_BLUEPRINT.md`
- `docs/MODULE_SPECIFICATIONS.md`
- `docs/ENGINEERING_SPEC.md`
- `docs/PHASE_0_3_TRACEABILITY.md`
- `docs/PHASE_2_IMPLEMENTATION_PLAN.md`
- `docs/PHASE_3_IMPLEMENTATION_PLAN.md`
- `docs/adr/ADR-0048-architecture-explorer-documentation-boundary.md`

Module 04 IDs remain planned. The clarification maps 4.01–4.04/4.09, 4.05–4.08/4.14/4.17,
4.18–4.20, 4.21–4.22 and 4.24, while preserving 4.10, 4.12–4.16 and 4.23. It authorizes no graph
visualizer, Neo4j, Git operation, runtime instrumentation or new technical scope.

### R1 verification status

- Focused post-change core tests: 72 passed, including baseline/reuse/reparse/removal detail assertions,
  project-scoped invalidation semantics and ambiguous cross-project suppression; desktop tests: 20 passed.
  Full validation and fresh-checkout
  results are recorded after the R1 commit.
- Electron attempts were repeated with the owner fixture root `/Users/apple/DevAtlas-Test/task022` kept
  unchanged. The supported launcher failed with `Error: No available loopback port in 5173-5192` even
  after the identified 5173 listener (PID 4409, a node process rooted in `apps/desktop`) was terminated.
  No GUI PASS, screenshot or 1280×800/1440×900 measurement is claimed. Manual Vite on port 5201 started,
  but direct Electron attempts ended with `SIGABRT` or Electron's default app page. All owner GUI cases
  are therefore NOT VERIFIED, including six tabs, project switching and cross-project presentation.
- The owner fixture was inspected read-only; no files were overwritten and fixture source was not executed.

### R1 final delivery

- R1 implementation commit: `53804b772645bed13ec958c42d28a317f78af5a3`.
- The pushed feature branch currently points to that commit; no merge into `dev` was performed and Task
  #023 was not started.
- Fresh checkout: `/private/tmp/DevAtlas-022-R1-fresh` at `53804b7`, clean before dependency installation;
  `pnpm install --frozen-lockfile` and `pnpm check` both passed. The fresh check reported 27 Python tests,
  11 fixture tests, 2 configuration tests, 3 contract tests, 3 design-token tests, 3 module-registry
  tests, 72 core-engine tests and 20 desktop tests: 141 tests total.
- Remote branch SHA verified before this final report-only commit: `bf1c9de1fc71711bdd744207d7c8e6224e8d37d4`.

## DEVATLAS-022-R2 — Final shared workspace layout correction

### Root cause

The supplied Consumer-Demo and Partial-Demo screenshots show the same shared DOM with different
knowledge disclosure states. In `App.vue`, `.structure-view` had four explicit grid rows, but the
optional `knowledge-status` and `knowledge-changes` elements were separate siblings. CSS grid placed
those optional siblings into implicit rows. The fourth explicit `minmax(0, 1fr)` row could therefore
absorb the remaining height before the tab row, producing the Consumer-Demo blank region; when the
available content height changed, the same implicit-row arrangement pushed the tabs close to the
knowledge disclosure in Partial-Demo. This is content-state dependent, not a project-specific size
problem.

### R2 implementation

- `apps/desktop/src/renderer/App.vue`: grouped structure statistics, knowledge summary and View changes
  under one `.structure-overview` normal-flow row. The `.structure-knowledge` group wraps deliberately
  when width is constrained; the bounded change list remains keyboard-accessible and scrollable.
- The structure shell remains `auto auto 36px minmax(0, 1fr)`, but now its four children are exactly
  header, overview, tabs and content. Only the content track is flexible. No absolute positioning,
  project-specific selector, spacer or arbitrary content height was introduced.
- Added a focused desktop regression assertion for the overview-track structure. Existing Inspector,
  project isolation, cross-project evidence, security boundaries and Architecture Explorer documentation
  were not changed.
- `docs/learning/PHASE_2_022_INCREMENTAL_KNOWLEDGE_UPDATES.md`: added computed-track, implicit-row,
  wrapping and measurement exercises.

### R2 verification

- Owner screenshots were inspected at `/Users/apple/Desktop/Screenshot 2026-12-07 at 10.43.31 PM.png`
  and `/Users/apple/Desktop/Screenshot 2026-12-07 at 10.44.47 PM.png`; the fixture root
  `/Users/apple/DevAtlas-Test/task022` was not modified or executed.
- Focused desktop typecheck and tests passed after the R2 markup/CSS change. Full `pnpm check` and a
  fresh-checkout run are required after the final R2 commit and will be recorded below.
- Actual Electron attempt:
  `env DEVATLAS_USER_DATA_DIR=/private/tmp/DevAtlas-Task022-R2-UserData pnpm dev:desktop` failed with
  `Error: No available loopback port in 5173-5192`. A manually started Vite renderer on port 5201
  succeeded, but the supported Electron binary launched against that renderer terminated with `SIGABRT`.
  No Electron DOM rectangles, computed-style measurements, screenshots, viewport measurements or GUI
  PASS are claimed for R2. The required small/40-file/large project and six-tab interactions are
  therefore NOT VERIFIED in this environment.

### R2 owner retest

Run `pnpm install --frozen-lockfile && pnpm dev:desktop`, then use the untouched fixtures under
`$HOME/DevAtlas-Test/task022`. At 1280×800 and 1440×900, compare Consumer-Demo and Partial-Demo with
the same disclosure and Inspector states: header, overview, tabs and Structure controls should remain
top-aligned with no content-sized gap; only the tree/table region should consume remaining height.
Open View changes, switch all six tabs, collapse/resize Inspector and switch projects repeatedly.

### R2 final verification record

- Local `pnpm check` passed after the R2 change. Fresh committed checkout
  `/private/tmp/DevAtlas-022-R2-fresh` at `00397e9c703cfa9b5bd91141063aa1450e537938` passed
  `pnpm install --frozen-lockfile` and elevated `pnpm check`.
- Fresh counts: 27 Python tests, 11 fixture tests, 2 configuration tests, 3 contract tests, 3 design-token
  tests, 3 module-registry tests, 72 core-engine tests and 21 desktop tests: **142 tests total**. Blueprint
  and Phase 0.3 validators, formatting, lint, typecheck and production build passed. Node.js `v20.19.0`
  and pnpm `11.25.0` were used; Node.js `24.15.0` was unavailable.
- The unprivileged fresh run recorded `listen EPERM: operation not permitted 127.0.0.1` in fixture tests;
  the elevated rerun passed, confirming an execution-environment restriction rather than a repository
  regression.
- R2 implementation commit: `00397e9c703cfa9b5bd91141063aa1450e537938`. The final report-only push
  follows this commit; the branch remains unmerged and Task #023 was not started.
