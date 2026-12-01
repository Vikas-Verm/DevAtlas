# ADR-0027 — Local service authentication

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: loopback binding alone does not authenticate callers.
- Alternatives: trust localhost; shared static token in files; OS-stored per-installation session credentials.
- Decision: authenticate optional local services with managed per-installation credentials and validate origin/protocol.
- Rationale: limits local impersonation.
- Evidence: `docs/SERVICE_LIFECYCLE.md`, `docs/SECURITY_ARCHITECTURE.md`.
- Consequences: rotation and orphan cleanup need implementation.
- Security/resource implications: secrets never reach renderer/logs.
- Affected IDs: 36.x, 41.x, 43.x, 45.x.
