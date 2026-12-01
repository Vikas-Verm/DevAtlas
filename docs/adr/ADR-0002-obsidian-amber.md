# ADR-0002 — Obsidian Amber default theme

- Date: 2026-12-01
- Status: ACCEPTED PRODUCT DECISION; UI implementation remains out of scope
- Context: Atlas Midnight and earlier navy/indigo/cyan themes were superseded.
- Alternatives: retain Atlas Midnight; offer several equal defaults; use Obsidian Amber.
- Decision: Obsidian Amber is the default design system; tokens are centralized in `docs/DESIGN_SYSTEM.md`.
- Rationale: dark industrial engineering workstation and evidence-oriented hierarchy.
- Consequences: future UI must use exact tokens and accessible non-color status cues.
- Evidence: handover §5 and `docs/DESIGN_SYSTEM.md`.
- Migration/rollback: update token package before UI implementation; no UI exists to migrate.
- Affected IDs: shell and UI-related catalogue entries; no implementation status changes.
- Owner approval: finalized direction documented in the handover; implementation is not authorized by this task.
