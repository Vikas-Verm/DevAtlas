# Task #021 completion report — Configuration and learned rules

## Scope and baseline

Task #020 is merged into `origin/dev` at `1f341619a87e5f5536d21a3ce9d7459b52539ba6` through
pull request #20. The Task #020 R5 implementation `bbc5a94` is an ancestor of that merge and the
final feature tip is `8303cbe`. The refreshed pre-Task #021 baseline passed `pnpm check` with 134
tests. The current branch is `feature/DEVATLAS-021-configuration-learned-rules`, created from
`origin/dev`.

Authoritative feature IDs are 2.21–2.23: Configuration/environment, Business rule extraction and
Runtime dependency learning.

## Implementation

- `services/core-engine/src/parser-adapters.ts` adds sanitized environment-reference and static
  configuration-declaration facts, bounded conditional/validation candidates, deterministic spans,
  classifications and explicit unsupported patterns for dynamic keys and shadowed `process` names.
- `services/core-engine/src/configuration-rules-analysis.ts` adds explicit source authorization,
  snapshot/revision/project-scoped results and three categories: configuration, business rules and
  runtime-dependency placeholders.
- Runtime placeholders reuse the existing source evidence identity shape and carry
  `notRuntimeVerified: true`; they do not claim database connectivity, HTTP success, event delivery,
  background execution or ordering.
- Trusted IPC, preload and renderer bridge methods are allowlisted. The Configuration & Rules view
  provides explicit Analyze/Reanalyze, search, category filters, stable loaded-set ordering,
  pagination at 25/50/100, accurate ranges and Inspector selection.
- The R5 Inspector lifecycle remains fail-closed on project, snapshot, analysis-kind, revision and
  generation identity. Project switching, reanalysis and refresh clear obsolete results, filters,
  page numbers and selections.

## Supported and unsupported patterns

Supported environment references are `process.env.NAME` and `process.env["NAME"]`; names are exposed
without values. Supported declarations are conservative `config`, `configuration`, `settings` or
`options` object/`defineConfig` declarations. Supported rule candidates include conditional
comparisons, validation checks, guard clauses, conditional exceptions, early returns and bounded
validation-style calls. Existing supported database, HTTP, event and timer facts become static
runtime placeholders.

Unsupported or intentionally unclaimed: dynamic environment keys, shadowed `process` identifiers,
secret values, arbitrary literals, sensitive error messages, semantic business meaning, complete
control-flow graphs, rule evaluation, runtime tracing, database connections, successful API requests,
event delivery, background execution and execution order. Unsupported formats are reported rather
than guessed.

## Synthetic fixture

The disposable Electron fixture was created with:

```sh
mkdir -p /private/tmp/DevAtlas-Task021-Demo/src /private/tmp/DevAtlas-Task021-Demo/config
```

It contained dot and literal-bracket environment references, a dynamic key, a shadowed `process`,
conditional credit-limit and customer-status checks, conditional rejection, validation-style syntax,
HTTP/event/timer references and a sensitive sentinel. A second disposable project contained a distinct
`OTHER_PORT` reference for project-isolation testing. No fixture dependencies were installed and no
fixture source was executed.

Expected Electron results: 3 environment references, 1 configuration declaration, 3 rule candidates,
6 runtime placeholders, `DYNAMIC_ENVIRONMENT_KEY` and `SHADOWED_PROCESS_IDENTIFIER`; sentinel values
and URL literals absent from evidence.

## Verification

- Baseline after refreshed PR #20 merge: `pnpm check` passed with 134 tests. The sandbox-only first
  attempt failed at the disposable fixture server with `listen EPERM`; the elevated rerun passed.
- Focused post-change core tests: 69 passed. Focused desktop tests: 20 passed. Desktop main/renderer
  typecheck passed.
- Actual Electron renderer verification passed using the native helper, preload, IPC and parser
  worker. The Configuration & Rules view showed the expected counts and unsupported patterns.
  Selecting `config` then `PORT` updated the Inspector immediately. Search and category filtering
  worked; Reanalyze reset the search, category, page and selection. A second project showed only
  `OTHER_PORT` evidence and its Inspector heading, not the first project’s evidence.
- A 1440×900 Electron screenshot was captured. 1280×800 resizing was not available through the
  native helper in this environment. Existing Task #020 R5 renderer regression tests remain in the
  suite; no existing view was redesigned.
- Security references retained: ADR-0045 source authorization and descriptor-relative acquisition;
  worker termination/cancellation in `source-analysis.ts` and managed-client/parser tests; 128 KiB
  per-file, 512 KiB aggregate, 32-file, deadline and concurrency-one limits; revocation, revision
  validation and stale-result suppression in existing core tests.

Node.js 24.15.0 was unavailable; Node.js 20.19.0 and pnpm 11.25.0 were used. GitHub CI status could
not be queried because GitHub CLI authentication was unavailable; no CI PASS is claimed.

