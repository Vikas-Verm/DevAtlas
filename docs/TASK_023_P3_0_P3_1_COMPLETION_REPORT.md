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

## R1 correction — 2026-12-09

Owner acceptance failed at Test 1 because the first renderer presented nodes as cards, drew placeholder
lines unrelated to endpoints, and embedded the Explorer above every analysis tab. The shared grid then
displaced Discovery depth and clipped tab-local panels. The correction keeps the existing typed projection
and security boundary, but makes the Explorer an exclusive workspace mode.

Changed implementation: `apps/desktop/src/renderer/App.vue` now renders a native SVG graph with deterministic
node coordinates shared by directional `CONTAINS`, `IMPORTS` and `HANDLES` edges, arrowheads and visible
relationship labels. Node and relationship provenance remain relative and selectable. Graph and Table are
mutually exclusive views of the same filtered evidence. Pan has an accessible keyboard/button equivalent;
zoom, fit/reset, search, type filtering and bounded one-hop expansion remain available. Back to analysis
restores the prior tab without putting graph content into any of the six analysis tabs.

The normal shared header uses a fixed grid action group with title ellipsis, and the dedicated workspace
owns its scroll region. This removes the card-grid overlay, tab clipping and Discovery-depth displacement
shown in the owner screenshots. No dependencies, IPC capabilities, Neo4j integration, fixture mutation or
project-specific CSS was added.

Focused verification: desktop tests passed (6 files, 25 tests); `pnpm check` passed including blueprint
validation (45 modules, 1,026 entries, phases 0–17), 27 Python tests, 125 Vitest tests, lint, typecheck
and workspace builds. The supplied owner screenshots are the before evidence. Post-correction Electron
verification on macOS showed Architecture-Demo `COMPLETED · 8/8 nodes · 8/8 relationships`, including
the visible `GET /users → listUsers` `HANDLES` edge; Graph/Table parity; and Back to analysis restoring
the Application tab without the Explorer. Partial-Demo showed `PARTIAL · 25/25 nodes · 24/24 relationships`
and its underlying Application coverage showed `12/40` source files. Supported-Demo was not present in the
current persisted registry after restart, so its fresh R1 run is NOT VERIFIED; the prior compatible owner
evidence remains 3 nodes/2 relationships. Exact 1280×800/1440×900 rectangles, Linux helper, packaged
helper and release CI evidence remain NOT VERIFIED as previously documented.

R1 owner retest order: Supported-Demo, Architecture-Demo and Partial-Demo; click `View Architecture`,
confirm the graph is a dedicated mode with visible endpoints, arrowheads, relationship labels and source
provenance; select a node and relationship, switch Graph/Table, use search/filter, zoom, pan, fit/reset and
one-hop expansion; return to each of the six tabs and confirm the graph is absent and Structure controls
are intact. Repeat with Inspector open/collapsed at both required viewport sizes. Do not merge this branch
or start P3-2 without approval.

## Product reset, Release 1 candidate — 2026-12-09

The owner's 11:10–11:19 screenshots show the old embedded file-card implementation. The R1 correction
commit `f60065dd5951d9b12d7592698b9acffbd346a1e6` was authored at 12:04 IST, after those screenshots.
The screenshots therefore cannot verify that correction; the old experience was present at capture time.
The current `pnpm dev:desktop` Electron renderer at `127.0.0.1:5174` was visually inspected and did show
the exclusive workspace mode. A packaged build/version check is still NOT VERIFIED.

The revised renderer groups authorized source files by relative domain and supported static role. The
canonical Project/File/Function/API projection is retained separately. The default canvas now draws
modules in ordered layers and only aggregates supported cross-module IMPORTS/HANDLES, with each edge
retaining contributing fact locations. File containment never becomes a dependency edge. Connected nodes
are keyboard-selectable, and graph/table modes use the same projection. Module selection traces bounded,
cycle-safe upstream and downstream dependencies; unrelated nodes fade. The Inspector shows grouped relative
files, grouping rationale, incoming and outgoing relationships; selecting an edge shows contributing
source locations. Each analysis authorization has its own structure observation ID, so equality of those
IDs is not a valid revision test. The renderer checks each fact against its own authorized snapshot and
compares overlapping per-file hashes across analysis results before publishing a projection. Full atomic
cross-adapter content identity for files without facts remains a limitation; explicit refresh is required
when external source changes are suspected.

