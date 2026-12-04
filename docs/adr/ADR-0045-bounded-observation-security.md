# ADR-0045 — Bounded observation security checks

Status: Accepted for Task #012 implementation; Task #014 is authorized to establish the remaining filesystem-hardening gate.

## Decision

Keep project observations in the trusted core-engine boundary and require an active, project-scoped `READ_SOURCE` grant before every directory step and before completing a result. Use component-aware path containment, skip symbolic links and special files, validate the registered root identity before and after traversal, validate supported manifest identity immediately before reading, and enforce deadline, entry, cancellation and per-service concurrency limits.

## Rationale

The observation slice needs real read-only evidence while remaining resource-aware on the owner’s 8 GiB machine. A string-prefix check, one initial authorization, or one initial `realpath` is insufficient. The implementation therefore fails closed when the grant, root identity or manifest identity cannot be established.

## Consequences and limits

Manifest content reads use `O_RDONLY | O_NOFOLLOW` and a `FileHandle`; an observation adapter without that safe-open operation is denied before content access, and the read is bounded to the configured byte budget. The bundled Node adapter still exposes only path-based `opendir`/`lstat` operations and is now explicitly denied by the observation service because descriptor-relative `openat` traversal is unavailable. A test-only adapter marker exists for deterministic unit tests and is never a production authorization. Complete operating-system sandboxing and elimination of TOCTOU races are not claimed; ancestor replacement can still race any path-based directory enumeration. Unsupported protections must not be treated as authorization to broaden reads. Production SQLite and AST/indexing remain future work.
