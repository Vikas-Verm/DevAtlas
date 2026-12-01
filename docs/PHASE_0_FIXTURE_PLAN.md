# Phase 0 synthetic Express fixture plan

Status: specification only; implementation is intentionally deferred to the next approved increment. All data is synthetic.

The fixture is a small Express project with local Git history and existing tests. It contains `GET /health`, `PATCH /users/:id`, middleware, mounted route prefixes, predictable source and stack locations, one successful request and one intentionally failing audit lookup. It also includes an unsupported dynamic route pattern for parser coverage. No employer source, production database or proprietary record is used.

## S00–S07 acceptance plan

| Slice | Scope | Evidence |
|---|---|---|
| S00 | Inspect machine/repo, select compatible versions, create only approved skeleton | command log, ADR and no application claim |
| S01 | Author fixture, tests, local history and expected trace cases | fixture test output; success/failure line map |
| S02 | Scoped canonical folder selection and exclusions | traversal/symlink denial tests |
| S03 | Express route AST discovery | mounted prefix, multiple handlers and unsupported dynamic route cases |
| S04 | Bounded graph adapter | idempotent route nodes/edges; explicit service-unavailable state |
| S05 | Local Git snapshots | branch/diff evidence without checkout or network |
| S06 | Approved tracing loader | actual success/failure traces, correlation IDs, exception source line, no token persistence |
| S07 | Existing fixture tests and evidence report | actual pass/fail/blocked results, source citations and limitations |

Expected trace cases: `/health` succeeds with synthetic status data; `PATCH /users/:id` exercises middleware and service flow; an audit lookup intentionally throws a named synthetic exception at a stable source line. The report must distinguish observed runtime evidence from static route candidates and unavailable variables.

## Fixture safety

The fixture must be isolated, use no network dependency, contain no secrets and never be treated as a template for modifying a monitored production project. Tests must be deterministic and runnable without an LLM, paid key, Neo4j or Docker; service-backed variants may be added later as optional profiles.
