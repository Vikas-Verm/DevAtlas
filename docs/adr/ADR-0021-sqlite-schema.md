# ADR-0021 — SQLite schema ownership

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: local canonical state needs one authoritative writer.
- Alternatives: service-local stores; shared concurrent writers; core-owned SQLite.
- Decision: core storage owns migrations, transactions, foreign keys and backups.
- Rationale: offline simplicity and consistent evidence metadata.
- Evidence: `docs/SQLITE_SCHEMA_DESIGN.md`, `specs/sqlite_v1.sql`.
- Consequences: other components use contracts, not direct connections.
- Security/resource implications: secrets are excluded; WAL/native support requires verification.
- Affected IDs: 3.x, 7.x, 23.x, 36.x.
