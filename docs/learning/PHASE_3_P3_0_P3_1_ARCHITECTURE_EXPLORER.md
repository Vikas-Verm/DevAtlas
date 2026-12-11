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

## R1 correction lab

Read `apps/desktop/src/renderer/App.vue` beside `architecture-graph.ts`. Trace one `CONTAINS` edge from
the projection to its SVG endpoints and then follow one `HANDLES` edge from API to function. Explain why
both the SVG and the accessible relationship table must use the same filtered node set. Change the pan
buttons to a bounded keyboard shortcut in a local experiment, then verify that reset restores the identity
transform and does not change the evidence set.

Interview prompt: how would you prevent a delayed analysis result from publishing into the dedicated mode
after a project switch or revocation? Include workspace, project, snapshot and source-revision checks in
your answer; the renderer may display a projection but is never the authorization authority.

Recall schedule: Day 1 explain coordinate transforms and edge direction; Day 3 reproduce Graph/Table parity;
Day 7 explain bounded layout and one-hop expansion; Day 14 compare the in-memory adapter with the approved
future Neo4j adapter; Day 30 review which claims remain static evidence rather than runtime behavior.

Tutor prompt: “Ask me to defend one visible Architecture Explorer relationship using only its typed source
fact, provenance, revision identity and evidence state. Reject any answer that invents a call chain or
runtime claim.”

## Product reset lab — logical modules and directed dependencies

Read `architecture-graph.ts` first: it keeps canonical Project/File/Function/API identities and typed
relationships. Then read `architecture-modules.ts`: each relative file is placed into a presentation
domain/layer group, and only actual cross-group dependencies are aggregated. Finally read the dedicated
mode in `App.vue`; its SVG and Inspector read that same derived projection. This separation lets a future
Neo4j adapter replace storage without changing what a static fact means.

A dependency `A → B` says A imports B. It does not say A calls every function in B. A breadth-first
traversal uses a visited set so a cycle terminates; the selected module's upstream and downstream sets
are distinct. The trace can fade unrelated modules while retaining the full canonical facts.

Independent exercise: in TypeScript, group three synthetic file paths by domain and layer, then aggregate
two imports from one group into another with both relative source locations. Add a cycle and implement a
bounded queue traversal. Assert that a disconnected group stays out of the trace. Do not read or run any
real monitored project.

Interview questions: What makes a grouping inferred rather than an observed service? Why is `CONTAINS`
excluded from dependency arrows? How can two independently authorized analyses have different snapshot
IDs yet compatible source facts? What additional check is needed if a file changes between analyses?
Which UI claims must remain partial when only 12 of 45 eligible files were parsed?

Active recall: Day 1 sketch canonical facts versus module projection; Day 3 explain source provenance on
an aggregate arrow; Day 7 implement cycle-safe traversal from memory; Day 14 audit cache invalidation
after a source change or revoked grant; Day 30 defend which Module 04 and 40 requirements remain planned.

Tutor prompt: “Give me a synthetic route/controller/service import graph. Ask me to classify each node
and edge as observed, inferred grouping, or unknown; then challenge any unsupported call or runtime claim.”
