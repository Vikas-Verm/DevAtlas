# DevAtlas Phase 3 entry review

Date: 2026-12-08
Review branch: `feature/DEVATLAS-phase3-architecture-explorer`
Baseline: `origin/dev` at `c26e7907f9b59a2ef37233b123718d4fec853cc0`

## Decision

**Phase 3 restricted local macOS development: CONDITIONALLY READY. Production and cross-platform distribution remain NOT READY.** The refreshed `origin/dev` contains the Phase 2 R1
implementation (`99b21a15fe2fce682eeb2335d2f78a69f95fae25`) through merge `dcb83d3`, and the local
automated baseline is 152 tests. The owner-approved amendment permits this restricted local macOS slice while
preserving the outstanding Electron viewport, Linux native-helper, exact CI and packaged-helper evidence as
NOT VERIFIED. Those release gates remain mandatory before production or cross-platform distribution; the
remaining Electron acceptance tests move into the P3-0/P3-1 owner acceptance cycle. No filesystem,
authorization, isolation, revision, cancellation, redaction or fail-closed security protection is weakened.

Minimal closure actions:

1. Run the owner’s clean-clone `pnpm install --frozen-lockfile && pnpm check` with Node 24.15.0/pnpm
   11.25.0 where available and attach the output to the Phase 2 report.
2. Record exact CI status for `dcb83d3` and Linux native-helper/package evidence, including failures and
   OS-isolation limitations.
3. Execute the owner Electron matrix at 1280×800 and 1440×900: all six tabs, Coverage disclosure,
   Inspector, project switching, refresh/reanalysis, cross-project ambiguity/revocation, Empty/Partial and
   large fixtures. Attach screenshots and measured rectangles; owner reports must identify the fixture and
   commit used.

The owner has explicitly authorized P3-0/P3-1 implementation on this branch. Neo4j installation, dependency
addition, OrionAI integration and merge into `dev` remain unauthorized.

## Phase 2 exit verification

| Gate | Actual evidence | Status |
|---|---|---|
| Merged baseline | `origin/dev=dcb83d3`; `99b21a1` is an ancestor; merge `dcb83d3` is present locally | PASS |
| Catalogue preservation | Blueprint validator: 45 modules, 1,026 entries (`994 + 32 Jira`), phases `0..17`; 25 specialized-agent requirements preserved | PASS |
| Automated repository gate | Merged R1 baseline reports 27 Python + 125 Vitest = 152 tests; current documentation-branch rerun reached the fixture suite but was blocked by sandbox loopback permissions | PASS for prior baseline; current full rerun BLOCKED |
| Phase 2 incremental evidence | R1 added deterministic five-view equivalence, add/edit/delete/rename, cache bounds/LRU, coalescing, bounded scheduling and cancellation tests | PASS for automated evidence; renderer acceptance NOT VERIFIED |
| Security boundaries | ADR-0045, source budgets, native helper, worker cancellation, auth/revision/stale suppression remain intact | PASS for repository tests; Linux/packaged-helper evidence NOT VERIFIED |
| Fresh committed checkout | Clone reached `99b21a1`; frozen install failed with repeated registry `ENOTFOUND` in this environment | NOT VERIFIED |
| Electron and viewport matrix | Launcher retry failed: `Error: No available loopback port in 5173-5192`; no independent 1280×800 or 1440×900 measurements | NOT VERIFIED |
| CI/Linux | Remote CI was not accessible; Linux native-helper execution and packaged-helper evidence were not observed | NOT VERIFIED |

Feature-register rows 2.24–2.28 remain `IMPLEMENTED_UNVERIFIED`. Rows 2.04–2.20 remain `PLANNED`; 2.05
semantic analysis, automatic filesystem monitoring and durable indexing remain explicit documented deferrals.
The owner’s completion statement does not replace missing repository evidence.

## Scope and architecture invariants

