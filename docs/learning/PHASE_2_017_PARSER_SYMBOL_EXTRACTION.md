# Phase 2.017 — Parser and symbol extraction

## What this slice teaches

Task #017 adds a small syntax-only parser boundary without widening connected-project filesystem access. `services/core-engine/src/parser-adapters.ts` uses the existing TypeScript 5.9 compiler API to build a syntax tree from an explicitly trusted in-memory synthetic buffer. The adapter walks that tree and emits deterministic function, class and method evidence with project scope, relative path, snapshot reference and source spans.

The implementation deliberately separates:

- language/framework hints from syntax parsing;
- syntax facts from semantic resolution;
- static evidence from runtime behavior;
- parser authorization from filesystem authorization.

Lines and columns are 1-based; offsets are UTF-16 source offsets, matching the TypeScript compiler API. Symbol ordering is by start offset, kind and name. Evidence contains metadata only and never returns source text.

## Security and resource boundary

`connectedSourceParsingGate()` returns `BLOCKED / UNSUPPORTED_SAFE_SOURCE_ACQUISITION`. ADR-0045 permits the existing bounded metadata and approved-manifest operations, but does not yet provide a generic descriptor-backed source-byte acquisition operation safe for parser input. The parser therefore accepts `sourceKind: IN_MEMORY_SYNTHETIC` only. It does not accept renderer paths, execute project code, resolve imports or read project configuration.

The default parser limits are 128 KiB per source, 512 KiB aggregate budget (for the future batch boundary), 32 files, 10,000 AST nodes, 32 diagnostics, a 2-second deadline and concurrency 1. Oversize, cancellation and AST/deadline limits produce explicit partial or cancelled results.

## Files and functions

- `services/core-engine/src/parser-adapters.ts`: `ParserCapabilityRegistry`, `TypeScriptSyntaxAdapter.parse`, `span`, `displayName` and `connectedSourceParsingGate`.
- `services/core-engine/tests/parser-adapters.test.ts`: deterministic JS/TS, location, malformed, empty, unsupported, cancellation and budget checks.
- `services/core-engine/src/index.ts`: additive public exports only.

## Exercise

Add a synthetic TypeScript input containing a named class method, an arrow function nested inside a method and a CRLF line ending. Predict the 1-based line/column span, run the focused test, and explain why the arrow function is reported as `<anonymous>` rather than assigned a semantic variable name.

## Interview questions

1. Why is a syntax tree not evidence that a function can execute at runtime?
2. Why must parser source acquisition be authorized separately from a renderer-provided path?
3. Which protections are still needed before a connected project can safely provide arbitrary source bytes to this adapter?

## Next learning step

Review descriptor-relative source acquisition and revision-bound evidence before implementing any connected parser integration. Dependency relationships and API discovery remain Task #018/#019 work and are intentionally outside this slice.
