# ADR-0006 — Runtime compatibility direction

- Date: 2026-12-01
- Status: PROPOSED; version selection pending compatibility checks
- Context: Node 20.19.0 and Python 3.14.4 are installed, but long-term support and package compatibility must be evaluated.
- Alternatives: keep installed versions; Node 24 LTS with Python 3.12/3.13; choose per package without a policy.
- Proposed decision: evaluate Node 24 LTS as the preferred foundation candidate and Python 3.12 or 3.13 as the conservative AI candidate; do not upgrade in Task #002.
- Rationale: separate development runtime from Electron embedded runtime and prioritize wheel/package compatibility.
- Evidence: `docs/TECHNOLOGY_COMPATIBILITY.md`.
- Consequences: exact versions require a later lockfile and compatibility matrix.
- Security implications: supported runtimes reduce unpatched exposure.
- Resource implications: no runtime installation now.
- Affected feature IDs: AI/runtime learning and architecture entries.
- Owner approval: pending.
