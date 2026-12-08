# Phase 2 implementation plan

**Status: DRAFT — OWNER APPROVAL REQUIRED**

This document plans the Phase 2 catalogue entries in `FEATURE_REGISTER.csv`. Tasks #014 and #015 are complete slices, Task #016 is merged for features 2.02 and 2.03, and Task #017 is owner-authorized for features 2.04–2.06. The plan preserves local-first, read-only, bounded processing. Neo4j, Git intelligence, runtime tracing, AI and Jira remain in their authoritative later phases.

## Proposed sequence

| Task                                   | Feature IDs            | Objective and deliverables                                                                                                                                                                                       | Dependencies and security gate                                                                                     |
| -------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| #014 Secure source-read gate           | 2.01–2.03 prerequisite | **AUTHORIZED NOW.** Descriptor-relative bounded walk, identity checks, no-follow components, fail-closed adapters and adversarial tests.                                                                         | Task #013 merged; this task only. Native helper is implemented on macOS/Linux; platform evidence remains required. |
| #015 Project structure discovery       | 2.01                   | **AUTHORIZED NOW.** Read-only bounded tree facts, exclusions, metadata-only evidence and deterministic snapshots.                                                                                                | #014; synthetic fixtures only; depth, count, record-size and deadline budgets.                                     |
| #016 Language and framework adapters   | 2.02, 2.03             | **AUTHORIZED NOW.** Shared bounded depth policy, supported-language hints, manifest adapters and explicit unknown/unsupported results.                                                                           | #015; no code execution; size and parser budgets.                                                                  |
| #017 Parser and symbol extraction      | 2.04–2.06              | **AUTHORIZED NOW.** Versioned syntax-only parser adapters, AST facts, functions/classes and source locations; connected source acquisition remains blocked unless the existing security gate is extended safely. | #016; parser isolation, cancellation and evidence provenance.                                                      |
| #018 Dependency relationships          | 2.07–2.10              | Imports/exports, call-graph inputs, internal/external dependency evidence.                                                                                                                                       | #017; deterministic ordering and unresolved-edge labels.                                                           |
| #019 Application discovery             | 2.11–2.14              | Express APIs/middleware/controllers/services and frontend components using the approved fixture.                                                                                                                 | #018; static evidence only, dynamic patterns explicit.                                                             |
| #020 Data and execution boundaries     | 2.15–2.20              | Database models/relationships, auth, jobs, events and integrations as evidence-backed facts.                                                                                                                     | #019; secrets excluded, no runtime execution.                                                                      |
| #021 Configuration and learned rules   | 2.21–2.23              | Configuration/environment references, business-rule evidence and runtime-dependency placeholders.                                                                                                                | #020; redact sensitive values and preserve unknowns.                                                               |
| #022 Incremental knowledge updates     | 2.24–2.26              | Cross-repository relationships, incremental indexing and change invalidation.                                                                                                                                    | #021 plus later Git scope; bounded queues and rebuild safety.                                                      |
| #023 Coverage and unsupported patterns | 2.27–2.28              | Unsupported-pattern records and honest analysis coverage reports.                                                                                                                                                | #015–#022; no claim of universal language support.                                                                 |

### Task #021-R2 documentation clarification

Task #021-R2 adds no feature IDs and does not promote Module 13 Local Git intelligence, Module 14
Release branch intelligence or Module 15 API workbench entries. It clarifies their future design,
security boundaries and acceptance language: registered project, worktree, branch, commit and actual
working-tree revision are distinct; static API predictions are separate from explicitly authorized
runtime requests and telemetry. Git checkout/mutation, HTTP execution, runtime instrumentation and
persistent incremental indexing remain unimplemented.

Task #022 must reconcile incremental knowledge updates with the later Git Intelligence phase. Revision
invalidation and bounded re-analysis require validated identities, explicit authorization and stale-
result suppression. A branch switch does not prove server restart or deployment parity. Module 13/14
and ADR-0046 remain the future boundary for branch mutation and remote-ref operations.

### Task #022 implementation boundary

Task #022 adds only session-scoped, bounded incremental knowledge over the existing descriptor-relative
source acquisition and parser worker. It distinguishes reused, reparsed, added, changed, confirmed
removed and unknown files; incomplete scans do not establish deletion. Explicit refresh is the supported
update trigger in this slice. Automatic filesystem monitoring remains deferred because no new watcher or
OS capability is authorized. Cross-project evidence requires independently active projects, explicit
package identity and a supported external dependency match; ambiguity and revocation suppress publication.
No persistence migration, Git operation, network request, runtime instrumentation or graph/vector store is
added.

### Architecture Explorer Phase 3 clarification

The mandatory One-click Architecture Explorer addendum is documentation-only during Task #022-R1. It maps
exact existing Module 04 requirements to acceptance scenarios without changing IDs or statuses. A future
Phase 3 plan must stage the connected-project entry, evidence projections, progressive drill-down,
accessible table alternative, compatible before/after comparison and redacted filtered export. It must
depend on validated Modules 01–03 evidence and keep Modules 09–11/15, Git, runtime and graph persistence
separately gated. No Phase 3 implementation is authorized by this entry.

