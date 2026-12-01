# ADR-0023 — Evidence provenance and transitions

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: DevAtlas must distinguish observation from inference.
- Alternatives: single confidence field; dimensioned provenance/freshness/verification/redaction.
- Decision: use dimensioned Evidence Records with immutable history and explicit stale/invalidation transitions.
- Rationale: honest, reviewable engineering intelligence.
- Evidence: `docs/EVIDENCE_MODEL.md`, contract schema.
- Consequences: reports carry citations and limitations.
- Security/resource implications: export requires scope/redaction.
- Affected IDs: 3.19, 9.x, 26.x, 39.x–44.x.
