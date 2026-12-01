# ADR-0029 — Vector adapter contracts

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: custom NumPy learning engine and Qdrant must be comparable without becoming canonical.
- Alternatives: one vendor-specific API; canonical vector store; logical adapter contract.
- Decision: define dimension/model/revision-aware logical retrieval contracts with exact-search reference.
- Rationale: preserves learning and optional deployment paths.
- Evidence: `docs/VECTOR_AND_RETRIEVAL_CONTRACTS.md`.
- Consequences: adapter benchmarks and rebuild states are required.
- Security/resource implications: project filters are mandatory.
- Affected IDs: 5.x, 39.x, 40.x.
