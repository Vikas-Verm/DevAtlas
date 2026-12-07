# Phase 2.021 — Configuration and learned rules

Task #021 adds bounded static evidence for feature IDs 2.21–2.23. It does not read environment
values, evaluate rules, execute a project, connect to a database or verify runtime dependencies.

## Three concepts

### 1. Configuration references versus configuration values

`process.env.PORT` and `process.env["NODE_ENV"]` are reference identities. They tell us which name
the code asks for; they do not reveal the value, prove that the name is configured, or prove that it
is mandatory. Literal bracket access is supported. Dynamic keys and shadowed `process` identifiers
remain explicit unsupported patterns. Configuration declarations expose only a safe declaration name,
never object literals or credentials.

Code-reading references:

- `services/core-engine/src/parser-adapters.ts`: `environmentReferenceFor` and
  `configurationEvidenceFor`.
- `services/core-engine/src/configuration-rules-analysis.ts`: sanitized configuration projection.
- `apps/desktop/src/renderer/App.vue`: Configuration & Rules category, filters and Inspector.

### 2. AST guard detection versus business-rule interpretation

The parser can observe an `if` comparison, a guard return, a conditional throw or a supported
validation-style call. Those are candidates, not business meaning. The result preserves a source span,
enclosing function, category, explanation and `OBSERVED`/`INFERRED` classification while excluding
literal values and error messages. No control-flow graph or runtime verification is produced.

Code-reading references:

- `services/core-engine/src/parser-adapters.ts`: `businessRuleEvidenceFor`.
- `services/core-engine/tests/parser-adapters.test.ts`: positive, negative and sanitization cases.
- `services/core-engine/tests/configuration-rules-analysis.test.ts`: authorized end-to-end projection.

### 3. Static dependencies versus runtime dependencies

An environment access, database operation, HTTP client call, event registration or timer can be a
static dependency placeholder. It does not establish connectivity, delivery, execution order or
success. Runtime placeholders carry a shared source-evidence identity and `notRuntimeVerified: true`.

Code-reading references:

- `services/core-engine/src/configuration-rules-analysis.ts`: runtime placeholder projection.
- `services/core-engine/src/source-analysis.ts`: authorization, bounded acquisition and cancellation.
- `docs/adr/ADR-0045-bounded-observation-security.md`: source authorization and fail-closed limits.

## Independent coding exercises

1. Add `process.env["DATABASE_URL"]` and a second configuration declaration to a disposable fixture.
   Predict the two reference names and confirm that no values are returned.
2. Add a conditional comparison, an early return and a validation-library call. Predict the rule kind,
   enclosing function and classification before running the parser test.
3. Add `cache.find()` and `events.on()` to the fixture. Explain why the former is not a database
   operation without a recognized model and why the latter is a runtime placeholder rather than a
   delivery guarantee.

## Interview questions

1. Why is `process.env.PORT` useful evidence even when DevAtlas must never read `PORT`?
2. What evidence would be required before a static `if` branch could be treated as a business rule?
3. Why must a static HTTP-client reference remain separate from a verified successful API request?

## Spaced revision

- Day 1: explain reference identity, candidate classification and runtime-placeholder limitations.
- Day 3: trace one environment reference from AST node to Inspector row.
- Day 7: review dynamic-key and shadowed-identifier fail-closed behavior.
- Day 14: compare static dependency identity with source revision and snapshot validation.
- Day 30: extend the synthetic fixture with one supported and one unsupported configuration pattern,
  then update the expected evidence without exposing a sentinel value.

## R1 engineering learning

### Blueprint data integrity and shared workspace state

Code-reading references:

- `scripts/validate_blueprint.py`: exact CSV header and record-shape validation.
- `tests/test_validate_blueprint.py`: CSV-aware mutation and malformed-record regression.
- `apps/desktop/src/renderer/App.vue`: shared tab navigation, evidence tables, pagination and
  collapsible Inspector.

The R1 CSV failure demonstrates that a declared header is not enough: a trailing delimiter creates a
runtime `None` field in Python's `DictReader`. The safe pattern is to validate the header and every
record before mutation, then serialize with an explicit field list and `extrasaction="raise"`.

The shared workspace also separates navigation state from analysis state. Tabs can be visible before
authorization, while each tab owns its Analyze/Reanalyze action. Result rows remain projections of
trusted response identities; changing tabs, projects or analysis generations must clear obsolete
selection and filters. A compact table is useful only when it remains readable and its actual visible
row count is measured at the target viewport.

Independent exercises:

1. Add a quoted comma inside one evidence field and verify the CSV validator preserves it as one field.
2. Add a ninth field to a fixture row and predict the exact line-numbered validation error.
3. Add a new evidence tab with an empty pre-authorization state and explain which selection identities
   must be checked before its Inspector can render.

Open-ended interview questions:

1. Why should CSV validation reject an unexpected field instead of silently truncating it?
2. Which state belongs to a tab, and which state must be shared across all analysis tabs?
3. How would you prove that a compact workspace is more usable without hiding evidence or shrinking
   text below an accessible size?

Spaced revision:

- Day 1: reproduce the `DictReader` `None` field from an extra delimiter.
- Day 3: trace a trusted evidence row from IPC response to Inspector selection.
- Day 7: review project/snapshot/revision/generation guards and filter reset watchers.
- Day 14: measure visible rows at 1280×800 and 1440×900 with Inspector open and collapsed.
- Day 30: design a new shared table projection while preserving source sanitization and pagination.

## R2 architecture learning

Code-reading references:

- `MASTER_PRODUCT_BLUEPRINT.md`: branch-aware project workspace and API Workbench contracts.
- `docs/ENGINEERING_SPEC.md`: Git algorithm, revision identity and bounded request-execution boundary.
- `docs/adr/ADR-0046-branch-aware-workspace-api-workbench-boundaries.md`: security consequences.
- `apps/desktop/src/renderer/App.vue`: responsive header, Inspector rail and shared table grid.

Three concepts to revise:

1. A Git commit is not a complete source identity when a worktree contains uncommitted or untracked
   files; project, worktree, branch, commit and working-tree revision must remain distinct.
2. Static API discovery predicts request structure and provenance. It does not authorize a request or
   prove an internal execution trace, database operation or deployed source match.
3. A compact table is an interaction contract: header/body columns must share definitions, the result
   region must scroll independently, and visible rows must be measured at each target viewport.

Exercises:

- Draw the state transition when an IDE changes branches while an analysis job is pending. Identify
  every stale object that must be invalidated.
- Design a request template for a route with one path parameter, one optional query field and an
  unknown body field. Label provenance and explain why none is automatically required without schema
  evidence.
- Measure eight visible rows with the Inspector open and collapsed at 1280×800 and 1440×900 without
  reducing text below the readable design token size.

Spaced revision for R2: Day 1 review identity separation; Day 3 review static-vs-runtime API evidence;
Day 7 review explicit Git/request authorization; Day 14 review stale invalidation and redaction; Day 30
write a small acceptance matrix mapping Module 13/14/15 IDs to evidence without marking planned work
implemented.
