# Phase 3 implementation plan — Architecture Explorer

## Authorized P3 multi-batch indexing slice — 2026-12-11

P3-0/P3-1 is merged to `dev`; the next bounded slice is implemented on `feature/DEVATLAS-phase3-multi-batch-indexing` from `47f72378d5283cc0851e828be55abce84d1c8a92`. It reuses Task #022 parser-fact reuse and preserves all accepted Architecture Explorer UI and security boundaries. The coordinator is capped at 32 files per parser call, 512 files/job, 64 batches, 8 MiB and 120 seconds. It does not authorize unrestricted acquisition or durable restart recovery.

Evidence is in `docs/P3_MULTI_BATCH_INDEXING_COMPLETION_REPORT.md` and `services/core-engine/tests/multi-batch-indexing.test.ts`. The next review must verify the final check output and actual Electron run before merge; no later Phase 3 or Release 2 work is authorized here.

**Status (2026-12-09):** The owner authorized the bounded Phase 3 P3-0/P3-1 Release 1 implementation and its R1 UX correction on `feature/DEVATLAS-phase3-architecture-explorer`. Earlier entry-review gates below are historical context. This is not Phase 3 exit or distribution approval.

## Existing feature mapping

- 4.01, 4.03, 4.07–4.09: P3-1 connected-project one-click entry, adapter-groundwork-backed system/API/function/repository/module views.
- 4.02, 4.04, 4.20: P3-2 frontend/backend/microservice views and full progressive exploration; P3-1 owns only basic zoom/pan, node selection, search/filter and one bounded expansion.
- 4.05–4.06, 4.14, 4.17: API/function/database/event/lineage relationships in the later P3-3 slice.
- 4.18–4.19: P3-1 clickable nodes/source navigation.
- 4.21–4.22: revision-compatible before/after comparison and architecture drift.
- 4.24: filtered diagram/report export with provenance, coverage and redaction.
- 4.10–4.13, 4.15–4.16 and 4.23 remain preserved planned requirements for business processes,
  authentication/permission, n8n, infrastructure and Feature DNA; `4.11` remains explicitly planned and
  `4.14` is owned only by P3-3.

## Staged future gates

1. Reuse Modules 01–03 project identity, source evidence, revision and coverage contracts.
2. Add bounded projections with observed/inferred/unresolved labels and progressive expansion.
3. Add accessible table navigation, Inspector source compatibility, search/filter, groups and zoom/pan.
4. Add authorized before/after comparison and drift invalidation without treating missing edges as absence.
5. Add redacted filtered export parity; validate that selected view export cannot leak unauthorized evidence.
6. Integrate later API Workbench, Debugging Studio and Change Impact evidence only after those phases pass.

Git branch management, runtime tracing, graph databases, network access and new persistence are separate
future gates and are not authorized here.

## Updated owner direction — 2026-12-08

The primary Phase 3 outcome is a working one-click Architecture Explorer with visible developer value. The
dependency order is now explicit: first validate the evidence/identity/provenance prerequisite (`3.13`,
`3.14`, `3.19`, `3.20`), then deliver the thin File→Function→supported API Architecture Explorer slice
(`3.01–3.05`, `3.18`, `4.01`, `4.03`, `4.07–4.09`, `4.18–4.19`). This preserves the historical S04 goal of
bounded graph projection followed by UI while preventing an infrastructure-only Neo4j increment.

Canonical Phase 2 facts remain separate from rebuildable graph projections. Neo4j remains the approved
derived-graph architecture, but no installation, version selection, benchmark or new dependency is authorized
by this planning entry. The adapter must support an explicit unavailable state, authenticated loopback,
workspace isolation, parameterized bounded queries, uniqueness/transaction constraints and resource budgets
appropriate to the owner’s 8 GiB MacBook Air. Estimates are not measurements; compatibility and licensing
remain unverified until a separately approved implementation check.

The complete ID mapping, visible outcome, acceptance criteria, owner fixture and first implementation-ready
prompt are recorded in `docs/PHASE_3_ENTRY_REVIEW.md` and
`docs/PHASE_3_FIRST_IMPLEMENTATION_PROMPT.md`. Feature `3.01` receives adapter-contract groundwork only;
actual Neo4j integration remains pending separate authorization. Module 40 (`40.01–40.24`) is reconciled there: P3-0/P3-1
cover only the typed in-memory foundation, evidence and visualization; Cypher, Neo4j transactions/indexes,
durable backup/restore, multi-hop/shortest-path/impact operations and GraphRAG remain later dependencies.
Module 15 (`15.01–15.26`), branch-aware Modules 13/14, future API Workbench/Debugging/Change Impact
integrations, OrionAI’s independent read-only assessment and all Engineering Academy requirements remain
preserved.

