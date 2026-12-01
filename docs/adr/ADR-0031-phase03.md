# ADR-0031 — Phase 0.3 specification boundary

- Date: 2026-12-01; Status: ACCEPTED TASK BOUNDARY; implementation pending
- Context: Phase 0.3 permits low-level design and lightweight validators but forbids application/runtime implementation.
- Alternatives: scaffold application now; documentation only; specification plus synthetic validation.
- Decision: create versioned design artifacts, contracts, SQL specification and stdlib validators/tests without installing dependencies or launching services.
- Rationale: makes later implementation reviewable and keeps scope incremental.
- Evidence: Task #003 instructions and validation output.
- Consequences: schemas are design artifacts; runtime compatibility remains open.
- Security/resource implications: validators cannot prove OS/runtime enforcement.
- Affected IDs: 1.17, 1.18, 3.x, 36.x, 39.x–45.x.
- Owner approval: explicitly authorized by Task #003; technical choices remain proposed.
