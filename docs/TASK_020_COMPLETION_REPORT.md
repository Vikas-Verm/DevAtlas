# Task #020 completion report — Data and execution boundaries

## Scope and baseline

Task #019 is merged into `origin/dev` at `ab5fc8b90d4c88ad8280751c5c8b8f1c27ee6d52`.
Task #020 is authorized on `feature/DEVATLAS-020-data-execution-boundaries` for feature IDs
**2.15–2.20**: Database models, Database relationships, Authentication/authorization, Background
jobs, Events/queues and External integrations.

## Implementation

- `parser-adapters.ts` now emits typed `BoundarySyntaxEvidence` for supported Mongoose schema/model
  declarations and model operations, authentication-library references, async/timer boundaries,
  event registrations/emissions and supported external-client evidence.
- `data-boundaries.ts` reuses the existing explicit source-analysis authorization, native source
  acquisition, parser worker and resource limits. It returns versioned, deterministic, project- and
  snapshot-scoped evidence with sanitized metadata and category counts.
- Trusted IPC/preload methods `authorizeDataBoundaries` and `analyzeDataBoundaries` are allowlisted
  with strict request shapes. The renderer adds a compact Data & Boundaries tab, explicit Analyze /
  Reanalyze actions, category filtering, search, Inspector evidence and bounded pagination controls.
- Symbols, Dependencies, Application evidence and Data & Boundaries results now use page sizes 25,
  50 and 100 with stable loaded-set filtering and clamped page selection.
- Local terminology explains database, security, asynchronous, event and external-integration terms.

## Security prerequisite decision

**CONDITIONAL — bounded synthetic-project development only.** The implementation introduces no new
filesystem capability. It reuses explicit source authorization, descriptor-relative native reads,
hard-link/symlink rejection, identity checks, worker termination, 128 KiB per-file, 512 KiB aggregate,
32-file, two-second parser and concurrency-one limits. Database connections, external requests,
project execution, raw source output, secrets and arbitrary paths remain prohibited. Existing residual
TOCTOU and platform/packaging limitations remain applicable and prevent a production-readiness claim.

## Supported and unsupported patterns

Supported: Mongoose imports, `mongoose.Schema`/`mongoose.model` declarations, operations on observed
model identifiers, supported authentication-library imports, conservative auth call candidates,
`async`/`await`, timers, event registration/emission syntax, and bounded axios/http-client evidence.

Unsupported or intentionally not claimed: live databases, schema migration, runtime authentication
effectiveness, dynamic scheduling, event delivery, database relationship truth, request success,
credentials, query values, arbitrary `.find()` calls, network access and runtime tracing.

## Verification so far

- Node.js 20.19.0 is available in this environment; requested Node.js 24.15.0 is unavailable.
- pnpm 11.25.0 is available.
- Targeted core validation after implementation: **67 tests passed across 12 files**, including the
  preserved suites and new parser/data-boundaries coverage.
- Desktop validation: **16 tests passed across 4 files** after the IPC/preload/renderer changes.
- Full `pnpm check`: **exit 0**, with 131 aggregate tests (26 Python specification tests, 48 package/
  fixture tests, 67 core-engine tests and 16 desktop tests).
- Electron bridge smoke: **passed** with a fresh disposable user-data directory. The bridge reported
  `coreState: READY` and exposed `authorizeDataBoundaries` and `analyzeDataBoundaries`. This is not
  interactive Data & Boundaries acceptance.
- Fresh frozen-lockfile worktree validation: **passed** at committed SHA `35b2adc` (install and
  `pnpm check` both exited 0; 131 aggregate tests).
- Actual Electron Data & Boundaries interaction and 1280×800/1440×900 screenshots: **NOT VERIFIED**.
- Linux native CI: **NOT OBSERVED**.

## Remaining limitations

The parser is syntax-only and conservative. Evidence counts are counts of loaded evidence records,
not full-repository facts. The current UI pagination is presentation-only and does not add persistent
indexing. The existing native filesystem security limitations, explicit authorization requirement and
synthetic-project restriction remain in force. Feature-register statuses remain PLANNED pending owner
desktop acceptance.

## Owner testing

Use a disposable project containing a Mongoose schema/model, `User.findOne`, `User.updateOne`, an
`async` function with `await`, a timer, `events.on`, and an axios import. Connect it, open Structure,
approve **Analyze data & boundaries**, and verify evidence categories, source locations, limitations,
search, filtering and pagination. Add an unrelated `cache.find()` call and confirm it is not classified
as a database operation. Revoke or disconnect the project and confirm results are no longer current.