The Phase 3 plan preserves all 45 modules, 1,026 catalogue entries, 25 specialized agents and 18 phases.
Module 03 (`3.01–3.20`) and Module 04 (`4.01–4.24`) remain planned. Module 40 Neo4j and GraphRAG
(`40.01–40.24`) remains a dependency map, not authorization to install Neo4j or add GraphRAG libraries.
Module 15 Intelligent API Workbench (`15.01–15.26`), branch-aware workspace requirements
(`13.01–13.35` and `14.01–14.16`) and Engineering Academy methodology remain intact.

Canonical source facts remain owned by the existing evidence/source-analysis contracts. A graph is a
rebuildable, revision- and authorization-scoped derived projection. It must never become a second source of
truth. Every node and edge carries workspace/project/revision identity, provenance, coverage and an evidence
state:

- `OBSERVED_STATIC`: directly supported by an authorized Phase 2 fact.
- `INFERRED_STATIC`: a bounded deterministic relationship derived from supported facts, with its derivation
  recorded.
- `UNRESOLVED` or `UNKNOWN`: a relationship candidate was not established, or coverage was partial. It is
  not absence.
- `RUNTIME_OBSERVED`: reserved for a later authorized runtime-instrumentation phase; never created by this
  slice.

Dynamic calls, runtime edges, business meaning and deployment state are never fabricated. Branch identity is
not a working-tree revision; Git mutation and remote-ref operations remain later Module 13/14 scope.

## Historical S04 reconciliation

Historical S04 in `docs/ROADMAP.md` describes “local Neo4j adapter/bounded query, then UI graph” for
`3.01–3.05` and `4.18–4.19`. The current authoritative Phase 3 plan adds the required authorization,
provenance, coverage, accessible-table, stale/unavailable and redacted-export gates from ADR-0048 and the
updated owner direction. S04 is therefore a historical sequencing hint, not permission to install Neo4j or
skip the Phase 2 evidence gate. The first implementation slice below keeps S04’s visible UI goal while
placing only the minimum typed projection contracts before it.

## Dependency-ordered slice matrix

The matrix maps every Phase 3 ID exactly once. “Visible outcome” is intentionally separate from prerequisites;
an infrastructure prerequisite must name the first developer-facing result it unlocks.

