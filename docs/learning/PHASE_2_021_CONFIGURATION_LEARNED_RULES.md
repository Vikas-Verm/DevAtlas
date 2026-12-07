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
