# ADR-0045 — Bounded observation security checks

Status: Accepted for Task #012 implementation; residual limitations remain open for a later filesystem-hardening review.

## Decision

Keep project observations in the trusted core-engine boundary and require an active, project-scoped `READ_SOURCE` grant before every directory step and before completing a result. Use component-aware path containment, skip symbolic links and special files, validate the registered root identity before and after traversal, validate supported manifest identity immediately before reading, and enforce deadline, entry, cancellation and per-service concurrency limits.

## Rationale

The observation slice needs real read-only evidence while remaining resource-aware on the owner’s 8 GiB machine. A string-prefix check, one initial authorization, or one initial `realpath` is insufficient. The implementation therefore fails closed when the grant, root identity or manifest identity cannot be established.

## Consequences and limits

The implementation does not claim descriptor-based `openat`/`O_NOFOLLOW` protection on every supported platform, complete operating-system sandboxing, or elimination of TOCTOU races between validation and read. Those limitations are documented in the Task #012 report; unsupported protections must not be treated as authorization to broaden reads. Production SQLite and AST/indexing remain future work.