| Slice | Existing IDs | Dependencies | Scope and acceptance | Visible developer outcome |
|---|---|---|---|---|
| P3-0 Evidence/identity contract | `3.13`, `3.14`, `3.19`, `3.20` | Modules 01–03; Phase 2 evidence/coverage/revision contracts; ADR-0045/0048 | Typed project/repository/snapshot/file/symbol identity, provenance, coverage and observed/inferred/unresolved/unknown labels; no runtime facts; contract and redaction tests | Enables every later graph item to explain what is known, from which revision, and what remains unknown |
| P3-1 Thin Architecture Explorer vertical slice | `3.01–3.05`, `3.18`, `4.01`, `4.03`, `4.07–4.09`, `4.18–4.19` | P3-0; Phase 2 `2.01–2.04`, `2.06–2.14`, `2.24–2.28`; explicit `READ_SOURCE` authorization | One-click from a connected project; `3.01` adapter-contract groundwork only, with actual Neo4j integration pending separate authorization; bounded File→Function→supported API projection; idempotent rebuild; clickable nodes; relative file/line provenance; project/revision isolation; accessible graph/table parity; basic zoom/pan, node selection, search/type filter and one bounded expansion as a partial `4.20` prerequisite; stale/unavailable/partial states; no arbitrary Cypher or export from renderer | A developer clicks View Architecture and sees a useful connected file/function/API map, selects a node, and opens the correct relative source provenance in Inspector |
| P3-2 Progressive exploration | `4.02`, `4.04`, `4.20` | P3-1; supported frontend/module evidence; bounded query contract | Frontend/backend/microservice labels only when supported; full search/filter/group expansion; progressive drill-down; bounded depth/result caps; keyboard/table parity | A developer can narrow a large architecture view without losing the active node or evidence state |
| P3-3 Data and event projections | `3.06`, `3.11`, `4.05–4.06`, `4.14`, `4.17` | P3-0/P3-1; Phase 2 `2.15–2.20`, `2.24`; cross-project authorization | Database/model/event/lineage edges only where static evidence supports them; ambiguous cross-project edges suppressed; unknown and partial coverage visible | A developer can follow a supported API-to-model/data or event lineage path and see exactly where evidence stops |
| P3-4 Revision and drift | `3.15–3.16`, `4.21–4.22` | P3-0/P3-1; Phase 2 `2.25–2.26`; later Git revision observation from Modules 13/14 | Before/after graph projections keyed to compatible revisions; deletion/invalidation; atomic stale suppression; missing edge is not deletion unless complete evidence confirms it | A developer can compare two authorized analysis revisions and see added/removed/changed architecture evidence without false deployment claims |
| P3-5 Selected export | `4.24` | P3-2/P3-3/P3-4; redaction and coverage contracts | Export only selected filtered view; preserve revision, provenance, coverage, unknown labels and redaction; export parity with accessible table | A developer can share a bounded architecture report without leaking raw source, secrets, absolute paths or unauthorized projects |
| P3-6 Deferred graph breadth | `3.07–3.10`, `3.12`, `3.17` | Feature graph, test/commit/requirement integrations, runtime instrumentation, change-impact and later Git/API phases | Preserve IDs and contracts; do not implement until dependencies are separately authorized and evidence exists | Later slices can explain features, tests, commits, runtime observations and impact without pretending Phase 3 static evidence proves them |
| P3-7 Deferred architecture views | `4.10–4.13`, `4.15–4.16`, `4.23` | Business process, auth/permission, request sequence, n8n, infrastructure and Feature DNA sources; Modules 09–11/15 and later integrations | Preserve requirements; implement only with supported evidence and separate authorization. `4.11` request sequences require runtime/API evidence, not static guesses | Later, developers can inspect richer flows while each view remains honest about its source and verification state |

The matrix deliberately does not claim that all 44 IDs can be completed in one increment. Each Phase 3 ID
appears exactly once; `4.14` appears only in P3-3, and `4.24` appears only in P3-5. P3-0 is a
necessary prerequisite, but P3-1 is the first slice with visible product value and must follow immediately;
an infrastructure-only Neo4j sequence is not an acceptable Phase 3 outcome.

## Module 40 reconciliation — Neo4j and GraphRAG

Module 40 has 24 existing requirements. The table preserves every canonical title and distinguishes the
P3-0/P3-1 in-memory foundation from later Neo4j operations and GraphRAG dependencies. No Module 40 item is
promoted to completed by this planning correction.

