# Phase 2.019 — Application discovery

## Concepts

Express application discovery recognizes syntax such as `express()`, `express.Router()`, literal
route registrations and `use` calls. A route has a method and declared path; a composed path is
reported only when a single static router mount is evidenced. Middleware records registration order
and scope without claiming that it executes or enforces authentication. Controller and service
labels are conservative name-based heuristics, while TSX component evidence requires JSX syntax in
an uppercase function or class.

The implementation is split between `applicationEvidenceFor` in
`services/core-engine/src/parser-adapters.ts` and the bounded aggregation in
`services/core-engine/src/application-analysis.ts`. The service reuses trusted source acquisition
and parser-worker limits, preserving project scope, source revision, relative location, detection
reason and limitations. `apps/desktop/src/renderer/terminology.ts` keeps explanations local and
deterministic.

## Static evidence versus runtime behavior

Static syntax can show that `app.get('/health', handler)` is declared. It cannot prove that the
server starts, that a request reaches the handler, or that middleware is effective. Dynamic route
paths, computed methods and ambiguous mounts stay unresolved or are omitted rather than guessed.

## Exercise

Create a disposable Express fixture with two routers mounted at different prefixes and one dynamic
route path. Predict which declared paths and composed paths DevAtlas can show, then explain why the
dynamic route is not counted as a verified endpoint.

## Interview questions

1. Why is a route registration count different from a unique method/path endpoint count?
2. What evidence is needed before a middleware registration can be described as effective security?
3. How should a static analyzer represent an ambiguous router mount without inventing a path?

## References

- `services/core-engine/src/parser-adapters.ts`
- `services/core-engine/src/application-analysis.ts`
- `apps/desktop/src/main/workspace-ipc.ts`
- `apps/desktop/src/renderer/App.vue`
- `apps/desktop/src/renderer/terminology.ts`
- `services/core-engine/tests/application-analysis.test.ts`

## Evidence presentation exercise

The parser contract calls the category field `evidenceKind`; the renderer may choose a human-readable
`kind` label, but must retain the original category for filtering and diagnostics. Build a projection
that maps every contract kind, then test an unknown kind as `Unknown evidence kind (...)` rather than
allowing an empty cell.
