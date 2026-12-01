# ADR-0028 — STRIDE threat modeling

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: local source, Git and Jira data are untrusted.
- Alternatives: informal review; STRIDE inventory with planned tests.
- Decision: maintain a structured threat model and security regression tests per boundary.
- Rationale: repeatable coverage and explicit residual risk.
- Evidence: `docs/THREAT_MODEL.md`.
- Consequences: proposed controls remain visibly unimplemented until tested.
- Security/resource implications: threat review becomes a release input.
- Affected IDs: Module 36 and all integrations.
