# ADR-0033: Owner-approved monorepo structure

- Status: ACCEPTED TASK #004 STRUCTURE
- Decision: use `apps/desktop`, `services/core-engine`, `services/ai-engine`, `packages/contracts`, `packages/design-tokens`, `packages/configuration`, plus existing `fixtures`, `specs`, `scripts`, `tests`, `docs` and `.github`.
- Rationale: preserves the owner-approved boundaries and avoids premature service-per-module splitting.
- Evidence: `docs/MONOREPO_ARCHITECTURE.md`, Task #004 branch build.
