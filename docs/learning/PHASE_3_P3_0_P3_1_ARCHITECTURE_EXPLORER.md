# Engineering Academy — P3-0/P3-1 Architecture Explorer

## Core lesson

An architecture graph is a projection, not a second database of truth. The source-analysis contracts remain
canonical. A projection is rebuilt from one authorized snapshot and revision, receives deterministic scoped
identities, carries provenance on every visible fact, and is discarded when authorization or revision context
is no longer valid.

## Concepts to teach

- Observed static evidence is different from inferred structure, unresolved relationships and unknown coverage.
- A bounded in-memory adapter is useful for a first vertical slice because it makes limits, invalidation and
  failure behavior visible without committing the product to Neo4j resource requirements.
- Accessible tables are not a fallback afterthought: they provide the same selectable evidence as the visual
  graph and keep keyboard users inside the same Inspector contract.
- Exact handler matching is deliberately conservative. A dynamic call can be shown as unresolved, but it must
  not be promoted to a supported API relationship.

## Walkthrough exercise

Create a three-file fixture with one static route, one function and one dynamic call. Predict the nodes and
edges before clicking `View Architecture`. Then change the route handler name and explain why the API remains
visible while the `HANDLES` edge disappears. Finally, revoke the project and explain why a stale projection is
cleared rather than silently reused.

## Quiz

1. Why must a graph node retain snapshot and revision identity?
2. What is the safe UI meaning of an unresolved dynamic route?
3. Why is one-hop expansion capped in the first slice?
4. Which facts are still forbidden in this slice?

Expected answers: prevent cross-revision leakage; candidate evidence without an established target; bound
latency and memory on an 8 GB development machine; runtime behavior, raw source, secrets, arbitrary Cypher,
Neo4j persistence and unsupported model/event semantics.

Next learning step: compare this projection with the future Neo4j adapter contract, measuring memory and
transaction behavior before any installation or dependency decision.
