# P3-0 + P3-1 completion report — One-click Architecture Explorer

Date: 2026-12-08
Branch: `feature/DEVATLAS-phase3-architecture-explorer`
Baseline: `origin/dev` `c26e7907f9b59a2ef37233b123718d4fec853cc0`

## Outcome

Implemented the smallest secure end-to-end Architecture Explorer over existing Phase 2 static evidence.
The implementation uses a deterministic in-memory projection in `apps/desktop/src/renderer/architecture-graph.ts`;
it does not install Neo4j, add dependencies, execute project code, access raw source in the renderer, or
integrate OrionAI. Neo4j remains a later approved adapter.

The owner-approved gate amendment is recorded in the Phase 2 and Phase 3 entry documents: restricted local
macOS development is CONDITIONALLY READY; production and cross-platform distribution are NOT READY. Electron
viewport, Linux native-helper, exact CI and packaged-helper evidence remain NOT VERIFIED and mandatory for
the relevant release.

## Implemented scope

- One-click `View Architecture` on a connected project.
- Explicitly authorized Symbols, Dependencies and Application acquisition, followed by atomic renderer-side
  projection publication scoped to workspace, project, snapshot and source revision.
- Deterministic Project, File, Function and supported API nodes with relative source line provenance.
- `CONTAINS`, `IMPORTS` and exact static-handler `HANDLES` relationships; unresolved routes remain labeled
  `UNRESOLVED` and do not receive fabricated handler edges.
- Interactive node selection, existing Inspector integration, search/type filtering, zoom controls, reset,
  bounded one-hop expansion, and keyboard/table parity.
- Finite caps of 200 nodes and 400 edges with an honest limit diagnostic.
- Unavailable/partial status handling and stale project clearing on workspace revocation or navigation.

## Verification evidence

Automated checks run on the implementation branch:

- `pnpm --filter @devatlas/desktop test -- architecture-graph.test.ts`: 6 files, 25 tests passed (the
  workspace package command runs the complete desktop test set, including 3 new adapter tests).
- `pnpm --filter @devatlas/desktop typecheck`: passed.
- `pnpm --filter @devatlas/desktop build`: passed.
- Final `pnpm check`: passed. It ran the blueprint/spec validators, 27 Python tests, 125 Vitest tests
  (11 fixture, 2 configuration, 3 contracts, 3 design-token, 3 module-registry, 81 core-engine and 25
  desktop), lint, typecheck and all workspace builds.
- Blueprint validator preserves 45 modules, 1,026 entries, 994 original + 32 Jira entries and phases 0–17.

Synthetic fixture created without overwriting prior fixtures:
`$HOME/DevAtlas-Test/phase3/Architecture-Demo-20261208` with `src/routes.ts`, `src/users.service.ts`,
`src/dynamic.ts` and a benign `package.json`. No fixture scripts were executed.

Actual Electron verification on the local macOS host:

1. Connected the fresh fixture through the native folder picker with a read-only session.
2. Structure discovery reported 4 files, 1 directory and 5 entries, COMPLETED.
3. Clicked `View Architecture`; after explicit analysis completed, the UI reported `COMPLETED · 8 nodes ·
   8 relationships` and displayed the accessible evidence table with `GET /users`.
4. Selected the API row; the existing Inspector showed API Route, `GET`, `/users`, handler `listUsers`,
   `src/routes.ts`, location `4:1`, revision identity and the static/runtime limitation.
5. Exercised Zoom in and Expand one hop; the controls remained visible and the selected API stayed scoped.
6. Captured a rendered Electron screenshot showing the Explorer, graph cards, table and Inspector. The full
   1280×800 / 1440×900 matrix, Linux helper, packaged helper and exact remote CI remain NOT VERIFIED.

## Security and limitations

Canonical Phase 2 facts remain the source of truth; the graph is a rebuildable derived projection. IDs and
edges include workspace/project/snapshot scope. Only existing typed, explicit analysis authorizations are
used. No absolute path, raw source, secret, arbitrary Cypher, runtime observation or semantic claim is exposed.
Partial, blocked or failed analysis never becomes a fabricated complete graph. Full revision comparison,
durable graph persistence, Neo4j, multi-hop traversal, export, data/model/event graph breadth and advanced
architecture views remain later slices.

## Owner retest instructions

On macOS, use a fresh uniquely named child under `$HOME/DevAtlas-Test/phase3` containing the fixture shape
documented in the Phase 3 entry review. Connect it, click Structure, then click `View Architecture` once.
Confirm `GET /users`, `listUsers`, their relative file/line provenance, Inspector selection, search/type
filtering, Zoom in/out/reset, one-hop expansion and table keyboard activation. Repeat after a second analysis;
switch projects and revoke the grant to verify stale graph clearing. Exercise all six existing tabs and both
1280×800 and 1440×900 viewports, recording screenshots and rectangles. Do not expect runtime endpoint
execution, model/database edges, Neo4j or export in P3-1.

Do not merge this branch into `dev` and do not start P3-2 without approval.
