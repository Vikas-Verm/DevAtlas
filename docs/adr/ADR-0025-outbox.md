# ADR-0025 — Transactional projection outbox

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: canonical SQLite and derived graph/vector projections can fail independently.
- Alternatives: direct synchronous writes; distributed transaction; SQLite transaction plus outbox.
- Decision: write canonical mutation and pending projection event atomically; consume at least once idempotently.
- Rationale: no data loss without a distributed transaction.
- Evidence: `docs/PROJECTION_CONSISTENCY_MODEL.md`.
- Consequences: stale projections and rebuilds are visible.
- Security/resource implications: event payloads are scoped/redacted.
- Affected IDs: 3.x, 5.x, 39.x, 40.x.