## Common requirements for each task

Each task must name exact feature IDs from the catalogue and relevant learning material already present in `docs/learning/`, add typed contracts and deterministic tests, use synthetic projects, preserve read-only defaults, and record owner desktop acceptance. Resource budgets must be suitable for an 8 GiB Apple Silicon laptop: bounded depth/entries/bytes, incremental iteration, cancellation, concurrency caps and no unbounded `Promise.all`. Every evidence item must retain project scope, revision/source location where available, status and limitations.

Each task stops before unrelated future systems. No task may add network access, paid APIs, production persistence migration, Neo4j, Qdrant, GraphRAG, LangGraph agents, MCP, Jira connectivity or autonomous code generation unless a later authoritative plan explicitly authorizes it.

## Task #017 authorization and stop boundary

Owner authorization is recorded for `feature/DEVATLAS-017-parser-symbol-extraction`. The implementation slice is limited to the additive parser adapter contract, JavaScript/TypeScript syntax parsing over trusted in-memory synthetic fixtures, deterministic symbol evidence, parser budgets and focused regression tests. The current ADR-0045 boundary does not provide a safe arbitrary source-byte acquisition operation for connected projects; connected parsing must therefore return an explicit blocked result and must not reuse pathname reads or silently expand `READ_SOURCE`. No renderer parser IPC, source viewer, semantic resolver, dependency analysis, project execution or future Task #018 work is authorized by this entry.

### Task #017-R1 — secure source acquisition and symbol explorer

Task #017-R1 is owner-authorized on `feature/DEVATLAS-017-r1-secure-source-symbol-explorer` before Task #018. It is a narrow prerequisite for features 2.04 and 2.06 only; feature 2.05 semantic analysis remains unsupported. Deliverables are a separate session-scoped source-analysis authorization, trusted entry-ID selection from a validated structure snapshot, minimal native descriptor-relative reads for allowlisted JavaScript/TypeScript files, byte hashing and snapshot-bound evidence, bounded worker parsing, allowlisted IPC and a compact Symbols view in Project Structure. The threat model is limited to disposable synthetic projects on macOS and Linux with the existing native helper and read-only grants. No arbitrary renderer paths, source viewer, project execution, dependency resolution, semantic analysis, network access or broader language adapters are authorized. If any containment or identity check cannot be established, Analyze symbols must remain blocked.

## Learning references

The exact Phase 2 feature names and IDs are authoritative in `FEATURE_REGISTER.csv` and `docs/MODULE_SPECIFICATIONS.md`. Existing learning guides on bounded discovery, evidence provenance, security boundaries, deterministic testing and resource budgets are prerequisites; a task-specific learning note should be added only when that task is approved. The catalogue currently contains no separate Phase 2 learning-ID namespace, so this plan does not invent one.

### Task #018 authorization and stop boundary

Task #018 is owner-authorized on `feature/DEVATLAS-018-dependency-relationships` for feature IDs
**2.07–2.10**. It is limited to deterministic JavaScript/TypeScript import, export, literal
CommonJS require, internal/external dependency and syntactic call-site evidence over explicitly
authorized source bytes. Relative targets are resolved only against the current validated
structure snapshot; ambiguous and unsupported patterns remain unresolved. No semantic analysis,
runtime call graph, API discovery, project execution, network access, graph persistence or Task #019
work is authorized.

### Task #019 authorization and stop boundary

Task #019 is owner-authorized on `feature/DEVATLAS-019-application-discovery` for feature IDs
**2.11–2.14**. This increment adds bounded static application evidence for Express applications,
routers, route registrations, middleware, conservative controller/service heuristics and supported
TSX/JSX component syntax. It reuses the existing explicitly authorized source-analysis service,
native acquisition and parser worker. Route prefixes are composed only for unambiguous static
mounts; dynamic paths, runtime reachability, semantic analysis and unsupported component syntax
remain explicit limitations. No new filesystem capability, project execution, network, AI, runtime
tracing or Task #020 work is authorized.

### Task #020 authorization and stop boundary

Task #020 is owner-authorized on `feature/DEVATLAS-020-data-execution-boundaries` for catalogue
feature IDs **2.15–2.20**: Database models, Database relationships, Authentication/authorization,
Background jobs, Events/queues and External integrations. This increment adds bounded static evidence
over the existing explicitly authorized JavaScript/TypeScript source path, a compact Data & Boundaries
view, evidence pagination and symbol grouping presentation. It does not connect to databases or
external services, execute projects, expose secrets, add filesystem capabilities, or implement runtime
tracing, persistent indexing, Task #021 or later work. Existing source authorization, native helper,
worker budgets, revocation and fail-closed restrictions remain prerequisites; missing or unverified
security evidence must remain an explicit blocker.
