# ADR-0022 — Versioned SQLite migrations

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: schema evolution must be reversible or safely forward-compatible.
- Alternatives: ad hoc startup DDL; destructive recreation; numbered migrations with integrity checks.
- Decision: use ordered schema_migrations records and tested forward migrations; rollback is backup restore or compensating migration.
- Rationale: preserves user data and auditability.
- Evidence: `docs/SQLITE_SCHEMA_DESIGN.md`.
- Consequences: migration tests and backup checks are release gates.
- Security/resource implications: no secrets in migration logs.
- Affected IDs: storage, backup and governance entries.
