# ADR-0003 — Optional Jira intelligence

- Date: 2026-12-01
- Status: ACCEPTED PRODUCT CONSTRAINT; implementation priority and technical details remain proposed
- Context: Jira requirements were added without making Jira or paid intermediaries mandatory.
- Alternatives: no Jira; mandatory cloud connector; optional native adapter with manual fallback.
- Decision: Jira support is optional, native REST is the proposed adapter direction, reads are default, access is scoped/audited, and Phase 13 is a proposed primary placement.
- Rationale: preserves local-first operation and supports teams that authorize ticket access.
- Consequences: capability/version/auth compatibility must be tested per provider; cache and stale states are first-class; writes need preview and authorization.
- Evidence: `docs/JIRA_INTEGRATION_SPEC.md`, handover §6.
- Migration/rollback: disable connector and retain local/manual ticket records; no remote mutation in Phase 0.1.
- Affected IDs: 45.01–45.32 and 17.02.
- Owner approval: optional Jira direction accepted in the handover; Phase 13 priority and implementation details await review.
