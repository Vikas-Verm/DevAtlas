# ADR-0047 — Bounded incremental knowledge boundary

**Date:** 2026-12-07  
**Status:** Accepted for Task #022  
**Affected features:** 2.24–2.26

## Decision

Incremental knowledge remains session-scoped and in memory. The implementation reuses the existing
descriptor-relative native acquisition, source authorization, parser worker, project/snapshot identities,
limits and stale-result guards. Current bytes are acquired before any digest-based reuse. A complete
structure scan is required before confirming removal; partial scans produce unknown coverage and cannot
publish deletions. Explicit authorized refresh is the update trigger for this slice. Cross-project facts
require separate active grants, explicit package identity and an unambiguous supported dependency match.

## Consequences

The result is conservative and restart-safe: no active grant or source facts are restored after restart,
and revoke/disconnect clears access. It does not provide background monitoring or durable indexing. Parser
facts carry the current snapshot identity when reused, while the cache retains parser and policy versions
to invalidate incompatible entries. Ambiguous or revoked cross-project relationships are omitted.

## Security boundary

No pathname fallback, source-value logging, new filesystem capability, Git operation, network request,
runtime instrumentation, project execution or persistence migration is introduced. Existing worker
termination, cancellation, per-file/aggregate/deadline budgets, symlink/hard-link rejection, trusted IPC,
authorization and revision validation remain mandatory.
