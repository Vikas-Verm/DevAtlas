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
