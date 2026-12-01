# ADR-0026 — Shared error architecture

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: errors cross renderer, core and optional services.
- Alternatives: raw exceptions; HTTP-only errors; safe typed codes with correlation IDs.
- Decision: use machine codes, safe messages, retryability, component and bounded issues.
- Rationale: consistent UX without secret/stack leakage.
- Evidence: `docs/ERROR_HANDLING_SPECIFICATION.md`.
- Consequences: internal diagnostics need separate redacted handling.
- Security/resource implications: no raw trace to renderer.
- Affected IDs: 7.x, 23.x, 36.x, 41.x.
