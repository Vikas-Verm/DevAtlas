# Phase 3 entry review — Engineering Academy

## What, why and product contribution

Phase 3 turns supported Phase 2 evidence into a useful Architecture Explorer without replacing canonical
source facts. The product contribution is a one-click, read-only view where a developer can follow supported
File→Function→API relationships, inspect relative provenance, and see unknown or stale evidence honestly.
The graph is a rebuildable projection, not proof of runtime behavior or complete architecture.

## Core concepts

### Property graphs and stable identities

A property graph stores typed nodes and edges with properties. DevAtlas identities must be deterministic and
scoped by workspace, project and revision; a path or display name alone is not an identity. Stable identity
prevents duplicate nodes on repeat indexing and prevents one workspace from resolving another workspace’s
evidence.

### Transactional idempotent projection and provenance

Projection work should upsert the same identity repeatedly without duplicates, publish a checkpoint only after
bounded validation, and retain source revision, relative path, line/column, coverage and evidence state.
SQLite remains canonical; Neo4j is derived and rebuildable. A failed projection is stale/unavailable, not a
reason to discard canonical facts.

### Bounded graph traversal and authorization

Every traversal needs authorized workspace/project/revision scope, parameterized predicates, a depth cap and
a result cap. Missing edges are unknown under partial coverage, not proof of absence. The renderer may use
typed traversal operations, never arbitrary Cypher or raw credentials.

## Actual code-reading references

- `services/core-engine/src/source-analysis.ts` and `services/core-engine/tests/source-analysis.test.ts`:
  authorization, revision, SHA-256 facts, worker limits and stale/cancelled publication.
- `services/core-engine/src/coverage.ts` and `services/core-engine/tests/coverage.test.ts`: complete,
  partial, unavailable and sanitized evidence semantics.
- `services/core-engine/src/incremental-knowledge.ts` and
  `services/core-engine/tests/incremental-knowledge.test.ts`: revision-scoped reuse, LRU/cache bounds,
  coalescing, cancellation and unknown deletion semantics.
- `services/core-engine/src/dependency-analysis.ts`, `application-analysis.ts` and
  `configuration-rules-analysis.ts`: supported static relationship facts and limitations.
- `apps/desktop/src/main/workspace-ipc.ts` and `apps/desktop/src/renderer/App.vue`: trusted IPC and the
  existing shared workspace/Inspector lifecycle to be reused by Architecture Explorer.
- `docs/DATA_ARCHITECTURE.md`, `docs/PROJECTION_CONSISTENCY_MODEL.md`, ADR-0009, ADR-0045, ADR-0046 and
  ADR-0048: canonical/derived separation, stale behavior, source security and one-click boundaries.

## Exercises

1. On paper, define stable IDs for a workspace, project, revision, file, function and API route. Explain why
   changing a display name must not create a new evidence identity.
2. Write an independent TypeScript projection function over synthetic typed facts. Run it twice and assert
   identical node/edge sets, then remove one complete fact and assert a tombstone or deletion only after a
   complete snapshot.
3. Write an independent TypeScript authorization wrapper that rejects a traversal when workspace, project or
   revision differs, and caps depth at 2 and results at 50.
4. Practice Cypher on synthetic in-memory examples only: parameterize a route→function→model traversal,
   add a uniqueness constraint, and explain why renderer-supplied Cypher is prohibited. Do not install or
   connect to Neo4j for this exercise.

## Open-ended interview questions

1. Why should a graph projection be rebuildable rather than canonical, and how do you expose a failed
   projection without losing source evidence?
2. How would you distinguish an unresolved static call from an observed runtime edge in the UI and data
   contract?
3. What combination of identity, authorization and query limits prevents a cross-workspace graph leak while
   keeping Architecture Explorer useful?

## Active recall and revision

- Day 1: draw canonical SQLite/source facts → bounded projection → Explorer and mark every trust boundary.
- Day 3: explain observed, inferred, unresolved and runtime-observed labels from memory.
- Day 7: implement the synthetic idempotent projection exercise without consulting the answer.
- Day 14: review cancellation, revocation, stale revision and partial-coverage behavior.
- Day 30: revisit Neo4j resource/licensing assumptions and separate measured data from estimates before any
  service installation decision.

## Standalone tutor prompt

> Tutor me on the DevAtlas Phase 3 entry review using only these repository references:
> `services/core-engine/src/source-analysis.ts`, `services/core-engine/src/coverage.ts`,
> `services/core-engine/src/incremental-knowledge.ts`, `services/core-engine/src/dependency-analysis.ts`,
> `apps/desktop/src/main/workspace-ipc.ts`, `apps/desktop/src/renderer/App.vue`,
> `docs/DATA_ARCHITECTURE.md`, `docs/PROJECTION_CONSISTENCY_MODEL.md`, ADR-0045, ADR-0046 and ADR-0048.
> Teach property-graph identities, canonical versus derived data, transactional idempotent projection,
> provenance, bounded traversal and authorization. Ask me to design the supported synthetic
> route→function→model path, identify unknown/dynamic edges, and explain why no runtime edge may be claimed.
> Give me a TypeScript idempotency exercise and a parameterized Cypher exercise without installing Neo4j.
> Challenge any claim based only on counts. Finish with active recall on Days 1, 3, 7, 14 and 30. Do not
> implement Phase 3, use OrionAI code, or treat owner-reported GUI evidence as independently verified.

