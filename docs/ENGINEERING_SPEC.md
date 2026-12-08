# Engineering specification — proposed HLD and initial contracts

## Architecture and process model

Electron main process owns scoped native access, process lifecycle, keychain and IPC. Vue 3/TypeScript renderer uses Quasar/Pinia; context isolation enabled, sandbox enabled, nodeIntegration disabled, no remote content in privileged renderer. Preload exposes narrow validated IPC methods. Local Node/NestJS engine runs as a child process; Python/FastAPI AI lab is optional. Local HTTP/WS binds loopback, random session authentication, origin validation, no CORS wildcard. Use local service manager and health checks. No cloud by default.

```mermaid
flowchart TD
 UI[Vue renderer] -->|Validated IPC| MAIN[Electron main]
 MAIN --> ENGINE[Node analysis engine]
 ENGINE --> STATIC[Parser and adapters]
 ENGINE --> GIT[Read-only Git reader]
 ENGINE --> TRACE[Local telemetry and debugger]
 ENGINE --> TEST[Isolated test runner]
 STATIC --> GRAPH[(Neo4j)]
 TRACE --> STORE[(SQLite and bounded trace files)]
 GIT --> GRAPH
 ENGINE --> STORE
 ENGINE -->|Optional local RPC| AI[Python retrieval and LangGraph]
 AI --> GRAPH
 AI --> VEC[(Custom vector engine or Qdrant)]
 AI --> MODEL[Optional local model]
```

Deterministic engine is authoritative for observed evidence. Local AI never gets unrestricted shell, filesystem, DB writes or network. Shared tool API exposes typed, permission-checked operations. Node and Python processes communicate through versioned JSON schemas; do not maintain duplicate authoritative records.

## Repository proposal

```
apps/desktop/{main,preload,renderer}/
apps/engine/src/{workspace,indexer,graph,git,runtime,debug,api,database,testing,security,reporting}/
services/ai/{retrieval,embeddings,agents,evaluation}/
packages/contracts/        # shared JSON schemas and TS types
packages/adapters/{express,vue,mongoose,git,n8n,postgres,playwright}/
packages/ui/               # reusable UI
packages/vector-lab/       # educational Python vector implementation
fixtures/{express-demo,vue-demo,mongo-demo,git-history,security}/
infra/compose/             # opt-in local services
scripts/                   # setup, diagnostics, tests
specs/                     # ADRs, issue design and acceptance criteria
```

Use pnpm workspace, pinned Node LTS/Python compatible versions selected after checking official documentation; lockfiles committed; Python virtualenv and dependency lock. Use TypeScript strict mode, lint/format, pytest and Vitest. No secrets or local project files in repository. Do not install or start services before approval if they require network or system changes.

## Persistence contracts

SQLite is canonical for workspace state, jobs, traces, permissions, user confirmations, reports and revision pointers. Neo4j is a rebuildable derived graph; vector stores are rebuildable derived indexes. IDs are scoped to workspace and repository. No cross-project retrieval by default. Migrations are numbered and transactional, backups before schema upgrades. SQLite WAL and single writer queue; foreign keys enabled. Trace payload blobs bounded and redacted before persistence. Use UTC timestamps plus local display. Every content record includes schema version.