## Stop boundary

Task #021, runtime tracing, database connections, persistent indexing, Neo4j, vectors, AI, Jira,
network access and unrelated UI redesign are not included.

## R1 evidence accuracy and scalable navigation correction

The reported inaccuracies were traced to the typed parser-to-service mapping rather than the
native acquisition path. Database library imports were previously folded into the model count;
schemas and models were also combined. Async functions and await expressions were previously
counted as `ASYNC_BOUNDARY` jobs. Direct application routes were resolved only through router
mounts, so a direct `app.get()` route could be shown with an unresolved-composition suffix.

The correction now emits separate `DATABASE_LIBRARY`, `DATABASE_SCHEMA`, `DATABASE_MODEL`,
`DATABASE_RELATIONSHIP`, `DATABASE_OPERATION`, `ASYNC_FUNCTION` and `AWAIT_EXPRESSION` facts,
retains bounded Mongoose `ref` metadata, records the enclosing function for model operations,
and counts timer registrations as jobs independently. Direct application routes are resolved to
their declared path; only router routes requiring an unambiguous mount are composed.

The renderer now presents the expanded category counts, uses an em dash for non-applicable table
cells, provides source-file and HTTP-method filters plus stable sorting for Application evidence,
uses shared Data & Boundaries grid columns, and reports actual matching ranges such as
`Showing 176–200 of 201` with a separate total-analyzed count. Page changes and filter changes
reset the result scroll position and page. Symbols can be grouped by full relative source path
with bounded child pagination. Unknown boundary kinds remain explicit rather than blank.

Focused regression evidence:

- Core parser/application/data-boundaries suites: **67 passed across 12 files**.
- Full `pnpm check`: **exit 0**, **131 aggregate tests** (26 Python, 48 package/fixture, 67
  core-engine and 16 desktop tests). The earlier report's 157 figure was not reproducible and was
  an incorrect aggregation; the enumerated suites and command output total 131.
- `pnpm install --frozen-lockfile` and `pnpm check` in the prior clean committed worktree passed;
  a new clean worktree should be rerun after this R1 commit.
- Electron bridge smoke remains passed for READY and the data-boundaries IPC methods, but actual
  interactive Boundaries-Demo/Large-Project-Demo rendering at 1280×800 and 1440×900 is **NOT
  VERIFIED**. Linux native CI is **NOT OBSERVED**. Node 24.15.0 is unavailable here; Node
  20.19.0 and pnpm 11.25.0 were used.

Owner verification: use the existing Boundaries-Demo fixture and confirm separate library/schema/
model/relationship/operation rows, `Order.userId → User` relationship evidence, exclusion of
`cache.find()`, distinct async/await/timer counts and direct route paths. Use the 201-record fixture
to verify `Showing 176–200 of 201`, page 8 of 9 at 25 rows, page-size changes, full-set search and
scroll reset. Do not treat these instructions as GUI evidence until run in Electron.

Final R1 implementation commit: `64eac118e4667fa762f4d3832628069b0fcb0455` (pushed successfully to
`origin/feature/DEVATLAS-020-data-execution-boundaries` at the same SHA). GitHub CI status was not
observed from this environment.

## R2 final evidence and grouped-navigation correction

R2 preserves the owner-accepted analysis paths and adds the following evidence-backed corrections:

- Relationship records now retain schema name, field path, declared target, associated model when
  established, resolution status and relative source location. A supported fixture renders the
  equivalent of `Order.userId → User`; unresolved targets remain `UNRESOLVED` and no arbitrary
  literal values are returned.
- `jwt.verify()` is recognized only when the receiver is `jwt` or `jsonwebtoken`. It is counted as
  an observed authentication call with a limitation that effectiveness and token validity are not
  established. Other unsupported bindings remain unclassified.
- Grouped Symbols now shows the actual number of full relative-path file groups, total analyzed
  symbols, per-group child pages and ranges, and resets child pages when filters change. All-symbols
  mode retains global pagination.
- Application controls wrap as compact responsive rows while retaining search, kind/source/method
  filters, sorting, clear and reanalysis controls.

R2 verification:

