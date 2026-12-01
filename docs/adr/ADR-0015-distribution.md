# ADR-0015 — Cross-platform commercial distribution

- Date: 2026-12-01
- Status: PROPOSED; implementation pending
- Context: desktop packaging, native dependencies, model licenses and service terms affect commercial distribution.
- Alternatives: macOS-only; bundle everything; macOS ARM64 first with optional services and later platforms.
- Proposed decision: target macOS ARM64 first, then Intel/Windows/Linux; keep heavy services optional and review licenses/signing before release.
- Rationale: measured scope and lower initial operational burden.
- Evidence: `docs/DISTRIBUTION_STRATEGY.md`.
- Consequences: packaging matrices and license review are required.
- Security implications: signing, notarization and update integrity matter.
- Resource implications: certificates and distribution infrastructure are not assumed free.
- Affected feature IDs: packaging, enterprise and learning entries.
- Owner approval: pending.