| ID | Canonical title | Phase 3 relationship and boundary |
|---|---|---|
| `40.01` | Graph fundamentals | P3-0/P3-1 typed projection concepts only; no Neo4j implementation |
| `40.02` | Property model | P3-0 identity, provenance, revision, coverage and evidence properties |
| `40.03` | Cypher | Later optional Neo4j adapter; no Cypher crosses renderer IPC |
| `40.04` | Nodes/edges | P3-1 in-memory File/Function/supported API nodes and evidenced edges |
| `40.05` | Constraints | P3-0/P3-1 deterministic collision and scope validation; database constraints later with Neo4j |
| `40.06` | Indexes | P3-1 bounded in-memory lookup indexes only; Neo4j indexes require later measured integration |
| `40.07` | Transactions | P3-1 atomic in-memory publication; Neo4j transaction semantics later |
| `40.08` | Traversal | P3-1 typed, finite-cap one-hop operation; general Neo4j traversal later |
| `40.09` | Multi-hop | Later bounded graph/Neo4j slice; not a P3-1 acceptance claim |
| `40.10` | Shortest path | Later graph query capability; not required for the first Explorer slice |
| `40.11` | Cycle detection | P3-1 bounded cycle-limit validation only; full graph algorithm later |
| `40.12` | Impact analysis | Later P3-6/Change Impact and GraphRAG dependency; excluded from P3-1 |
| `40.13` | Architecture discovery | P3-1 visible Architecture Explorer outcome over supported static facts |
| `40.14` | Test selection | Later test/requirement evidence integration; excluded from P3-1 |
| `40.15` | Knowledge retrieval | Later GraphRAG retrieval dependency; no retrieval service in P3-1 |
| `40.16` | Vector/graph hybrid | Later Module 39 vector and GraphRAG integration; no vectors in P3-1 |
| `40.17` | Incremental updates | Later graph projection update slice, reusing Phase 2 incremental facts but not claiming graph persistence |
| `40.18` | Versioning | P3-0 revision-scoped identity and P3-4 comparison; no branch/revision conflation |
| `40.19` | Temporal modeling | Later revision/temporal graph work with Modules 13/14; not P3-1 |
| `40.20` | Query optimization | P3-1 finite in-memory caps only; Neo4j/resource benchmarking later |
| `40.21` | GraphRAG | Later Module 39/AI retrieval phases; explicitly outside P3-0/P3-1 |
| `40.22` | Evidence | P3-0/P3-1 provenance, classification, coverage and derivation labels |
| `40.23` | Backup/restore | Later durable derived-graph storage; no persistence or backup in this slice |
| `40.24` | Visualization | P3-1 native SVG/table visualization, selection, zoom/pan and keyboard parity; no Neo4j UI dependency |

Neo4j remains an approved future adapter subject to owner-approved installation, compatibility, licensing,
resource measurement and security review. GraphRAG remains dependent on later vector/retrieval authorization.

## First-slice architecture decisions to validate later

### Identity and projection

Use deterministic IDs scoped by workspace and project, with revision/snapshot in the projection key:
`workspaceId/projectId/entityKind/relativeIdentity`. A repository/project node also retains the authorized
source revision. Edges use `workspaceId/projectId/revisionId/sourceEntityId/edgeKind/targetEntityId` plus a
stable evidence identity. Upserts are parameterized and idempotent; uniqueness constraints cover the scoped
entity identity and edge identity. The graph is rebuilt or invalidated when source revision, authorization or
coverage compatibility changes.

Projection publication is atomic from the application’s perspective: build a bounded revision projection,
validate counts and provenance, then publish its checkpoint. A failed or unavailable projection leaves the
canonical facts intact and reports `STALE` or `UNAVAILABLE`. Deletions require complete authorized evidence
or an explicit tombstone; partial scans create unknowns. Cancellation, revocation and stale revision checks
discard unpublished work.

### Neo4j and 8 GB MacBook Air evaluation

Documented requirements: Neo4j remains an approved local optional derived graph; no paid API is required;
services start on demand; SQLite remains canonical; no-LLM mode remains usable; queries are parameterized,
bounded and workspace-isolated. Current compatibility and license terms are **UNVERIFIED** in
`docs/TECHNOLOGY_COMPATIBILITY.md`; no version is selected here.

Planning estimates, not measurements: a local Neo4j JVM profile should reserve roughly 512–1,024 MiB heap
for a small synthetic fixture, with additional page cache/native overhead; Electron, Vite, core-engine,
parser workers and development tools may make concurrent use materially higher. The 8 GB machine therefore
needs a measured opt-in profile, one active bounded projection, capped heap/page cache, graceful shutdown and
an explicit lightweight projection mode. These figures are estimates only; no Neo4j benchmark was run.

The implementation gate must validate an ARM64-compatible supported version and license, loopback-only
binding with authenticated application-owned credentials, isolated database or equivalent enforced workspace
scope, uniqueness/transaction constraints, health/start/stop/unavailable states and memory/disk budgets.
Renderer IPC exposes typed bounded operations only; arbitrary Cypher and raw credentials never cross the
boundary. No Neo4j installation, service startup or new dependency is part of this entry review.