Final `pnpm check` passed with **137 tests**: 26 Python specification tests, 11 fixture tests, 2
configuration tests, 3 contract tests, 3 design-token tests, 3 module-registry tests, 69 core-engine
tests and 20 desktop tests. Formatting, lint, typecheck and builds passed. The implementation commit
and remote branch SHA at code push are `23f343d7a39d8c1345f403062c353813b134d4ab`.

A fresh local clone at that commit was clean and contained no generated `node_modules`. `git worktree
add` was attempted but blocked by the environment's read-only `.git/worktrees` area; the clone was
used for the equivalent committed-checkout verification.

## Learning and traceability

Learning material is in `docs/learning/PHASE_2_021_CONFIGURATION_LEARNED_RULES.md`. Feature-register
rows 2.21–2.23 are marked `IMPLEMENTED_UNVERIFIED` with this report and test references; owner
acceptance remains distinct from implementation evidence.

The follow-up documentation commit records the final verification; GitHub CI remains **NOT OBSERVED**.

## Stop boundary

No persistent indexing, Neo4j, Git intelligence, runtime tracing, vectors, RAG, AI agents, MCP, Jira,
project execution, network access, database connection, Task #022 work or merge into `dev` was done.

## DEVATLAS-021-R1 — Blueprint integrity and shared analysis workspace

### Confirmed CSV root cause and correction

The failing validator regression was reproducible before correction with:

```sh
python3 -m unittest tests.test_validate_blueprint -v
```

Six tests failed in `mutate_csv()` at `writer.writerows(rows)` with `ValueError: dict contains
fields not in fieldnames: None`. `FEATURE_REGISTER.csv` has eight columns, but records on lines 42–44
(feature IDs 2.21, 2.22 and 2.23) had a trailing ninth comma. `csv.DictReader` therefore stored an
extra field under the `None` key. The records were repaired using CSV-aware serialization. The
validator now checks the exact header, rejects unexpected extra fields with the record line number,
rejects missing fields and uses `extrasaction="raise"` in the mutation helper. The new malformed-record
regression test passes. No requirements, IDs, counts or evidence were discarded.

### Shared workspace implementation

`apps/desktop/src/renderer/App.vue` now provides a compact project header, six discoverable tabs before
analysis, tab-local Analyze/Reanalyze actions, Structure-only discovery controls, horizontally
overflowing tab navigation, shared scrollable evidence tables, sticky headers, fixed pagination and a
collapsible/resizable Inspector. Configuration rows use readable labels, retain technical kinds as
secondary diagnostics, show rule classifications/explanations and show runtime placeholders as
“Not runtime verified”. Unsupported-pattern detail is behind contextual disclosure. Existing R5
selection validation, project isolation, revision/snapshot checks, authorization, stale-result
suppression and filter/page/selection reset behavior were preserved.

### Actual Electron verification

The actual Electron app was launched with native helper, preload, IPC and parser worker against
disposable projects. At the available 1440×900 viewport I verified pre-analysis empty states, all six
tabs, per-tab authorization, completion, search/filter controls, pagination controls, two changing row
selections in Symbols, Dependencies, Application, Data & Boundaries and Configuration & Rules,
Inspector collapse/restore, reanalysis lifecycle and switching to `DevAtlas-Task021-Other` without
cross-project evidence. The captured screenshots show the Inspector open and collapsed. A native
window resize to 1280×800 was attempted but the helper treated the coordinate as text selection rather
than a window resize; no 1280×800 GUI PASS is claimed.

The available disposable `task021` fixture produced 4 environment references, 1 configuration
declaration, 3 rule candidates and 10 runtime placeholders (18 rows); the available
`DevAtlas-Task021-Other` fixture produced 1 environment reference, 1 declaration, 1 rule candidate
and 1 runtime placeholder (4 rows). These are fixture-specific counts and are not relabeled as the
owner-confirmed 16/2 fixtures. The owner-confirmed 3/1/3/9/16 Configuration-Demo result remains an
acceptance target to be rerun with that exact fixture copy. The first compact-density screenshot
showed fewer than eight complete rows at 1440×900, so the R1 stylesheet was tightened and renderer
tests/build were rerun; a post-density Electron screenshot at both requested viewport sizes remains
unavailable in this environment.

### R1 verification and security

- `python3 -m unittest tests.test_validate_blueprint -v`: 11 passed, including the malformed CSV
  regression.
- Elevated `pnpm check`: passed; 27 Python specification tests, 11 fixture tests, 2 configuration
  tests, 3 contract tests, 3 design-token tests, 3 module-registry tests, 69 core-engine tests and
  20 desktop tests: **138 tests total**. Formatting, lint, typecheck and production builds passed.
- Sandboxed `pnpm check` failure was environmental only: fixture server bind `EPERM 127.0.0.1`; the
  elevated rerun passed. Node.js 24.15.0 was unavailable; Node.js 20.19.0 and pnpm 11.25.0 were used.
- Security references remain ADR-0045 and `services/core-engine/src/source-analysis.ts`: worker
  termination/cancellation, concurrency one, 128 KiB individual / 512 KiB aggregate / 32-file
  source budgets, overall deadline, descriptor-relative native acquisition, symlink/hard-link rejection,
  authorization revocation, revision validation and stale-result suppression. No source values,
  secrets, project execution, network/database access or filesystem capability was added.
