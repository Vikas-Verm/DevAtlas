# Phase 3 implementation plan — Architecture Explorer

**Status:** Documentation-only clarification; implementation not authorized by Task #022-R1.

## Existing feature mapping

- 4.01–4.04, 4.09: connected-project one-click entry and system/frontend/backend/repository/module views.
- 4.05–4.08, 4.14, 4.17: API/function/database/event/lineage relationships.
- 4.18–4.20: drill-down, nodes, zoom/pan, search/filter, expandable groups and accessible Inspector/table.
- 4.21–4.22: revision-compatible before/after comparison and architecture drift.
- 4.24: filtered diagram/report export with provenance, coverage and redaction.
- 4.10, 4.12–4.16 and 4.23 remain preserved planned requirements for business processes,
  authentication/permission, n8n, infrastructure and Feature DNA.

## Staged future gates

1. Reuse Modules 01–03 project identity, source evidence, revision and coverage contracts.
2. Add bounded projections with observed/inferred/unresolved labels and progressive expansion.
3. Add accessible table navigation, Inspector source compatibility, search/filter, groups and zoom/pan.
4. Add authorized before/after comparison and drift invalidation without treating missing edges as absence.
5. Add redacted filtered export parity; validate that selected view export cannot leak unauthorized evidence.
6. Integrate later API Workbench, Debugging Studio and Change Impact evidence only after those phases pass.

Git branch management, runtime tracing, graph databases, network access and new persistence are separate
future gates and are not authorized here.
