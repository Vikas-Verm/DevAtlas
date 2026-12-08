# ADR-0049 — Bounded coverage and unsupported-pattern boundary

**Date:** 2026-12-08  
**Status:** Implemented, owner acceptance pending  
**Affected features:** 2.27–2.28

## Decision

Coverage is derived from the authorized structure snapshot and actual source-acquisition/parser outcomes.
The report keeps structure entries, eligible source files, acquired inputs, parsed inputs, reusable facts,
policy exclusions, unsupported inputs, unavailable inputs, failed inputs and unobserved inputs distinct.
Only a complete structure and source result may produce a source-file ratio; partial or unknown denominators
remain explicitly unquantified.

Unsupported diagnostics use bounded deterministic codes and sanitized messages. They distinguish supported
adapter limitations, parser problems, unresolved static relationships, policy exclusions, acquisition
failures, budgets, cancellation, revocation and stale snapshots. Relative paths are included only when
the trusted result established them. Raw source, literals, secrets, absolute roots and unbounded parser
messages are not returned by the coverage DTO.

## Security and lifecycle

Coverage is attached to the same project, snapshot, source-revision scope, authorization and policy as the
analysis result. Existing descriptor-relative native acquisition, 32-file/128 KiB/512 KiB budgets,
deadlines, worker termination, cancellation, revocation, stale-result suppression and trusted IPC remain
unchanged. The renderer shows the report in a bounded disclosure inside the existing content track; it
does not add a workspace tab or a new source capability.

## Limitations

This increment does not add parser breadth, runtime tracing, automatic watching, Git operations, network
access, persistent indexing, graph storage or universal unsupported-pattern detection. Dynamic runtime
behavior remains unknown. Feature IDs 2.27–2.28 remain `IMPLEMENTED_UNVERIFIED` until owner Electron
acceptance is recorded.
