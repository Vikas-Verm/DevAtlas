# ADR-0048 — One-click Architecture Explorer documentation boundary

**Date:** 2026-12-07  
**Status:** Accepted clarification; implementation deferred  
**Affected features:** 4.01–4.24, related 2.24–2.28 and 3.11–3.20

## Decision

Document a prominent one-click Architecture Explorer entry for connected projects, with explicit
authorization, current/stale/partial/unavailable states, evidence labels, progressive bounded projections,
accessible table navigation, contextual Inspector and redacted filtered export. Map requirements to exact
existing IDs. Do not add graph UI, graph persistence, Git operations, runtime instrumentation or new IDs in
Task #022-R1.

## Security and evidence

Nodes and edges retain project, revision, provenance, coverage and observed/inferred/unresolved state.
Static predictions are not runtime observations, missing edges do not establish absence, and branch identity
does not replace working-tree revision. Cross-project evidence requires independent authorization and
revision validation. Export is a selected view, never an implicit whole-graph export.