- Core-engine suites: **67 passed across 12 files**.
- Full `pnpm check`: **exit 0**; 26 Python tests, 48 package/fixture tests, 67 core-engine tests
  and 16 desktop tests, **131 aggregate tests**. This is the reconciled count; the earlier 157
  figure is not supported by actual suite output.
- Native helper build, TypeScript checks, desktop renderer build and all repository tests passed.
- Fresh committed checkout validation and Linux CI were not rerun in this correction; Linux CI is
  **NOT OBSERVED**. Interactive Electron verification of the owner fixtures and screenshots is
  **NOT VERIFIED** in this environment.
- Existing security references remain: `SourceAnalysisService` enforces explicit authorization,
  native acquisition, worker termination/cancellation, 128 KiB per-file, 512 KiB aggregate, 32-file,
  two-second parser, bounded job and concurrency-one limits, revision validation and stale-result
  suppression. No new filesystem access was introduced.

Final R2 implementation commit: `777a52a00263656a4ff6590ec257843f81c20ef1`, pushed to
`origin/feature/DEVATLAS-020-data-execution-boundaries`; GitHub CI status remains not observed.

## R3 Inspector project-isolation correction

The owner-reported stale Inspector evidence was a renderer lifecycle defect. `backToWorkspace()`
cleared structure, symbol, dependency and application selections but omitted the Data & Boundaries
selection. In addition, tab buttons assigned `structureTab` directly, so a selection from one
analysis kind could remain while another tab became active. Analysis requests also had no renderer
generation guard, allowing a late result from an obsolete project context to publish.

The correction adds `inspector-selection.ts`, which requires project ID, snapshot ID, analysis kind
and, when present, source revision compatibility. Project switching, tab switching, structure
refresh, reanalysis, disconnection and revocation now invalidate scoped selections. Async Observe,
Structure and analysis results carry a generation token and are discarded when the project or
context is no longer current. Pagination does not invalidate legitimate selections. Invalid
selection attempts fall back to the existing project-level Inspector placeholder.

Regression evidence:

- `apps/desktop/tests/inspector-selection.test.ts` verifies Project A evidence is rejected in
  Project B, analysis-kind mismatch is rejected, and late source revisions are rejected.
- Desktop suite: **18 passed across 5 files** (up from 16); renderer typecheck passed.
- The two-project identity workflow is covered at the selection-boundary level using isolated
  synthetic project/snapshot/revision identities. Actual owner recording playback in Electron is
  **NOT VERIFIED** in this environment.
- Full `pnpm check` passed after the R3 source changes: 26 Python tests, 22 package/fixture tests
  (configuration 2, contracts 3, design tokens 3, module registry 3, Express fixture 11), 67
  core-engine tests and 18 desktop tests, for **133 aggregate tests**. A fresh committed
  checkout was not rerun for R3; Linux CI and GUI screenshot verification remain **NOT OBSERVED**.
  Existing source-analysis security controls remain unchanged:
  explicit authorization, native descriptor-relative acquisition, worker cancellation/termination,
  bounded source budgets, overall job deadlines, revision validation and stale-result suppression.

Final R3 implementation commit: `7a00c23` (push verification pending); the final report will record
the verified remote SHA.

## R4 Inspector and filter-lifecycle correction

The R3 selection guard was rejecting valid rows because the renderer's
`ProjectStructureSnapshot` interface omitted the actual `snapshotId` carried by the trusted
structure response. Every compatibility comparison therefore failed before Inspector details could
render. The fix restores that field in the renderer contract while retaining project, snapshot,
analysis-kind and source-revision checks.

Fresh analysis now resets search, category/kind, source-file and HTTP-method filters, sorting,
grouped mode, page numbers, child group pages and Inspector selection. Project observation,
structure discovery and returning to Workspace apply the same reset. Generation guards continue to
discard late results and late failures from obsolete project contexts.

User-facing terminology now uses Application Discovery, Discovered items, Detected in source and
Inferred from code patterns, while technical detection identifiers remain available as diagnostic
details. The relationship Inspector retains schema, reference field, source model, target model,
resolution, location, explanation and limitations, including `orderSchema.userId → User` and
`Order.userId → User` where model association is established.

R4 verification:

- `pnpm check`: **exit 0**.
- Actual suite output: 26 Python tests, 22 package/fixture tests, 67 core-engine tests and 18
  desktop tests = **133 aggregate tests passed**.
- Desktop regression suite: **18 passed across 5 files**, including the two-project selection
  identity tests in `apps/desktop/tests/inspector-selection.test.ts`.
