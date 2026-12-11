# P3-1 Release 1 R2 — Bounded Multi-batch Indexing Specification

Status: prepared for separate owner authorization; not implemented by R2 focused fixes.  
Branch: `feature/DEVATLAS-phase3-architecture-explorer`  
Scope: scale-readiness follow-up only. No unrestricted repository acquisition and no P3-2.

## Observed baseline

The owner observation reports 411 discovered files, 365 eligible source files and 13 analyzed files. That screenshot is evidence of a partial result, not evidence of a bypass or a single proven root cause. The current synthetic scale regression reproduces the bounded shape with 450 eligible TypeScript files.

Current source-analysis limits, traced from `services/core-engine/src/source-analysis.ts` and `project-structure.ts`:

| Boundary                   | Current value/behavior                                                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Structure discovery        | `maxDepth=8`, `maxEntries=2000`, `deadlineMs=5000`, manifest budgets 64 KiB per manifest / 512 KiB aggregate.                                                                                |
| Eligible source extensions | `.js`, `.jsx`, `.ts`, `.tsx`; generated/sensitive/symbolic-link policy remains in the native helper.                                                                                         |
| Authorization selection    | `SOURCE_ANALYSIS_MAX_FILES=32`; authorization returns at most the first 32 eligible entries in deterministic snapshot order.                                                                 |
| Per-file source budget     | 128 KiB.                                                                                                                                                                                     |
| Aggregate source budget    | 512 KiB (`maxAggregateSourceBytes` and `maxOverallBytes`).                                                                                                                                   |
| Parser budget              | 10,000 AST nodes, 32 diagnostics, 2,000 ms worker deadline, one concurrent parser.                                                                                                           |
| Publication                | READ_SOURCE is checked before discovery, before every acquisition and after the batch; the structure observation ID must still match; revocation cancels and suppresses files.               |
| Coverage                   | Reports discovered structure entries, eligible files, acquired/parsed inputs, reuse, exclusions, unsupported inputs, unavailable/failed inputs, unobserved inputs and sanitized diagnostics. |

For the 450-file synthetic backend, authorization exposes 32 of 450 eligible files. A four-file authorized analysis reports `eligibleSourceFiles=450`, `acquiredInputs=4`, `parsedInputs=4`, and `unobservedInputs=446`. This proves the bounded selection/counter behavior without claiming that the owner’s 13-file result has the same deadline or adapter cause. The disposable fixture includes realistic domain/layer paths, imports, backward/cyclic candidates, a package manifest and a secret sentinel that is neither eligible nor returned.

## Authorization and security gate

Only disposable synthetic fixtures were used. No employer repository was connected, read, copied, executed or inspected. Negative tests must continue to prove wrong workspace/project scope, unknown or revoked grants, stale structure snapshots, changed device/inode identity, symlinks/hard links and cancellation. A missing or invalid source-analysis authorization must fail closed before any source bytes are acquired.

The next slice must not raise the existing limits globally. It must introduce an explicit authorization for a bounded batch plan, with a maximum batch size and total work budget supplied by the caller and validated by the main process. Renderer input remains typed and narrow; the native helper remains the only source-byte boundary.

## Proposed next slice

1. Publish a stable, metadata-only eligible manifest keyed by project, structure snapshot ID, relative path, device/inode identity, extension and deterministic order. Do not include source contents or secret literals.
2. Create a resumable batch cursor with `batchId`, `snapshotId`, `manifestRevision`, selected entry IDs, cursor position, per-batch byte/deadline limits and cancellation state. A cursor cannot be reused after grant revocation or snapshot change.
3. Select fair batches by domain/layer round-robin with a deterministic fallback, so the first result is not dominated by lexicographic filenames. Report pending, analyzed, unsupported, excluded, failed and unobserved counts separately.
4. Parse batches under the existing per-file, aggregate, parser and worker limits. The batch coordinator owns a bounded queue and at most one active batch per project; total workspace concurrency remains bounded.
5. Persist only sanitized facts and content hashes in the existing safe cache boundary. Cache reuse requires matching project, snapshot/revision, relative path, device/inode and hash. No partial facts are published as complete.
6. Resolve cross-batch relationships only after both endpoints belong to the same coherent manifest revision. Keep unresolved and unknown relationships explicit; do not infer calls from imports.
7. Publish atomically at a revision boundary. If cancellation, revocation, identity change or a new structure observation occurs, discard the unpublished batch and mark the prior projection stale rather than mixing revisions.
8. Expose progress and a truthful partial state in all six analysis tabs and Architecture Explorer. Architecture graph/table must distinguish analyzed scope from the discovered/eligible manifest and must not claim whole-project coverage.

## Acceptance targets for the separately authorized slice

- A 400–500-file synthetic Express-style fixture can complete a bounded sequence of batches without exceeding configured memory or byte budgets.
- Each batch reports deterministic counts and can be cancelled or resumed only with the same active grant and structure snapshot.
- A revision change during a queued or active batch produces no mixed-revision graph, table or cache publication.
- Cross-batch edges include only supported static facts whose endpoints are in the same published revision; backward, cyclic and unresolved cases remain labeled.
- Fair selection gives every synthetic domain a first-batch opportunity while honoring the caller’s maximum files/bytes/deadline.
- Negative authorization and source-identity tests remain green; no real repository or unrestricted acquisition is part of acceptance.

## Explicit blockers and deferrals

This specification does not solve durable restart persistence, arbitrary-language semantics, runtime call tracing, Neo4j, export, branch-aware comparison or production-repository readiness. Those remain separately authorized work. Owner approval is required before implementing this next slice.