| Entity             | Required fields / constraints                                                                   |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| Workspace          | id, display_name, created_at, settings, policy_id                                               |
| Root               | id, workspace_id, canonical_path, kind, exclusions, granted_at; unique workspace/path           |
| Repository         | id, root_id, git_dir, remote_alias, default_branch                                              |
| Revision           | id, repo_id, commit_sha nullable, working_tree_digest, observed_at; immutable                   |
| File               | id, root_id, relative_path, language, digest, revision_id, parse_status                         |
| Symbol             | id, file_id, qualified_name, kind, start/end offsets and lines, signature_hash                  |
| Evidence           | id, workspace_id, revision_id, kind, locator, digest, observed_at, provenance, redaction_status |
| Graph edge         | id, workspace_id, source_id, target_id, type, evidence_ids, state, extractor_version            |
| Branch observation | repo_id, ref_name, sha, previous_sha, fetched_at, status; immutable history                     |
| Trace              | id, workspace_id, trace_id, revision_id, start/end, status, service, route, capture_mode        |
| Span/event         | trace_id, span_id, parent_id nullable, timestamp, sequence, attributes, source locator, status  |
| Snapshot           | trace_id, event_id, variable_scope, redacted_value, capture_status, source_version              |
| Ticket             | id, workspace_id, external_ref nullable, title, baseline_revision, state                        |
| Requirement        | id, ticket_id, version, text, source_evidence, state, confirmed_by                              |
| Proposal           | id, ticket_id, version, structured_diff, assumptions, approval_state                            |
| Finding            | id, workspace_id, category, severity, state, evidence_ids, rule_version, explanation            |
| TestRun            | id, revision_id, runner, authorized_command, isolation_mode, start/end, outcome                 |
| TestCaseResult     | run_id, test_id, status, duration, log_ref, coverage_ref                                        |
| KnowledgeRecord    | id, workspace_id, kind, revision, content, evidence_ids, reviewer, freshness                    |
| AgentRun           | id, workflow_version, model_id nullable, state_ref, tool_audit, outcome                         |
| Job                | id, kind, idempotency_key, state, progress, attempt, error_code, timestamps                     |
| Permission         | id, workspace_id, action, target_scope, granted_by, expiry, revocation                          |

Graph labels: Workspace, Repo, Revision, File, Symbol, Component, Route, Middleware, Service, Model, Field, Table, Workflow, Integration, Test, Requirement, Feature, Commit, Decision, Incident. Edges: CONTAINS, IMPORTS, CALLS, HANDLES, USES, READS, WRITES, REFERENCES, EMITS, CONSUMES, TESTS, IMPLEMENTS, CHANGED_IN, OBSERVED_IN, SUPERSEDES. Unique composite workspace/id constraints; index symbols by name, routes by method/path, revisions by SHA. Keep source range and evidence on edges; queries parameterized, bounded depth and results; avoid unrestricted graph traversal. Version history via revision-scoped nodes/edges initially; benchmark storage, then consider deduplication/validity ranges. Idempotent upserts and deletion tombstones; graph write/outbox retry with version checks. No graph data returned across workspace boundary.

## Service interface conventions

All local RPC requests carry workspaceId and requestId; mutation requests have idempotency key where relevant. Typed results include schemaVersion, revisionId, status, data, warnings, coverage and evidenceIds. Errors: VALIDATION_ERROR, PERMISSION_DENIED, NOT_FOUND, UNSUPPORTED, STALE_REVISION, PROCESS_FAILED, RESOURCE_LIMIT, CANCELLED, SERVICE_UNAVAILABLE. Validate paths in main/engine (canonicalize, reject escapes and symlink traversal), not only renderer. Use paginated queries with bounded limits. Cancellation via job ID; logs redacted. WebSocket emits job.progress, index.updated, branch.observed, trace.completed, finding.created, test.completed. Reconnect via event cursor or reload snapshot.

Proposed endpoint groups (names subject to contract review):

- POST /workspaces, /workspaces/:id/roots, /index-jobs; GET /jobs/:id; POST /jobs/:id/cancel.
- GET /graph/nodes/:id, /graph/neighbors, /architecture, /search; POST /impact/query.
- POST /git/fetch (consent), GET /git/refs, /git/observations, /git/diff, /git/release-gap.
- POST /runtime/sessions, /runtime/sessions/:id/stop; GET /traces, /traces/:id; POST /debug/attach, /debug/command; GET /debug/snapshots.
- POST /api/requests/execute, GET /api/catalogue; GET /database/schema; POST /database/query (read-only credential and explicit consent).
- POST /tickets, /tickets/:id/proposals, /proposals/:id/approve; POST /simulations; GET /findings.
- POST /test-runs; GET /test-runs/:id; POST /reports; GET /knowledge; POST /knowledge/confirm.
- POST /ai/workflows/run (optional), /ai/workflows/:id/approve; GET /ai/models, /ai/evaluations.

