# Phase 1.012 — Integration and filesystem security review

DevAtlas crosses several trust boundaries: the Electron renderer requests an operation, preload exposes only named methods, the main process validates sender/frame/origin and the core engine authorizes a scoped opaque grant. Observation code then reads only bounded evidence from the trusted registered root. A successful `realpath` is useful evidence, but it is not a complete TOCTOU defense; root and manifest identities are rechecked and unsupported descriptor/no-follow protections remain an explicit limitation.

The Task #012 tests show why defense in depth matters: authorization is checked before filesystem access, again during traversal, and again before returning a completed result. Cancellation, revocation, deadlines and concurrency limits prevent stale or unbounded work. Persistence contains metadata only; active capability tokens are never restored. Registry synchronization compares generated metadata directly with `docs/modules.json`, so navigation drift is caught as a catalogue test failure.

Review questions:

1. Why is a renderer path not an authorization grant?
2. What does component-aware containment prevent that a string prefix does not?
3. Why are symbolic links skipped during bounded observation?
4. Why must authorization be checked after traversal as well as before it?
5. What is the difference between a persisted project root and an active capability token?
6. Which result should an aborted observation return?
7. Why is a manifest dependency declaration not proof that a framework is running?
8. What does the per-service concurrency limit protect on a memory-constrained machine?
9. Which registry fields are compared against the authoritative catalogue?
10. Why is a passing mocked IPC test not full Electron acceptance?

Answer key: 1) the trusted main process owns authorization; 2) it rejects sibling paths such as `/project-evil`; 3) they can redirect reads outside the grant; 4) revocation may occur while work is in flight; 5) metadata survives restart, a capability is session-only; 6) `CANCELLED` with no completed stale evidence; 7) it is declared evidence only; 8) simultaneous directory work and resource exhaustion; 9) IDs, titles, phases and feature counts, plus group coverage; 10) it does not exercise the real sandboxed preload, native dialog or renderer.
