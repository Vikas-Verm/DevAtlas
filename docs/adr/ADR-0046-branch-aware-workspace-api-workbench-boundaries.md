# ADR-0046 — Branch-aware workspace and API Workbench boundaries

- **Date:** 2026-12-07
- **Status:** Accepted documentation clarification; implementation remains planned
- **Affected feature IDs:** 13.01–13.35, 14.01–14.16, 15.01–15.26; no new IDs

## Context

The project workspace needs to describe branch-aware development without registering every branch as
a separate project. The planned API Workbench also needs Postman-like request construction while
remaining local-first, explicit and safe. A commit alone does not identify dirty source, and a statically
discovered route does not authorize an HTTP request or prove runtime execution.

## Decision

Keep `projectId`, `worktreeId`, branch reference, commit SHA and working-tree revision separate. A
branch/worktree selector is informational until the user explicitly authorizes a bounded Git operation.
Dirty/untracked files, detached HEAD, conflicts, rewritten refs and external branch changes are
first-class states. Source-revision changes invalidate analysis, graph knowledge, Inspector selections
and pending results until validated. No automatic checkout, stash, reset, merge, push, fetch, discard or
project execution is allowed.

Model API requests as provenance-bearing static templates first. Required/optional/unknown fields come
from supported schema and validator facts; observed request fields are not automatically required. An
execution job is a separate explicit capability with target validation, credential references, network
policy, budgets, cancellation, production safeguards and secret redaction. Static predictions and actual
telemetry remain separate. Source mapping requires deployed/runtime revision compatibility.

## Security consequences

Separate worktrees require independent authorization. Existing descriptor-relative native acquisition,
symlink/hard-link rejection, worker isolation, source budgets, deadlines, revocation, revision checks and
stale-result suppression remain mandatory. No new filesystem or network capability is introduced by this
ADR. Future request execution must never persist raw Authorization, Cookie, password, token or sensitive
response values.

## Traceability and limitations

The clarification updates `MASTER_PRODUCT_BLUEPRINT.md`, `docs/MODULE_SPECIFICATIONS.md`,
`docs/ENGINEERING_SPEC.md` and `docs/PHASE_2_IMPLEMENTATION_PLAN.md`. It does not implement Git
operations, HTTP execution, runtime instrumentation, persistent indexing or deployment verification.
Those remain planned work in the mapped modules and phases.
