# ADR-0032 — Standards-compliant contract validation later

- Date: 2026-12-01
- Status: PROPOSED; architect review pending; owner approval pending.
- Context: Phase 0.3 needs dependency-free specification checks, but privileged production contracts require complete JSON Schema semantics.
- Alternatives: claim the stdlib checker is complete; install a dependency now; retain a documented subset and select a standards-compliant TypeScript validator for the foundation.
- Decision: retain the lightweight checker for Phase 0.3, report unsupported keywords, and evaluate a standards-compliant Draft 2020-12 TypeScript validator in Task #004/foundation implementation. Evaluate Python validation separately with the AI service.
- Rationale: no dependency installation now while preserving an explicit safety boundary.
- Evidence: `scripts/validate_phase03.py`, `docs/CONTRACT_VALIDATOR_LIMITATIONS.md`.
- Consequences: Phase 0.3 cannot claim full schema or runtime security validation.
- Security implications: privileged requests remain design-only until standards-compliant validation and authorization are implemented.
- Resource implications: future validator dependency must be licensed, pinned and tested.
- Affected feature IDs: 36.x, 41.x, 43.x, 45.x.
