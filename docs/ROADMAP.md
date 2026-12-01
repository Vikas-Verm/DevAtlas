# Incremental delivery and learning roadmap

Version 1.1 reconciliation note: scope is 45 modules and 1,026 entries. Jira Module 45 is proposed for Phase 13; it does not change the S00–S07 foundation sequence. Phase 0.1 is documentation, environment audit and reproducible validation only.

No fixed time promise. Each phase may contain many small slices; advance only after gate evidence. Priorities are proposed; foundational security is required from Phase 1. The primary phase in the register identifies the main delivery window, not the only phase in which a module is worked on.

| Phase | Deliverable and dependency | Learning exercise | Exit gate |
|---|---|---|---|
| 0 | Validate blueprint, ADRs, machine, licenses, repo scaffold and fixtures | Draw process boundaries and explain why deterministic evidence precedes AI | Approved scope, reproducible fixture plan and CI commands |
| 1 | Electron shell, scoped IPC, SQLite migrations, workspace wizard, exclusions | Implement a validated IPC request and traversal test | Select/reopen synthetic folder; reject escape; no egress |
| 2 | Parser/Express adapter, TypeScript resolver, watcher and source index; then Vue/Mongoose/n8n | Parse AST and write a route extractor with unresolved dynamic example | Correct fixture extraction and incremental updates |
| 3 | Neo4j graph and architecture projection | Model nodes/edges, write Cypher traversal and constraints | Repeated indexing idempotent; correct route-to-model path |
| 4 | Local Git, ref snapshots, branch dashboard, time machine basics | Explain merge-base, patch-id, tree diff vs commit log | Synthetic remote update detected without checkout; offline mode |
| 5 | Local HTTP/DB tracing, execution viewer | Instrument Express; explain parent/child spans and async correlation | Success/failure traces from actual requests |
| 6 | Inspector and debugging studio | Step through failure, capture bounded snapshots; explain source maps | Exact exception line, captured variables, safe detach |
| 7 | API/database/browser workbenches, command center, utilities | Build local API client and explain read-only query safeguards | Daily workflow works on demo stack; no secret persistence |
| 8 | Test runner, regression shield, code guardian, agent supervisor and release gate | Test impact graph and baseline comparison | Existing tests execute with reliable pass/fail/blocked evidence |
| 9 | Custom persistent vector engine | Derive cosine and L2, implement top-k; benchmark exact vs ANN | Reference math tests, persistence, filters and benchmark report |
| 10 | Local embeddings, Qdrant, hybrid RAG, GraphRAG | Compare keyword/vector/hybrid retrieval and measure recall@k | Reproducible retrieval benchmark and cited source results |
| 11 | Local LLM abstraction, LangGraph deterministic and optional reasoning | Build state graph, conditional edges and checkpoint/resume | No-model fallback; model path with consent and bounded resources |
| 12 | Supervisor and specialized workers, MCP, optional A2A | Implement independent reviewer and permission-checked tool | Agent graph handles failure, approval and contradictory evidence |
| 13 | Handoff, requirement traceability, impact and planning | Model versioned requirements; graph blast radius | Ticket yields evidence-backed plan, unknowns and test candidates |
| 14 | Full-stack preview, simulator and migration dry run | Declarative UI state and schema diff; isolate external patch | Current/proposed/implemented views; synthetic migration safe |
| 15 | Documentation, journal, onboarding, takeover and handover | Build grounded report and design knowledge freshness rules | Role-specific docs and period-filtered handover with review |
| 16 | LLMOps, performance, security audit, governance | Build golden dataset and compare prompt/retrieval versions | Measured results, security regression suite, pilot review |
| 17 | Packaging, updates, optional team/self-hosted and enterprise | Threat model sync and tenant authorization | Install/uninstall tested; licenses reviewed; no mandatory paid services |

## First vertical slice (detailed backlog)
- S00: inspect machine and repo; select versions and record ADR; create monorepo skeleton only. Verify formatting/typecheck/test scripts work. No app claims.
- S01: synthetic Express demo with GET /health, PATCH /users/:id, deliberately failing audit lookup and tests; fake data only. Record expected execution and failure line. This fixture is authored for DevAtlas development, not user production code generation.
- S02: workspace selection, scoped canonical root read and exclusion tests (1.01, 1.17, 1.18, 36.03). Reject traversal; persist workspace.
- S03: scan package.json and parse route AST, output structured source facts (2.01–2.06, 2.11). Test mounted prefixes, multiple handlers and unsupported dynamic paths.
- S04: graph adapter and bounded query, then UI graph (3.01–3.05, 4.18–4.19). Use local Neo4j profile, fail clearly when service down.
- S05: bare Git fixture with dev/stage/master and snapshots (13.01–13.15). Preserve worktree; no external network.
- S06: launch demo with approved tracing loader; capture two requests and exception stack, render tree and source location (9.01–9.19). Test no tokens persisted and correct trace IDs.
- S07: run existing fixture tests, show actual outputs and export evidence report (23.08, 23.28, 23.35). End-to-end demo without model or paid keys.

## Learning rhythm for each slice
Before coding: explain the underlying CS/AI concept, tradeoffs, data structures, API contracts and threat model. Ask one short comprehension question or offer a self-check. During: implement small understandable units, test failure cases, review code together. After: record architecture decision, actual test results, one coding exercise, five quiz questions with answers separate, and next topic. At phase end: demonstrate a working feature and complete a practical assessment (explain architecture, debug intentional failure, extend adapter, write tests). The owner can choose guided mode or faster implementation mode, but never bypass verification.

## Release planning
Alpha = local daily developer slice, not all P0 entries. Beta = stable Node/Vue/Mongoose workflows, code guardian and regression. Later releases = optional AI lab, ticket studio, knowledge continuity and enterprise. Track retention weekly and prioritize actual repeated workflows. No feature deleted because deferred. Every release lists supported frameworks, known limitations, security model, setup steps and actual verification results.
