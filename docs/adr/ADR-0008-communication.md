# ADR-0008 — Local communication protocols

- Date: 2026-12-01
- Status: PROPOSED; implementation pending
- Context: renderer, main, core, optional AI and adapters need bounded request/event flows.
- Alternatives: only Electron IPC; only loopback HTTP; typed IPC plus child-process IPC and optional loopback HTTP/SSE.
- Proposed decision: renderer↔main uses validated Electron IPC; main↔core uses versioned child-process IPC; optional services use authenticated loopback HTTP with SSE/WebSocket only where streaming requires it; adapters may use stdio.
- Rationale: local boundaries match process ownership without introducing brokers.
- Evidence: `docs/HIGH_LEVEL_ARCHITECTURE.md` and `docs/ENGINEERING_SPEC.md`.
- Consequences: correlation IDs, cancellation, event cursors and backpressure are contract requirements.
- Security implications: loopback is not trusted automatically; authenticate and validate origins.
- Resource implications: no Kafka, Redis or RabbitMQ.
- Affected feature IDs: jobs, runtime traces, Jira, MCP and service-learning entries.
- Owner approval: pending.
