# Phase 2.023 — Coverage and Unsupported Patterns

## Core concepts

1. A denominator is an evidence boundary, not a guess. Structure entries, eligible source files, acquired
   bytes and parsed inputs answer different questions and must not be collapsed into one project score.
2. Unsupported is not failed. A dynamic key, unresolved relationship, policy exclusion, acquisition
   rejection, parser failure and budget stop have different causes and next actions.
3. Complete coverage is scoped coverage. A complete result means complete within the declared snapshot,
   source policy and budgets; it never means every language construct or runtime path was examined.

## Code-reading references

- `services/core-engine/src/coverage.ts`: DTOs, state mapping, denominator semantics and sanitization.
- `services/core-engine/src/source-analysis.ts`: authorization, native acquisition, parser outcomes and
  snapshot-bound coverage attachment.
- `services/core-engine/src/dependency-analysis.ts`: unresolved static relationship diagnostics.
- `apps/desktop/src/renderer/App.vue`: bounded Coverage disclosure inside the R2 shared content track.
- `services/core-engine/tests/coverage.test.ts` and `source-analysis.test.ts`: deterministic evidence cases.

## Exercises

- Given a partial structure snapshot with 10 eligible files and 6 acquired files, explain why a 60%
  whole-project score is invalid and list the unknown inputs.
- Trace `DYNAMIC_ENVIRONMENT_KEY` from parser adapter to the sanitized renderer diagnostic without exposing
  the dynamic expression or any environment value.
- Add a test proving a revoked project cannot publish a coverage report with current-state semantics.

## Open-ended interview questions

1. When should a product show a ratio, and when is a labeled count more honest?
2. How would you distinguish an unsupported syntax feature from a parser failure in an IDE without leaking
   source text?
3. What evidence is required before an unresolved static import can become a runtime dependency claim?

## Answer key

- Exercise 1: the denominator is not complete; 4 files are unobserved, so the report must remain partial
  and carry counts/limits instead of a percentage.
- Exercise 2: parser emits a deterministic code; coverage maps it to a generic category/message and keeps
  only a safe relative path, never source text or environment values.
- Exercise 3: retain project/grant/snapshot/revision scope, acquire current authorized bytes, establish a
  supported parser/adaptor relationship and separately label runtime verification; static syntax alone is
  insufficient.

## Spaced revision

Review on Day 1, 3, 7, 14 and 30. Recompute a valid denominator, classify one unsupported outcome and
explain why a partial result cannot prove absence before revisiting the implementation.

## R1 additions

### Code-reading references

- `apps/desktop/src/renderer/App.vue`: the single Coverage toggle, accessible state and bounded details.
- `apps/desktop/src/main/workspace-ipc.ts` and `services/core-engine/src/source-analysis.ts`: the empty
  authorized scope boundary and fail-closed non-empty selection checks.
- `services/core-engine/src/parser-adapters.ts`: parser diagnostics remain separate from extracted facts;
  the malformed fixture demonstrates why recovered syntax must not be presented as clean analysis.

### Independent exercise

Create an authorized empty synthetic project and a one-file project containing `export function broken( {`.
Predict the status, ratio, diagnostics and symbol count for each, then write assertions that distinguish a
zero denominator from a failed authorization and a parser `PARTIAL` result from a clean `COMPLETED` result.

### Open-ended interview questions

1. Why is allowing an empty authorized selection safe only after authorization has established that the
   project has no eligible files?
2. When should a parser expose recovered facts, and what evidence prevents a recovered AST from being
   mistaken for clean syntax coverage?
3. Which accessibility properties make a custom disclosure equivalent to a usable native disclosure?

### Active recall schedule

On Days 1, 3, 7, 14 and 30, explain: root-inclusive observed entries versus file-only denominators; the
   zero-denominator rule; safe parser diagnostic mapping; and `aria-expanded`/`aria-controls` state.