Actual Electron inspection used fresh read-only synthetic fixtures at
`$HOME/DevAtlas-Test/phase3/product-reset-bd2576d6`:

- `backend`: 9 eligible TypeScript files plus a benign manifest; Orders and Billing route/controller/service
  files use explicit relative imports. Observed 8 logical groups, 9 unique analyzed files, 5 supported
  cross-module IMPORTS. Orders route selection exposed its source file and downstream dependency path.
  The unrelated/dynamic files were grouped as Other, with no invented edge.
- `frontend`: 4 TS/TSX files plus manifest; Orders page imports a component, which imports an API client.
  Observed 4 groups, 4 analyzed files and 2 supported IMPORTS. Billing page remained unrelated. This is
  a supported TSX subset; Vue SFC source parsing is not claimed.
- `large`: 45 TypeScript files. Observed `PARTIAL`, 12/45 eligible source files parsed under the existing
  bounded analysis deadline, one grouped Services node and zero supported edges. The UI explicitly said
  unseen relationships remain unknown. This is not a complete 45-file architecture claim.

The actual Electron screenshots were inspected in this work session and rendered in the conversation.
Exact 1280×800 and 1440×900 renderer rectangle captures are NOT VERIFIED; no local after-image artifact
is claimed here. The original owner screenshots are the before evidence.

Automated verification: `pnpm check` passed after the module projection and focused tests were added:
blueprint 45 modules/1,026 entries/18 phases; 27 Python tests; 130 Vitest tests (11 fixture, 2 config,
3 contracts, 3 design tokens, 3 registry, 81 core, 27 desktop); lint, typecheck and builds. Focused
`architecture-modules.test.ts` verifies deterministic grouping, provenance aggregation, no self/false
edges and transitive trace exclusion. The suite first passed under the host's default Node 20.19.0.
The required Node 24.15.0 `pnpm check` initially hit a sandbox `listen EPERM 127.0.0.1` in the
existing synthetic Express test. The identical command then passed outside the sandbox, including
all 130 Vitest tests and the desktop build. `pnpm install --frozen-lockfile --offline` on Node
24.15.0/pnpm 11.25.0 reported `Already up to date` and exited 0.

Remaining Release 1 limitations: static import edges do not prove function calls or runtime behavior;
Mongoose model recognition is a naming/file-role subset, not database lineage; Vue SFC parsing is not
supported by current bounded adapters; automatic filesystem monitoring, durable graph persistence,
Neo4j, runtime traces, export and later Release 2/3 interactions are deferred. Packaged-helper,
cross-platform and exact CI evidence remain NOT VERIFIED for distribution. Owner acceptance is pending.
The analysis action has a cancel control that invalidates late renderer results and stops scheduling
later adapters. The current in-flight adapter read still completes under its existing bounded deadline;
cancel behavior was not independently exercised in Electron. Exact viewport captures and an independently
saved after-image artifact remain open acceptance evidence despite the live screenshots shown in this chat.

Owner visual acceptance: run `pnpm dev:desktop` with Node 24.15.0/pnpm 11.25.0, connect `backend` using
the native folder picker, open Structure, then `View Architecture` and `Analyze architecture`. Expect
Orders and Billing layered groups with five import arrows, 8 groups/9 analyzed files, unrelated Other,
and no file-card grid. Select Orders Routes: its downstream path highlights and Inspector names
`src/orders/routes.ts`; select an arrow to see source location. Use Back to analysis, then repeat on
`frontend` (4 groups/2 edges) and `large` (`PARTIAL`, never 45/45). Exercise Graph/Table, keyboard
selection, search/filter, zoom/pan/reset, one-hop expansion, project switch and revocation. Inspect all
six ordinary analysis tabs for absence of architecture content. Record exact viewport screenshots at
1280×800 and 1440×900 with Inspector open/collapsed before owner acceptance.
