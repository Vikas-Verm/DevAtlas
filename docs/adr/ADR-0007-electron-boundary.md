# ADR-0007 — Electron process isolation

- Date: 2026-12-01
- Status: PROPOSED; implementation pending
- Context: renderer code must not receive filesystem, subprocess or credential authority.
- Alternatives: core in renderer; all core in Electron main; managed core child/utility process behind preload.
- Proposed decision: keep renderer sandboxed, use narrow preload IPC, keep privileged lifecycle in main and CPU-heavy core work in a managed child/utility process.
- Rationale: crash isolation, testability and protection against renderer compromise.
- Evidence: `docs/HIGH_LEVEL_ARCHITECTURE.md`, `docs/SECURITY_ARCHITECTURE.md`.
- Consequences: process lifecycle and contract versioning are required.
- Security implications: fail closed on invalid IPC and path/command requests.
- Resource implications: additional process memory is accepted for isolation.
- Affected feature IDs: 36.x, 1.x, 7.x and desktop learning entries.
- Owner approval: pending.
