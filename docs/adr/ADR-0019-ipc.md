# ADR-0019 — IPC operation allowlists

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: Electron IPC is a privilege boundary.
- Alternatives: generic bridge; renderer Node access; explicit channel allowlist.
- Decision: expose only named, versioned, schema-validated operations with sender and capability checks.
- Rationale: prevents arbitrary file, command, SQL and network authority.
- Evidence: `docs/IPC_PROTOCOL_SPECIFICATION.md`.
- Consequences: new operations require contracts and review.
- Security/resource implications: bounded payloads and queues.
- Affected IDs: 1.17, 7.x, 36.x.