## Owner product reset for P3-1 Release 1 — 2026-12-09

The owner rejected the file/card graph. Release 1 is a dedicated Architecture Explorer workspace with
logical domain-and-layer module grouping, a directed graph of supported static dependencies, provenance,
bounded transitive selection and an optional accessible table. The existing Phase 2 facts remain canonical;
the module projection is rebuildable. `4.01`, `4.03`, `4.07`, `4.09`, `4.18` and `4.19` receive only the
verified bounded subset described in the completion report. `4.08` remains planned: an import dependency
is not a function call graph. Full Module 04/40 scope, Neo4j, export, runtime traces, richer frontend
adapters, release evidence and later owner releases remain planned. No new dependencies are introduced.

## Release 1 R1 UX correction and release boundaries — 2026-12-09

Release 1 keeps the canonical Phase 2 facts and rebuildable logical module projection. R1 adds evidence-derived layers, deterministic domain-aligned graph layout, bounded readable navigation, a domain/area Table, Inspector summaries, compact shared analysis controls, a single status bar, and metadata-only workspace search with bounded five-project paging. Source acquisition limits, read-only authority and feature scope are unchanged. The R1 verification record is `docs/P3_R1_UX_STABILIZATION_REPORT.md`.

Release 2 remains planned for guided entry/Hotspots and richer progressive exploration; no placeholder buttons are presented as working functionality. Release 3 remains planned for richer source adapters and subsequent architecture capabilities. Safe resumable multi-batch acquisition, fair file selection, durable cache and coherent multi-adapter publication are prerequisites for claiming whole-project large-graph coverage; a partial 14/45 source result is not whole-project architecture evidence. No graph database, runtime call tracing, comparison, export, or external service was added in R1.

## Release 1 R2 focused fixes and scale-readiness gate — 2026-12-10

R2 is a correction revision of P3-1 Release 1, not product Release 2. It preserves the accepted logical
module projection, dedicated page, dynamic layers, domain Table, workspace pagination and single footer.
The bounded fixes cover trackpad-centered graph gestures, two-finger pan, keyboard navigation, anchored
menus, central-pane-responsive toolbars, readable wide-map labels and counted/scrollable Inspector files.
The source-analysis diagnosis is captured in `docs/P3_R1_R2_MULTI_BATCH_INDEXING_SPEC.md`.

The next multi-batch indexing slice is only a specification at this point. It must reuse Task #022's
revision-aware incremental engine and existing native authorization, parser, cancellation, redaction and
cache boundaries. It must add a stable eligible manifest, resumable bounded cursor, fair domain selection,
cross-batch relationship resolution, revision-coherent publication and explicit progress counters. It must
not raise limits globally, inspect an employer repository, install Neo4j or start P3-2.

## Release 1 R3 focused correction

R3 is limited to root-cause corrections for popup stacking, graph transform
scales and Inspector reachability. It preserves the logical module projection,
dynamic evidence-derived layers, Table view, pagination, single footer and all
Phase 0–2 security boundaries. The readable default zoom and lower user/overview
zoom are separate contracts; this does not authorize multi-batch indexing.

Feature 4.19 remains a separately reviewable proposal in
`docs/P3_R1_R3_SECURE_SOURCE_VIEWER_SPEC.md`. Raw source stays out of the
renderer until owner/security approval of a capability-scoped contract.

## Release 1 closure and merge readiness — 2026-12-11

The owner accepted the Release 1 implementation and More-menu hotfix at
18/18 checks. The hotfix is limited to right-aligning the existing More popup
within the central workspace; no graph, source, indexing or security boundary
was changed. Relevant feature rows remain `IMPLEMENTED_UNVERIFIED` because
the repository’s `VERIFIED` state is reserved for the full product/distribution
gate; 4.19 remains `PLANNED` and source-viewer spec-only.

Final automated evidence is Node.js 24.15.0 / pnpm 11.25.0 with full
`pnpm check` green: blueprint/spec validation, security regression tests, 27
specification tests, 82 core tests, 42 desktop tests, lint, typecheck and
builds. The branch is ready for owner-created PR review into `dev`. Exact
viewport artifacts, Linux and packaged-helper verification and remote CI
evidence remain release limitations. The final dependency audit retry passed
with `No known vulnerabilities found` after an earlier transient `ENOTFOUND`.
The Synthetic Express R3 0/129 result remains a separate bounded
fixture/automation follow-up and does not authorize the next multi-batch slice.