## Indexing and automatic learning

Discovery reads recognized manifests, lockfiles, routing config, Docker Compose, tests and workflow JSON. Exclude .git internals from general parser, node_modules, generated outputs, dumps and secrets. Never execute code during scan. Tree-sitter syntax parsing plus TypeScript Compiler API symbol resolution; Vue SFC parser and framework adapters. Extract route prefix/mounting, middleware order, handler references, model schemas and static references. Dynamic routes/calls unresolved are explicitly tracked. Use content hashes, debounce, incremental dependency invalidation, queue bounded work, handle deletion/rename. Evidence is tied to source revision. No LLM needed. Runtime observations add separate edges; contradictions retained as evidence, not silently overwritten. Human confirmation records reviewer and scope. Scan coverage includes files eligible/parsed/skipped/error and adapter support.

Adapter contract: detect(manifest) -> support; discover(root, readOnlyFS) -> entities; analyze(file, symbolResolver) -> facts/edges/limitations; invalidate(changes) -> affected keys; runtimeConfig() -> supported instrumentation instructions; version and capability list. Initial Express/Vue/Mongoose/Git/n8n; later NestJS, React, PostgreSQL/Prisma, FastAPI. Runtime Node first; do not claim arbitrary language tracing. Test fixture per framework pattern, including unsupported dynamic case.

## Runtime tracing and debugger

Use OpenTelemetry HTTP/Express and supported DB driver instrumentations in a launched development process or explicit attach. Local OTLP receiver bound to loopback, authenticated/session-scoped where supported. Auto-instrumentation requires correct loader order and library compatibility. Correlate frontend/backend through propagated trace context when enabled; AsyncLocalStorage for supported async paths. Mongo command monitoring only in opted-in processes; redact filters, values and credentials before storage. n8n requires authorized workflow execution evidence; static JSON alone does not prove runtime path. Collect start/end, parent span, status, exception and source locator where available. Multiple concurrent spans form tree/DAG, not a fabricated linear chain. Track missing spans and clock skew. Snapshot source digest so line navigation stays correct after edits.

V8 Inspector debugger binds localhost only; explicit session launch/attach, approved breakpoints, stepping, paused scope read. Never evaluate arbitrary expressions by default; avoid getter execution and side effects; bound object depth and size. Exception stack shows thrown location, not necessarily root cause. Deep mode records selected line/function snapshots with limits and consent; ordinary traces do not have per-line data. Snapshot history is inspection, not undo or arbitrary reverse execution. Source maps must match revision; otherwise show generated location and stale warning. Always stop recording and detach on close/cancel; never leave debug port exposed.

Request record: method, normalized route, safe request metadata, status, duration, trace correlation, source revision, capture level. Payloads off by default or allowlisted and size-limited; raw Authorization/Cookie/password/token values never persisted. Replay of requests that can mutate state requires explicit approval and isolated test targets. No automatic production replay.

## Git algorithm

Detect repo with git rev-parse, use argv arrays (no shell interpolation), disable external diff/textconv and unsafe hooks in analysis; sanitize output. Local-only mode reads refs with no network. User-approved fetch uses existing Git credential flow; no token extraction. Read selected refs with for-each-ref; store old and new SHA atomically only on successful observation. Compare old..new via rev-list for new reachable commits, tree diff for net changes, merge-base for divergence, patch-id for probable equivalent patches. Branch rewrite/deletion labeled separately; preserve prior snapshot and do not pretend linear history. Show since-last-observed separately from author/commit timestamps and local calendar-day filters. A failed fetch retains previous state and shows stale. Never change working tree, stash, checkout, merge, push, or fetch automatically without permission. Optional simulation uses disposable clone/worktree after consent and cleanup; worktree is not a security sandbox. Detect overlaps using graph dependencies and changed symbols; potential conflict != confirmed conflict. Release status inferred from code/commits, not proof of deployment.

### Branch-aware project workspace

