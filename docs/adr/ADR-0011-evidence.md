# ADR-0011 — Evidence provenance

- Date: 2026-12-01
- Status: PROPOSED; implementation pending
- Context: static analysis and AI reasoning must not be presented as observed execution.
- Alternatives: confidence-only findings; evidence records with source/revision/coverage/status.
- Proposed decision: every finding references an Evidence Record and labels observed, static, historical, human-confirmed, inferred, proposed, untested or unavailable.
- Rationale: auditability and honest uncertainty.
- Evidence: `docs/DATA_ARCHITECTURE.md`, `docs/PHASE_0_FOUNDATION_PLAN.md`.
- Consequences: stale and incomplete coverage are first-class states.
- Security implications: redaction status travels with evidence.
- Resource implications: metadata storage and report complexity increase.
- Affected feature IDs: graph, runtime, testing, knowledge, RAG and governance entries.
- Owner approval: pending.
