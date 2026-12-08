# Proposed first Phase 3 implementation prompt

Owner approval required before execution. This prompt is planning output only; it does not authorize Neo4j
installation, graph implementation or new dependencies.

## Branch and scope

Create `feature/DEVATLAS-phase3-architecture-explorer` from the verified merged `origin/dev`. There is no
canonical Task #024. Implement only the smallest secure end-to-end Architecture Explorer slice after its
typed evidence/projection prerequisite:

- P3-0: existing IDs `3.13`, `3.14`, `3.19`, `3.20`.
- P3-1: existing IDs `3.01–3.05`, `3.18`, `4.01`, `4.03`, `4.07–4.09`, `4.18–4.19`; `3.01` is graph-adapter groundwork only, actual Neo4j integration remains pending separate authorization; `4.20` is limited to basic search/type filtering and one bounded expansion, with the full requirement deferred to P3-2.
- Reuse Phase 2 evidence IDs `2.01–2.04`, `2.06–2.14`, `2.24–2.28` without widening source access.

Do not implement `3.06–3.12`, `3.15–3.17`, `4.02`, `4.04–4.06`, `4.10–4.17`, `4.20–4.24` beyond the explicitly permitted `4.20` subset, Git operations,
HTTP execution, runtime instrumentation, vectors, RAG, AI/MCP, or OrionAI integration in this slice.

## Visible target

From a connected authorized project, one explicit View Architecture action opens a compact Obsidian Amber
Architecture Explorer. It displays a bounded File→Function→supported API projection and accessible table
alternative. Clicking a node opens the existing Inspector with the correct project, revision, relative file
and line/column provenance. Basic zoom/pan, node selection, search/filter and one level of progressive
expansion work without losing the active selection. Partial, stale, revoked and unavailable states are visible and never become fabricated
empty or complete graphs.

The first fixture demonstrates only supported file/function/API relationships: `GET /users → listUsers`,
with an optional supported import and a separate dynamic-call file for unresolved/unknown handling. Do not
add model, database, event or cross-project acceptance to this slice; those belong to P3-3. Use a new child
under `$HOME/DevAtlas-Test/phase3` and never overwrite existing fixtures.

## Security and contracts

- Keep canonical Phase 2 facts separate from a rebuildable derived projection.
- Scope every projection and query by workspace, project, authorized revision/snapshot and coverage.
- Use deterministic node/edge identities, uniqueness constraints in the future adapter, parameterized bounded
  traversal and an explicit result cap. No arbitrary Cypher from renderer IPC.
- Preserve observed-static, inferred-static, unresolved/unknown and runtime-observed distinctions. No runtime
  edges or dynamic-call resolution without evidence.
- Preserve descriptor-relative acquisition, explicit `READ_SOURCE`, 32-file/128 KiB/512 KiB budgets, worker
  cancellation, revocation, stale-result suppression and raw-source/secret/absolute-path redaction.
- Neo4j remains the approved derived-graph architecture, but this implementation must use an adapter boundary
  and a typed unavailable state. Do not install or benchmark Neo4j without a separate owner approval.

## Files and contracts

Inspect and extend only the existing contracts/core/desktop boundaries needed for this slice, likely:

- `services/core-engine/src/source-analysis.ts`, `coverage.ts`, `dependency-analysis.ts`,
  `application-analysis.ts` and existing evidence types;
- a new bounded projection contract beside existing core services, with unit tests for identity, provenance,
  redaction, authorization, stale revision and idempotency;
- `apps/desktop/src/main/workspace-ipc.ts`, preload allowlist and `apps/desktop/src/renderer/App.vue` using
  the existing shared workspace layout and Inspector lifecycle;
- `services/core-engine/tests/`, `apps/desktop/tests/` and a new synthetic fixture under
  `$HOME/DevAtlas-Test/phase3/<new-child>` created without overwriting existing fixtures.

Do not add a package or service dependency in this slice. If a required contract cannot be implemented safely
with current boundaries, stop and report the blocker rather than using pathname reads or an unbounded graph API.

## Tests and owner acceptance

Automated tests must prove:

1. stable workspace/project/revision-scoped IDs;
2. idempotent repeated projection with no duplicate nodes/edges;
3. supported `GET /users → listUsers` provenance and unknown dynamic edge;
4. complete deletion versus partial unknown semantics;
5. cancellation, revocation, stale revision and project-isolation suppression;
6. bounded depth/result caps and rejection of arbitrary query input;
7. redaction of raw source, secrets and absolute paths;
8. typed unavailable projection state and retry path;
9. renderer node selection/Inspector identity, basic zoom/pan, search/filter, one-hop expansion and accessible table parity.

Run, record actual versions and do not claim unavailable checks:

```text
pnpm install --frozen-lockfile
pnpm check
pnpm --filter @devatlas/core-engine test
pnpm --filter @devatlas/desktop test
```

Owner must perform actual Electron tests at 1280×800 and 1440×900 using the phase3 fixture: connect,
authorize, View Architecture, select route/function/file nodes, search/filter, expand, switch project, revoke,
refresh, repeat indexing, exercise partial/unavailable states, inspect Coverage and Inspector, and compare the
accessible table. Capture screenshots, rectangles, commit SHA and fixture path. No GUI PASS may be
claimed from tests alone.

## Stop boundary

Do not merge into `dev`, start another task, install Neo4j, execute project code, make HTTP/database calls,
perform Git mutation, add runtime instrumentation, or integrate OrionAI. Request separate approval if the
first visible slice cannot be completed without any of those capabilities.

