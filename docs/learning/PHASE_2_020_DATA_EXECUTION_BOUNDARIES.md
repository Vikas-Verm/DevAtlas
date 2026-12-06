# Phase 2.020 — Data and execution boundaries

Task #020 applies static, bounded evidence to data access and execution boundaries. The parser emits
facts only when a supported library or syntax context is present; the service preserves project,
snapshot, revision, relative source and source-span provenance.

## Concepts

- A schema describes a data shape; a model binds code to that shape. Neither proves a live database.
- Authentication identifies a caller; authorization evaluates what that caller may do. Static
  registrations are candidates, not verified security controls.
- Jobs, timers, async functions and events are execution-boundary evidence. They do not prove order,
  completion or parallelism.
- External integrations are bounded library/call candidates. DevAtlas never connects to a service,
  exposes credentials or returns request bodies.
- Evidence identity is the stable source path, span, kind and index—not a display name alone.
- Pagination operates on the loaded evidence set. It is not a claim that the whole repository was
  analyzed.

## Implementation references

`services/core-engine/src/parser-adapters.ts` contains `BoundarySyntaxEvidence` and the deterministic
boundary recognizer. `services/core-engine/src/data-boundaries.ts` authorizes through the existing
source-analysis service and builds bounded, sorted evidence. The renderer Data & Boundaries tab is
in `apps/desktop/src/renderer/App.vue`; trusted calls are allowlisted in `workspace-ipc.ts` and
`preload.cts`.

## Exercise

Create a disposable TypeScript fixture with a Mongoose schema/model, one read, one update, a timer,
an event listener and an axios import. Predict the evidence kinds and limitations before running the
core-engine test. Then add an unrelated `cache.find()` call and confirm it is not treated as a model
operation.

## Interview questions

1. Why is a Mongoose model declaration evidence of code structure but not proof of a database relationship?
2. How should a static analyzer distinguish authentication registration from effective authentication?
3. Why must pagination and evidence identity be independent of display names and filtered counts?

## R1 correction lessons

Evidence categories must be separated at the parser boundary before they reach aggregate counts.
An imported database library is not a model, an async function is not a background job, and an
await expression is not proof of scheduling. Direct application routes also have a different
resolution rule from router routes: a recognized application container can establish the declared
path without router-prefix composition. The renderer should consume these typed distinctions and
keep filtering, sorting and pagination as projections over the full loaded evidence set.

Exercise: extend the synthetic fixture with two schemas, two models, one `ref`, one direct
`app.get('/health')`, one router mount and an unrelated `cache.find()`. Predict the exact evidence
kinds, then verify the model-operation and route-resolution assertions without exposing source
contents.

R2 exercise: add `orderSchema.userId` with `ref: 'User'`, then declare `Order` from that schema.
Trace the schema name, field path, target and resolution status through the parser, service and
Inspector. Separately add `jwt.verify()` and `cache.verify()` and explain why only the supported
binding is classified.
