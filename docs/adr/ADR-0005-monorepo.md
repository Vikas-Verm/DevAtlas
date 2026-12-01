# ADR-0005 — Modular monorepo

- Date: 2026-12-01
- Status: PROPOSED; owner/architect review required
- Context: Desktop, core, optional AI, contracts, fixtures and documentation need coordinated changes.
- Alternatives: multirepo; one undifferentiated package; modular monorepo.
- Proposed decision: use the documented pnpm-oriented monorepo layout with explicit dependency direction.
- Rationale: preserves local iteration and contract traceability without distributed deployment overhead.
- Evidence: `docs/HIGH_LEVEL_ARCHITECTURE.md` and `docs/PHASE_0_FOUNDATION_PLAN.md`.
- Consequences: workspace tooling and package boundaries must be enforced later.
- Security implications: shared contracts must not expose renderer privilege.
- Resource implications: one repository is lightweight; optional services remain separate.
- Affected feature IDs: architecture, workspace and learning entries.
- Owner approval: pending.
