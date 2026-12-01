# ADR-0038: Initial deterministic core and desktop boundary

- Status: ACCEPTED TASK #004 SCOPE; FUTURE SUPERVISION PENDING
- Decision: implement pure core policies in `services/core-engine`; use Electron main/preload/renderer separation with context isolation, sandbox, no Node integration, denied new windows and one allowlisted metadata IPC call.
- Rationale: useful executable foundation without a scheduler, database or managed service.
- Deferred: NestJS supervision, persistence, real filesystem containment, full IPC authentication and runtime services.
