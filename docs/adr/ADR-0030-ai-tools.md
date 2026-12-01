# ADR-0030 — AI tool permission model

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: agents can propose useful work but must not gain ambient write authority.
- Alternatives: model-directed tools; unrestricted MCP; allowlisted tools with approval.
- Decision: typed tools require project scope, capability, budget, evidence and human approval for mutation/external communication.
- Rationale: evidence-first and privacy-first behavior.
- Evidence: `docs/AI_SERVICE_CONTRACTS.md`.
- Consequences: deterministic fallback and refusal results are first-class.
- Security/resource implications: loop prevention and cancellation are mandatory.
- Affected IDs: 41.x–44.x.