The canonical project context stores `projectId`, `worktreeId`, `branchRef`, `commitSha`,
`workingTreeRevision` and authorization scope as separate fields. `commitSha` alone is insufficient
when the worktree is dirty. Branch and worktree selectors are projections of validated local refs;
they do not grant checkout or execution authority. A separate worktree folder requires an independent
native folder authorization. Dirty/untracked files, detached HEAD, conflicts, missing refs, rewritten
branches and external branch changes are explicit states.

Any source-revision transition invalidates analysis snapshots, graph projections, Inspector selections
and pending jobs unless the result carries the same validated project/worktree/revision identity.
Incremental knowledge reuse requires content/revision validation and preserves prior snapshots for
comparison. External branch changes observed through a watcher, IDE or Terminal do not imply a server
restart or deployment parity. The implementation must never auto-checkout, stash, reset, merge, push,
fetch, discard, or execute project code. All branch-changing operations, if implemented in the planned
Git phase, require explicit authorization, argv-only native invocation, bounded output, cancellation,
redaction and audit evidence.

### API Workbench boundary

Static route discovery produces a provenance-bearing request template: route identity, source revision,
method/path, supported parameter candidates, schema/validator facts, required/optional/unknown
classification, limitations and evidence IDs. Observed `req.query`, `req.params` or `req.body` fields
are not automatically required. A request execution job is a separate explicitly authorized capability
with target profile, credential reference, network policy, timeout, concurrency, payload and response
budgets, production safeguards, cancellation and redaction. No route is executed merely because it was
discovered.

Static predicted execution and actual runtime telemetry are distinct evidence types. Hosted targets
without compatible authorized instrumentation yield HTTP-level observations only. Source-line,
exception and database-operation mapping requires deployed/runtime source-revision compatibility;
otherwise the UI shows an unmapped or stale result. Credentials, Authorization/Cookie values, passwords,
tokens and sensitive response fields are redacted before storage or export. This specification is
architectural only in Task #021-R2; request execution, Git mutation and runtime instrumentation remain
planned work in their mapped modules and phases.

## Test and sandbox contract

Discover existing runner and command without executing. Show command, cwd, env allowlist, network and volume access. Approve execution; copy selected source into isolated workspace, no host secrets, no Docker socket, no production connection, restricted network, time/CPU/memory/output caps; fail closed when isolation unavailable for untrusted code. User may explicitly choose trusted local execution with risk notice. Record baseline then changed revision; identify new failures, existing failures and flaky candidates. Capture exit code, structured runner report, coverage and logs; missing result = blocked, not pass. No destructive commands or automatic production writes. Test impact via reverse dependency graph and coverage; fallback broader suite if uncertain. Generate declarative test cases only; external developer can supply scripts. Migrations use temporary databases, synthetic fixtures and explicit script review; never execute against production. UI previews use captured screenshots and local declarative components; actual implementation preview imports external patch in isolation. No generated production code.

## Vector/RAG and agents

Python vector lab: persist float32 vectors with stable IDs, metadata and tombstones; exact cosine/dot/L2 top-k, deterministic ties, reject invalid dimensions/NaN, define zero-vector handling. Atomic persistence and reopen tests; batch search and filters; compare against NumPy brute-force reference. Implement or study HNSW as later benchmark; do not claim production readiness. Qdrant adapter is production-oriented option; pgvector alternative, not mandatory simultaneous service. Embedding provider abstraction; local model selected with license/hardware checks; content hash cache keyed by model/version/chunk configuration. AST-aware symbol chunks, documentation chunks and safe metadata; source spans and revision preserved. No secrets in embeddings. Exact search remains available via FTS5. Hybrid rank fusion (e.g. RRF) combines keyword/vector candidates then bounded Neo4j expansion; deduplicate, enforce ACL, rerank optionally; context with citations and token budget. Evaluate recall@k, MRR, latency, stale results, citation correctness with curated queries; answer unsupported questions with explicit unknown.

