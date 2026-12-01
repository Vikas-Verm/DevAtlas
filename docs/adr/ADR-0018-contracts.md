# ADR-0018 — Contract format and versioning

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: polyglot processes need stable machine-readable messages.
- Alternatives: prose only; language-specific types; JSON Schema Draft 2020-12 plus generated views later.
- Decision: versioned closed JSON objects with additive compatibility policy.
- Rationale: inspectable contracts without installing validation dependencies in Phase 0.3.
- Evidence: `docs/DATA_CONTRACTS.md`, `specs/contracts/v1/`.
- Consequences: complete JSON Schema semantics remain future validation work.
- Security/resource implications: privileged boundaries reject unknown fields.
- Affected IDs: 36.x, 41.x, 45.x.
