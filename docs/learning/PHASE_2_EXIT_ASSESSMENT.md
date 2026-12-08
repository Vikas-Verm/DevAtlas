# Phase 2 exit assessment learning note

## Evidence traceability

An evidence matrix connects a requirement to implementation, automated tests, runtime acceptance, security
boundaries and limitations. A green unit test proves the tested contract; it does not prove Electron layout,
platform behavior or CI. Keep implementation status, acceptance status and phase-exit status as separate
fields so a missing screenshot cannot be hidden by a passing parser test.

## Verification versus validation

Verification asks whether the repository behaves according to its written contracts: validators, typechecks,
unit tests and security invariants. Validation asks whether the owner’s real workflow is useful and correct:
actual Electron interaction, project switching, viewport behavior, fixture counts and Inspector results.
Both are required for a phase gate; neither should be inferred from the other.

## Architecture readiness

Phase 3 graph projections require stable identity, provenance, revision, authorized scope, coverage and
invalidation semantics. Partial coverage is not absence, unresolved edges are not confirmed relationships,
and static evidence is not runtime observation. Architecture Explorer must therefore consume compatible
versioned evidence rather than bypassing Phase 2 limitations.

## Code-reading references

- `services/core-engine/src/coverage.ts` and `services/core-engine/tests/coverage.test.ts`: denominators,
  sanitized diagnostics and complete/partial states.
- `services/core-engine/src/source-analysis.ts` and `source-analysis.test.ts`: authorization, native
  acquisition, revisions, parser worker outcomes and stale-result suppression.
- `services/core-engine/src/incremental-knowledge.ts` and `incremental-knowledge.test.ts`: reuse, reparse,
  deletion confirmation, unknown state and cross-project authorization.
- `docs/PHASE_2_IMPLEMENTATION_PLAN.md` and `docs/PHASE_3_IMPLEMENTATION_PLAN.md`: explicit boundaries and
  future Architecture Explorer gates.

## Independent exercise

Implement a small TypeScript gate evaluator that accepts a matrix of `{mandatory, status, evidence}` rows.
It must return READY only when every mandatory row is PASS or has an explicitly approved deferral; FAIL and
NOT VERIFIED must block readiness. Add cases for missing Electron evidence, approved watcher deferral and a
partial coverage report.

## Interview questions

1. How can a bounded static analysis pipeline be safe and sufficiently complete for a downstream graph
   without claiming runtime truth?
2. Why does green CI fail to prove UI acceptance, and what evidence closes that gap?
3. When is a deferral valid, and how do you prevent it from becoming silent requirement removal?

## Active recall

Review on Days 1, 3, 7, 14 and 30: explain why green CI does not prove UI acceptance; why partial coverage
is not absence; and what explicit authorization makes a deferral legitimate.

## R1 engineering concepts

Cache eviction keeps session memory bounded by enforcing the eight-project, 32-file-per-project and aggregate
byte limits in `services/core-engine/src/incremental-knowledge.ts`. The service touches entries on access and
evicts the least-recently-used unprotected project; it never evicts the project whose new snapshot is being
published. Reacquisition after eviction is a fresh authorized analysis, not a claim that old facts survived.

Incremental equivalence means that unchanged parser facts and the resulting coverage/limitations agree with a
clean analysis of the same authorized snapshot. The comparison in
`services/core-engine/tests/incremental-knowledge.test.ts` covers `SYMBOLS`, `DEPENDENCIES`, `APPLICATION`,
`DATA_BOUNDARIES` and `CONFIGURATION_RULES`, normalizing only the documented reused-facts count. Snapshot,
source digests, locations, diagnostics and view facts remain compared.

Bounded scheduling prevents rapid refresh requests from creating unbounded work. Same-project requests
coalesce onto one promise; different projects serialize at one active refresh, allow four queued jobs and
return `REFRESH_QUEUE_FULL` beyond that bound. Cancellation and revocation still prevent publication.

## Code-reading exercises

1. Read `IncrementalKnowledgeService.update`, `startRefresh`, `evictIfNeeded` and `touch`. Explain which
   operation changes LRU order and why the protected key matters.
2. Write an independent TypeScript bounded-cache test that inserts nine projects, reads project one before
   the ninth insert, and proves project two—not the recently read project—is evicted.
3. Write an independent equivalence test that runs the five `CoverageAnalysisKind` values with and without
   reusable parser facts, compares all evidence and limitations, and isolates only the reuse counter.
4. Write an independent scheduler test with a deferred worker: submit two requests for one project and five
   distinct projects, then prove one coalesced operation, one active operation, four queued operations and one
   deterministic queue-full result.

## Open-ended interview questions

1. When is LRU eviction safer than rejecting a new project, and what evidence must be retained after
   reacquisition?
2. How would you prove incremental equivalence when a dependent import changes but the imported file digest does
   not?
3. What is the difference between coalescing identical refresh intent and cancelling obsolete refresh intent,
   and which authorization/revision checks must still run?

## Spaced revision

Day 1: draw the cache/scheduler state transition and name every bound. Day 3: implement the bounded-cache
exercise from memory. Day 7: explain the five-view equivalence normalization without looking at the test.
Day 14: review cancellation, revocation and stale publication paths. Day 30: re-evaluate whether any proposed
automatic watcher or durable recovery design preserves the current read-only security boundary.

## Standalone tutor prompt

> Tutor me on DevAtlas Phase 2 evidence closure using the actual files
> `services/core-engine/src/incremental-knowledge.ts`,
> `services/core-engine/tests/incremental-knowledge.test.ts`, `docs/PHASE_2_IMPLEMENTATION_PLAN.md` and
> `docs/PHASE_3_IMPLEMENTATION_PLAN.md`. Ask me to explain cache capacity and LRU eviction, clean/incremental
> equivalence, same-project coalescing, bounded cross-project scheduling, cancellation and the difference
> between explicit refresh and deferred filesystem monitoring. Give one TypeScript exercise, challenge any
> claim that relies only on counts, and finish with the Day 1/3/7/14/30 recall schedule. Do not invent a
> Phase 3 implementation or treat static evidence as runtime truth.
