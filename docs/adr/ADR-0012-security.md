# ADR-0012 — Security boundary foundation

- Date: 2026-12-01
- Status: ACCEPTED PRODUCT CONSTRAINT; controls proposed
- Context: local-first does not mean trusted input; projects, Git, Jira and source instructions are untrusted.
- Alternatives: trust local inputs; broad IPC; deny-by-default scoped operations.
- Decision: use sandboxing, context isolation, narrow IPC, canonical paths, scoped grants, redaction and deny-by-default network/commands.
- Rationale: preserve privacy and limit blast radius.
- Evidence: `docs/SECURITY_ARCHITECTURE.md`.
- Consequences: permission-denied/unsupported states and approvals are required.
- Security implications: these controls are not yet runtime-tested.
- Resource implications: validation and audit work is required in every slice.
- Affected feature IDs: Module 36 and all boundary-sensitive modules.
- Owner approval: product boundary accepted; implementation pending.
