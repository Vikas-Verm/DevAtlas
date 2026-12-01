# ADR-0013 — On-demand optional services

- Date: 2026-12-01
- Status: PROPOSED; implementation pending
- Context: Neo4j, Qdrant, models and Jira add resource and privacy cost.
- Alternatives: always-on services; one mandatory stack; explicit profiles with health and graceful failure.
- Proposed decision: services start on demand in documented profiles and fail independently with stale/unavailable states.
- Rationale: low disk/RAM and local-first operation.
- Evidence: `docs/SERVICE_LIFECYCLE.md`.
- Consequences: profile management and health checks are needed.
- Security implications: each service needs scoped authentication and redaction.
- Resource implications: startup budgets and disk checks are required.
- Affected feature IDs: 7.x, 39.x–44.x and service learning entries.
- Owner approval: pending.