### OrionAI boundary

OrionAI reuse is an independent read-only architecture assessment. No OrionAI code, dependency, protocol or
compatibility claim is included because no authorized implementation inspection was performed in this slice.
It is not a blocker for P3-1 unless a later owner-approved decision makes it a dependency.

## Required first-slice acceptance evidence

The disposable fixture root is `$HOME/DevAtlas-Test/phase3`; existing fixtures must not be overwritten. The
owner should create a new uniquely named child, for example `Architecture-Demo-<date>`, containing only:

- `src/routes.ts`: a supported static `GET /users` route calling `listUsers`;
- `src/users.service.ts`: `listUsers` with the supported static function relationship and optional supported import;
- `src/dynamic.ts`: an intentionally dynamic call used only to verify unresolved/unknown handling;
- a benign `package.json` declaration with no scripts executed and no secrets.

Expected P3-1 supported path: `GET /users → listUsers`, plus file containment/import edges only when the
existing adapters establish them. Each edge carries relative source and line/column provenance and
`OBSERVED_STATIC` or a justified `INFERRED_STATIC` label. Model/database/event/cross-project relationships
are not part of P3-1; those belong to P3-3. Expected unknowns: the dynamic call, runtime behavior, business
meaning and absent evidence under partial coverage.

Owner acceptance tests:

1. Connect and authorize the fixture; click View Architecture once; confirm no implicit source authorization
   occurs and the explicit authorization state is visible.
2. Confirm the first visible graph/table contains the supported route/function path, select each node,
   and confirm Inspector provenance matches the current project/revision and relative source line.
3. Repeat indexing; verify no duplicate nodes or edges and stable IDs.
4. Delete the function or route, reanalyze, and verify complete deletion/invalidation; with a partial scan,
   verify unknown rather than false deletion.
5. Revoke authorization and switch projects; verify stale/revoked graph data is not shown across workspaces.
6. Make the graph service unavailable; verify a typed unavailable state and explicit authorized retry, not a
   fabricated empty graph.
7. Exercise bounded traversal, basic zoom/pan, node selection, search/filter, one-hop progressive expansion
   and keyboard/table parity; verify caps and no arbitrary Cypher input. Export is not a P3-1 acceptance item
   and remains P3-5.
8. At 1280×800 and 1440×900, exercise all six existing analysis tabs, Architecture Explorer entry, Coverage,
   Inspector open/collapsed, refresh/reanalysis and project switching; capture screenshots and element
   rectangles. Record actual Electron version, OS, commit and fixture path.

Core tests and renderer tests must be reported separately. A passing typecheck, synthetic contract test or
READY status is not GUI acceptance.

## Exact entry commands and evidence limitations

From the review branch, the available commands are:

```text
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm validate:blueprint
pnpm check
```

Observed in this environment: Node `v20.19.0`, pnpm `11.25.0`; Node 24.15.0 was unavailable. On this
documentation-only branch, `pnpm install --frozen-lockfile` passed; blueprint/spec validation, 27 Python
tests, formatting, lint, typecheck and builds passed; the focused core-engine suite passed with 15 files and
81 tests. The full `pnpm check` did not complete because the Express fixture attempted to bind
`127.0.0.1` and the environment returned `listen EPERM: operation not permitted`; this is recorded as a
blocked check, not a pass. The prior merged R1 baseline reported 152 passing tests. A clean clone reached the
R1 commit but could not install because `registry.npmjs.org` returned `ENOTFOUND`. Electron failed before
renderer startup because no port in `5173–5192` was available. CI and Linux native-helper results were not
accessible. These limitations remain explicitly unverified.

## Phase 3 entry outcome

Phase 3 is **NOT READY**. After the three minimal Phase 2 closure actions, the owner must approve this
documentation and the first implementation prompt separately. The next approved implementation target is
P3-0 followed immediately by the P3-1 thin visible Architecture Explorer slice; no Task #024 is invented.