- GitHub CI status was not observable because GitHub CLI authentication was unavailable; no CI PASS
  is claimed. The final R1 implementation SHA is `4142dfa1cf8eab281e30b16911822d74fb390dad`;
  the current remote branch tip (documentation follow-up included) is
  `1a5219f7eecd0803711e887362867354bd38dfe1`. Fresh committed-checkout verification follows this
  pushed tip.

## DEVATLAS-021-R2 — Layout correction and blueprint clarification

### Implementation

The compact workspace header now keeps Back to Workspace, project name and connection status in one
responsive row. The redundant PROJECT STRUCTURE heading was removed. Statistics and read-only status
are in a concise secondary row, with optional metadata behind disclosure. A future branch-selector
slot is represented as planned text only; no Git operation was added.

The Inspector collapsed state is a fixed 48px icon-only rail with a keyboard-accessible toggle, a
screen-reader label and an Expand Inspector tooltip. The expanded state preserves resizing and all R5
selection guards. Shared evidence-table CSS now uses one `--evidence-grid` definition per table type
for both header and body, preserving sticky headers, independent scrolling and fixed pagination.
Typography remains readable while rows are compacted for the eight-row target.

### Blueprint and architecture updates

Updated `MASTER_PRODUCT_BLUEPRINT.md`, `docs/MODULE_SPECIFICATIONS.md`, `docs/ENGINEERING_SPEC.md`,
`docs/PHASE_2_IMPLEMENTATION_PLAN.md`, `docs/PHASE_0_3_TRACEABILITY.md` and new ADR-0046. Existing
authoritative mappings are preserved:

- Branch-aware workspace: Module 13 / 13.01–13.35 and Module 14 / 14.01–14.16.
- Intelligent API Workbench: Module 15 / 15.01–15.26.

The documents distinguish project/worktree/branch/commit/working-tree revision, dirty and untracked
protection, detached HEAD, conflicts, external branch changes, revision invalidation, cached knowledge
validation and optional worktrees. They specify the complete planned Postman-like API Workbench,
including route discovery, provenance-aware fields, schema classification, environments, auth, cURL,
OpenAPI, collections/history, mocking, comparisons, performance, assertions, flow/debugging/trace
integration and security boundaries. No Git checkout, HTTP request execution, runtime instrumentation
or persistent indexing was implemented.

### R2 verification status

The first R2 renderer test caught a stale security assertion after the header text move; the wording was
restored in the metadata disclosure and the test is retained. Final R2 verification must include the
post-change Electron screenshots and full `pnpm check`; no GUI result is claimed for an interaction not
executed. Security references remain ADR-0045, ADR-0046 and `source-analysis.ts` for worker termination,
cancellation, aggregate/file limits, deadlines, revision validation, native acquisition and secret
protection. Feature-register counts and statuses remain unchanged.

### R2 final verification

- `pnpm --filter @devatlas/desktop test`: 20 passed. `python3 -m unittest tests.test_validate_blueprint -v`:
  11 passed, including the malformed CSV regression.
- Elevated `pnpm check`: passed with 138 tests total: 27 Python specification, 11 fixture, 2
  configuration, 3 contract, 3 design-token, 3 module-registry, 69 core-engine and 20 desktop tests.
  Formatting, lint, typecheck and production builds passed. Node.js 20.19.0 and pnpm 11.25.0 were
  used; Node.js 24.15.0 was unavailable. The sandbox run's fixture-server `EPERM 127.0.0.1` was
  environmental; the elevated rerun passed.
- Actual Electron post-change verification used the native helper, preload, IPC and parser worker at
  1440×900. The screenshot shows the compact one-row header, aligned Configuration & Rules columns and
  10 complete visible rows with the Inspector open. Selecting `Validation library check` immediately
  populated the Inspector with candidate, classification, explanation, enclosing function, relative
  source and location. Collapsing the Inspector produced a 48px icon-only rail with an accessible
  `Expand Inspector` control; the collapsed screenshot retained 10 complete rows.
- A native resize attempt to 1280×800 was attempted, but the available helper treated the coordinate
  as text selection. No 1280×800 GUI PASS is claimed. This R2 session's disposable fixture produced
  13 records (3 environment references, 1 declaration, 3 rule candidates and 6 runtime placeholders),
  not the owner-confirmed 16-record fixture. GitHub CI was not observable because CLI authentication
  was unavailable; no CI PASS is claimed.
- No Git checkout/mutation, HTTP request execution, runtime instrumentation or persistent indexing was
  added. The branch remains unmerged and Task #022 was not started.
- Final implementation commit and remote branch tip before this report-only follow-up: `aff9ba14d2f7632f5fee41fa933deb8a94873eab`.
  A fresh clone at that exact SHA was clean after `pnpm install --frozen-lockfile` and passed the full
  `pnpm check`. The final report follow-up commit is the new remote tip listed in the handoff.
