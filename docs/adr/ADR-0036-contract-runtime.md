# ADR-0036: Standards-compliant contract runtime

- Status: ACCEPTED TASK #004 IMPLEMENTATION CHOICE; OWNER REVIEW OF FUTURE TYPE GENERATION PENDING
- Decision: AJV Draft 2020-12 with strict mode, local schema compilation, no remote loading, `ajv-formats`, and explicit registration of `x-invalidExamples` as metadata.
- Rationale: standards-compliant runtime enforcement without duplicating authoritative schemas.
- Evidence: `packages/contracts`, 20-schema Vitest suite and `docs/CONTRACT_IMPLEMENTATION_GUIDE.md`.
