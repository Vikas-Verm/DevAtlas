# ADR-0017 — Revision and snapshot semantics

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: Git SHA omits uncommitted working-tree state.
- Alternatives: commit SHA only; timestamp only; explicit Git/worktree/no-Git snapshot.
- Decision: represent revision kind plus manifest fingerprint, dirty/untracked state and optional Git ref.
- Rationale: evidence must describe what was actually inspected.
- Evidence: `docs/IDENTITY_AND_REVISION_MODEL.md`.
- Consequences: snapshots are more expensive but honest.
- Security/resource implications: hashes and path scope must be bounded.
- Affected IDs: 13.x, 34.x, 40.x.
