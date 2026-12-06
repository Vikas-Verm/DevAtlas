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
