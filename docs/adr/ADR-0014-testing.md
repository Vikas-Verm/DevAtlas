# ADR-0014 — Evidence-based testing and CI

- Date: 2026-12-01
- Status: PROPOSED; implementation pending
- Context: validation must scale from documentation to desktop, adapters and optional services.
- Alternatives: only unit tests; complete CI immediately; staged tests by branch and feature evidence.
- Proposed decision: use layered tests and future branch-specific CI without requiring paid infrastructure.
- Rationale: catches boundary failures while keeping early slices lightweight.
- Evidence: `docs/TESTING_STRATEGY.md`.
- Consequences: each feature needs an acceptance reference and actual result.
- Security implications: security regression tests are release gates.
- Resource implications: expensive E2E/package tests belong on stage/release profiles.
- Affected feature IDs: all implemented slices; especially security and QA modules.
- Owner approval: pending.