- Renderer and core typechecks, native helper build, lint and desktop build passed.
- Fresh committed checkout and owner fixture playback in Electron: **NOT VERIFIED** in this
  environment. Linux CI and latest remote CI status: **NOT OBSERVED**.
- Security remains unchanged and conditional: explicit synthetic-project authorization, native
  descriptor-relative source acquisition, worker timeout/cancellation, 512 KiB aggregate and
  32-file limits, bounded overall deadlines, revision checks and no raw-source publication.

R4 implementation commit: `bb16aca`; the final documentation commit and remote branch SHA are
followed by documentation commit `73942d1`, verified at
`origin/feature/DEVATLAS-020-data-execution-boundaries`. GitHub CI status was not observed.

## R5 Inspector runtime regression correction

### Reproduction and confirmed root cause

The current checkout was launched with `pnpm dev:desktop` using the disposable persisted synthetic
projects. The live Electron window showed real Boundaries-Demo evidence rows while the Inspector
remained at `COMPLETED · select an entry for metadata`. The pre-fix regression test in
`services/core-engine/tests/project-structure.test.ts` failed because `snapshot.snapshotId` was
`undefined`.

Sanitized renderer diagnostics then showed the exact runtime mismatch for one project: evidence
snapshot `a2be9e66-b5a2-436b-ba2b-bee1dbf3ae27` versus displayed structure snapshot
`cf759bfd-fa3d-42c6-9964-eb374b026d9b`. R4 corrected only a renderer type declaration. At runtime,
structure discovery produced one snapshot while each analysis authorization performed a fresh
validated structure discovery and returned evidence for the newer snapshot. The renderer kept the
older displayed snapshot, so `isInspectorEvidenceCompatible` correctly rejected every valid row.

### Correction

- `ProjectStructureService` now emits runtime `snapshotId`, equal to its immutable `observationId`.
- Each analysis path adopts the trusted authorization snapshot before rendering rows. Source
  symbols use the outer source-authorization snapshot; dependencies, application and Data &
  Boundaries use their nested authorization snapshot.
- Application evidence now declares its runtime `projectId` and `snapshotId` fields in the
  renderer contract. Undefined identifiers remain invalid; no validation was bypassed.
- Temporary diagnostics were removed. Project, snapshot, analysis-kind, authorization, revision,
  generation and stale-result guards remain active.

### Regression and renderer evidence

- Before correction: `pnpm --filter @devatlas/core-engine test -- project-structure.test.ts --reporter=verbose`
  failed 1 test with `TypeError: .toMatch() expects ... got undefined`.
- After correction: the focused core suite passed **67 tests**; desktop Inspector suite passed
  **19 tests**. New tests cover stale displayed snapshot rejection, fresh analysis snapshot
  acceptance, and runtime structure/evidence snapshot identity.
- Actual Electron interaction passed on Boundaries-Demo: Structure `server.js`; Symbols
  `getUserService` then `updateUserService`; Dependencies `express` then `mongoose`; Application
  `GET /users/:id` then `authenticate`; Data & Boundaries `Order.userId → User` then `User`.
  The Inspector visibly updated after each selection. Screenshots were captured during this run.
- Security references retained and exercised by existing tests: worker termination/cancellation
  (`services/core-engine/tests/managed-client.test.ts`, `parser-adapters.test.ts`), aggregate
  limits and overall deadlines (`services/core-engine/tests/observations.test.ts`,
  `source-analysis.ts`), and revision/stale validation (`core.test.ts`, `source-analysis.test.ts`).

### R5 verification

- `pnpm check`: **exit 0**; 26 Python tests, 22 package/fixture tests, 67 core-engine tests and
  19 desktop tests = **134 aggregate tests passed**. Formatting, lint, typecheck and builds passed.
- Node available: **20.19.0**, not requested 24.15.0. pnpm: **11.25.0**.
- Electron was launched with disposable synthetic projects and actual renderer interaction was
  executed. No fixture source was installed or executed.
- Fresh committed-checkout verification and remote CI status are recorded after the final commit;
  Linux CI remains **NOT OBSERVED**.
- Implementation commit and remote SHA at code push: `bbc5a94dc340ddf9ca84b7daff4f91517cdb25d3`.
- A documentation-only follow-up records this verification; GitHub CI status was **NOT OBSERVED**
  from this environment.