LangGraph state: task_id, workspace_id, revision, user_intent, permissions, retrieved_evidence, candidate_findings, tool_results, approval_state, budget, errors, final_report. Nodes: classify → authorize → retrieve → deterministic tool(s) → optional specialist reasoning → verify evidence → human approval if execution/export → finalize. Conditional edges on coverage/errors; bounded iterations and concurrency; checkpoint by workspace/task; resume only if permissions/revision valid. Agent tools are typed narrow operations, no raw shell or unrestricted Cypher. Supervisor chooses relevant roles, not 25 model calls for every event. Without model, deterministic nodes and templates run; unstructured handoff interpretation and rich narrative may require manual input. Local models opt-in; external provider disabled by default. MCP exposes read-only search/graph/evidence resources; tool permissions and audit; A2A later optional. Prompt injection defense: treat source/ticket/tool content as untrusted, separate instructions from evidence, validate all tool arguments and restrict egress. LLM outputs never establish execution facts.

## Security and performance baseline

Threats: malicious project files, symlink escapes, poisoned dependencies, IPC injection, credentials in logs, hostile local clients, arbitrary test commands, exposed inspector ports, cross-workspace data leaks, prompt injection, malicious archives. Controls: least privilege, explicit folder grants, archive traversal and size checks, no execution during indexing, sanitized argv, IPC allowlist, secret filtering before indexing/telemetry/export, keychain references, loopback session auth, sandbox limits, opt-in network, separate workspaces, revocation, deletion of indexes/caches/exports under app control, audit. Exports preview redaction. Avoid capturing passwords or full payload by default; retention defaults proposed 7 days traces, 30 days logs, user-adjustable; metadata retained until workspace removal. Do not promise forensic secure erase on SSD/backups. Metrics CPU/RAM/disk, job queue and trace drops; pause file watcher on large changes, backpressure, lazy services, configurable caps. Offline means after installation and model downloads; no automatic remote fetch or model download in offline mode.

## Testing and operational quality

### Incremental knowledge update contract

Task #022 reuses the trusted descriptor-relative source acquisition and bounded parser worker. Its
session-scoped cache is keyed by workspace/project identity and stores only redacted parser facts,
content digests, parser version, policy fingerprint and the published snapshot identity. A digest match
permits reuse only after current content is acquired and validated; metadata alone is insufficient. A
complete structure scan may confirm removals, while a partial scan reports unknown files and retains the
previous publication as stale rather than presenting it as current. Publication is atomic, generation-safe
and authorization/revision checked. The explicit refresh action is the current update trigger; unrestricted
watchers are deferred. Cross-project relationships require independently authorized projects, explicit
package identity and unambiguous supported dependency evidence. No persistence migration, Git mutation,
network request or runtime tracing is part of this slice.

### Architecture Explorer documentation boundary

The Phase 3 Architecture Explorer is a planned projection over versioned evidence, not a new source
scanner. A one-click entry point navigates only after compatible authorized knowledge is available;
otherwise it presents stale, partial, unavailable or not-analyzed state and an explicit action. Projection
queries are bounded and progressively expanded. Every node/edge retains project, revision, provenance,
coverage and observed/inferred/unresolved status. A table view is an accessibility alternative. Export is
of the selected filtered view and preserves redaction and evidence metadata. Runtime observations, Git
branch operations, graph persistence and future API/debug/change-impact integrations remain separately
authorized by later phases.

Unit: parser, resolver, graph queries, diff logic, vector math, redaction. Integration: Neo4j transactions, SQLite migration, Qdrant adapter, actual Git fixture, local Express/Mongoose trace, debugger snapshots, runner. E2E: folder wizard, API trace, branch dashboard, preview, report export. Security: traversal, malicious archive, shell metacharacters, secret leakage, IPC authorization, cross-workspace queries, trace caps and sandbox network. Performance: reference repo and machine recorded, cold/warm indexing, incremental update, query p50/p95, trace overhead, memory and disk. CI uses synthetic projects, no company code; run lint/typecheck/unit/integration and targeted E2E; dependency/license scan. Packaging tests for supported OS; macOS first proposed. Collect actual test evidence before marking VERIFIED. Recovery: interrupted job resume/retry, graph/vector rebuild from source, DB migration recovery, graceful shutdown and diagnostic export redacted.
