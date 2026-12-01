# ADR-0020 — Capability-based permissions

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: syntactic validity cannot establish authorization.
- Alternatives: ambient authority; path prefix checks; scoped capabilities enforced at use.
- Decision: explicit default-deny capabilities with project/root scope, lifecycle and audit evidence.
- Rationale: least privilege and revocation.
- Evidence: `docs/PERMISSION_MODEL.md`.
- Consequences: every adapter must accept a capability context.
- Security/resource implications: platform-specific containment tests are required.
- Affected IDs: 1.17, 1.18, 36.01–36.30.
