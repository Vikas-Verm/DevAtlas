# ADR-0024 — Job state machine

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: cancellation, retries and failures must not become silent success.
- Alternatives: boolean running flag; unbounded queue; explicit state machine with attempts.
- Decision: use queued/running/cancelling/terminal states with legal transitions and new retry attempts.
- Rationale: observable reliable workflows.
- Evidence: `docs/JOB_EXECUTION_MODEL.md`, `scripts/validate_phase03.py`.
- Consequences: event sequence and bounded retention are required.
- Security/resource implications: budgets prevent loops/exhaustion.
- Affected IDs: 7.x, 23.x, 41.x.
