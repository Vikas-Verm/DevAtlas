# Module implementation specifications

Each module below supplements its numbered requirements in FEATURE_CATALOGUE.md. Gates are minimum module-level scenarios; implement per-ID tests during the relevant slice. Shared engineering/security contracts apply to all modules.

## 01 — Project connectivity and workspace

**Design:** Folder wizard, canonical root registry, grants and snapshot importer; optional provider adapters isolated from core.

**Acceptance gate:** Select two roots, reject symlink escape and malicious ZIP, restart and restore; disconnected root shows stale, not empty.

**Traceability:** 1.01–1.20. Priority P0; primary phase 1.

## 02 — Self-learning project intelligence

**Design:** Manifest detection and adapter pipeline, symbol resolver, parse diagnostics and incremental invalidation; record unsupported dynamic patterns.

**Acceptance gate:** Fixture Express route, Vue component and Mongoose field resolve with file/line; edit/delete invalidates only affected facts; no project execution during scan.

Task #022 evidence is session-scoped and bounded. Unchanged files are reused only after secure current
content acquisition and digest comparison; changed/new files are reparsed; complete scans may confirm
deletions; partial scans retain unknown status. Cross-project relationships require explicit package
identity and supported dependency evidence from independently active authorized projects. Automatic
watchers, persistent indexes, Git operations, network access and runtime execution are not implemented in
this slice.

**Traceability:** 2.01–2.28. Priority P0; primary phase 2.

## 03 — Digital twin and knowledge graph

**Design:** Revision-scoped Neo4j nodes/edges and evidence, transactional upsert and bounded graph traversal; graph rebuild job.

**Acceptance gate:** Index twice with no duplicates; query route-to-model path; deletion and revision comparison correct; cross-workspace query denied.

**Traceability:** 3.01–3.20. Priority P0; primary phase 3.

## 04 — Architecture visualization

**Design:** Cytoscape/Vue Flow/Mermaid views from graph projections, source navigator and export; observed and inferred links visibly distinct.

**Acceptance gate:** Open graph, select node and correct source version; filter and export same data; show unknown edge and accessible table alternative.

### Mandatory One-click Architecture Explorer clarification

This documentation-only clarification does not authorize graph storage, Neo4j, a new renderer, Git
operations or runtime instrumentation. Exact mappings are:

- 4.01–4.04 and 4.09: one-click connected-project entry with system, frontend, backend, repository and
  module-dependency projections, depending on Module 01 connectivity, 2.01–2.03, 2.24 and 3.11.
- 4.05–4.08, 4.14 and 4.17: API, function, database, event and lineage relationships from supported
  static evidence in 2.06–2.20, 2.24 and 3.03–3.06/3.11–3.13.
- 4.18–4.20: hierarchical drill-down, interactive nodes, zoom/pan, search/filter, expandable groups,
  accessible table alternative and contextual source Inspector.
- 4.21–4.22: authorized before/after comparison and architecture drift using 2.25–2.26 and 3.15–3.16.
- 4.24: filtered diagram/report export with matching revision, provenance, coverage and redaction.

The planned View Architecture action never implies source authorization. Current, stale, unavailable and
partial states require an explicit authorized Analyze/Refresh action. Observed, inferred, unresolved and
runtime-observed facts are distinct; static predictions are not traces. Integrations with Modules 09–11,
15 and change-impact requirements remain planned. Requirements 4.10, 4.12–4.16 and 4.23 remain preserved
and planned.

**Traceability:** 4.01–4.24. Priority P1; primary phase 3.

## 05 — Universal search and RAG

**Design:** FTS5 lexical search first; optional local embedding and graph retrieval; rank, filter and cite evidence.

**Acceptance gate:** Find exact symbol without model; semantic retrieval fixture with local embeddings; no results from ungranted roots; stale revision warning.

**Traceability:** 5.01–5.26. Priority P0; primary phase 10.

## 06 — Daily workspace

**Design:** Dashboard aggregates observed changes, active task, findings and test state; session bookmarks and journal.

**Acceptance gate:** Restart restores task and filters; missing service shows unknown; incoming ref change updates digest and alert; no monitoring without consent.

**Traceability:** 6.01–6.20. Priority P0; primary phase 4.

## 07 — Project command center

**Design:** Discover commands from manifests, approved process launch and stop, health/port checks; terminal output redacted.

**Acceptance gate:** Start/stop synthetic service, show port collision and missing config names (not values); deny unapproved command; clean child processes.

**Traceability:** 7.01–7.21. Priority P1; primary phase 7.

## 08 — Live code guardian

**Design:** Debounced watcher, semantic diffs, graph dependency traversal and rules; alert deduplication.

**Acceptance gate:** Edit shared function triggers correct caller/test candidate; revert clears stale warning; excluded file ignored; unknown dynamic caller disclosed.

**Traceability:** 8.01–8.20. Priority P0; primary phase 8.

## 09 — Live API execution visualizer

**Design:** OTLP trace receiver, HTTP/Express and DB spans, trace tree/waterfall, payload capture policy.

**Acceptance gate:** Send success and failing request from curl, observe status and stack; correlate DB span; concurrent requests remain distinct; no raw token in storage.

**Traceability:** 9.01–9.27. Priority P0; primary phase 5.

## 10 — Line-by-line visual debugger

**Design:** Inspector session manager, breakpoint controls, read-only source viewer, bounded recorded snapshots and source maps.

**Acceptance gate:** Set breakpoint, step through variable update, observe exception line; previous captured snapshot correct; unrecorded value unavailable; detach closes debug port.

**Traceability:** 10.01–10.25. Priority P0; primary phase 6.

## 11 — Universal debugging studio

**Design:** Correlate stack, trace, logs, Git and DB metrics; deterministic rule findings plus optional reasoning.

**Acceptance gate:** Known null failure maps to actual line; report reproduction; slow query identified from timing; suspected cause not presented as confirmed.

**Traceability:** 11.01–11.24. Priority P0; primary phase 6.

## 12 — Smart browser companion

**Design:** Browser extension/devtools bridge with explicit localhost permissions and source-map/framework hooks.

**Acceptance gate:** Click demo Vue component, map to source where supported, correlate API call; no collection from unrelated sites; missing source map labeled.

**Traceability:** 12.01–12.20. Priority P1; primary phase 7.

## 13 — Local Git intelligence

**Design:** Native Git ref reader, snapshot store, fetch policy, diffs and patch equivalence; no provider credentials copied. A project identity, authorized worktree, branch, commit and actual working-tree revision are distinct. The workspace supports one connected Git project with explicitly authorized branch context, cached remote refs, dirty/untracked protection, detached HEAD and conflict states, external branch-change detection, revision-aware invalidation and optional independently authorized worktrees.

**Acceptance gate:** Local bare remote advances dev; fetch updates remote refs without working-tree changes; stage/master remain distinguishable; failed fetch and force-push handled. A dirty or untracked worktree is protected; no automatic checkout, stash, reset, merge, push, fetch or code execution occurs. External branch changes invalidate stale analysis, graph knowledge, Inspector selections and pending results. Cached knowledge is reused only after revision validation. A branch switch is never treated as proof of server restart or deployment parity.

**Traceability:** 13.01–13.35. Priority P0; primary phase 4.

## 14 — Release branch intelligence

**Design:** Commit reachability, patch-id and ticket mapping across repos; branch release gap with evidence.

**Acceptance gate:** Fixture feature in dev/stage not master; equivalent cherry-pick recognized; hotfix missing dev flagged; never claim deployment from branch alone.

**Traceability:** 14.01–14.16. Priority P0; primary phase 4.

## 15 — API workbench

**Design:** A project-aware Postman-like workbench whose catalogue is derived from authorized static route evidence. It provides searchable routes, method/URL construction, supported path/query/body/header discovery with provenance and limitations, schema/validator-backed required/optional/unknown classification, manual field editing, JSON and supported body formats, authentication references, local/development/QA/staging/production profiles, collections, history, cURL import/export and OpenAPI integration. Later bounded capabilities include local/hosted execution, response status/body/headers/timing, mocks, response comparison, performance tests, regression assertions, execution-flow visualization, function-level debugging, source/exception mapping, database-operation tracing, test discovery and change impact.

**Acceptance gate:** With explicit execution authorization and target validation, send a bounded local request, view response and HTTP timing, and correlate a compatible trace; detect a removed required contract field; redact secret headers; require permission for external/hosted targets. Static predictions and runtime telemetry are separate. Unsupported or uninstrumented hosted APIs show HTTP-level observations only. No discovered route runs automatically, production targets require safeguards, credentials are never exposed, and source mapping requires deployed/runtime revision compatibility. Planned only; no API execution, runtime instrumentation or network capability is implemented in Task #021-R2.

**Traceability:** 15.01–15.26. Priority P0; primary phase 7.

## 16 — Database workbench

**Design:** Read-only connection profile, schema introspection, query explain and code-field mapping.

**Acceptance gate:** Connect demo Mongo/Postgres using least privilege; find field usages; deny write and unsafe query; distinguish runtime schema from code model.

**Traceability:** 16.01–16.25. Priority P0; primary phase 7.

## 17 — Handoff analyzer

**Design:** Versioned ticket import and structured requirement editor; local extraction, optional model, explicit ambiguity review.

**Acceptance gate:** Import text and document; manually confirm ambiguous acceptance criteria; changed requirement marks approval stale; no invented requirements presented as fact.

**Traceability:** 17.01–17.29. Priority P1; primary phase 13.

## 18 — Change impact analysis

**Design:** Graph traversal over baseline and proposed structured changes; rank direct/indirect risks, test candidates and evidence.

**Acceptance gate:** Rename field scenario lists known API/model/consumer dependencies; unresolved dynamic references flagged; no original file modification.

**Traceability:** 18.01–18.27. Priority P0; primary phase 13.

## 19 — Full-stack feature preview studio

**Design:** Declarative proposal schema and local preview renderer; baseline capture and implemented evidence; color plus labels for add/edit/remove.

**Acceptance gate:** Demo form replaces legacy field with two mandatory fields; click through states; compare API/schema/flow; approval binds version; no generated application source.

**Traceability:** 19.01–19.30. Priority P1; primary phase 14.

## 20 — What-if simulator and sandbox

**Design:** Isolated patch import and what-if graph overlay, test DB and mocks; compare runs.

**Acceptance gate:** Simulate API deletion without writing source; import external patch in sandbox; network denied; compare A/B outputs; clean up resources.

**Traceability:** 20.01–20.20. Priority P1; primary phase 14.

## 21 — Database migration intelligence

**Design:** Schema diff and reviewed migration scripts executed only against isolated data; before/after and rollback report.

**Acceptance gate:** Synthetic valid/orphan/null records; count outcomes; failure preserves production untouched; rollback test documented; unknown migration compatibility flagged.

**Traceability:** 21.01–21.16. Priority P1; primary phase 14.

## 22 — Implementation planning and agent collaboration

**Design:** Ordered plan and external context package; read-only MCP tools, manual exports, supported agent interfaces.

**Acceptance gate:** Generate file-linked plan; redaction preview excludes secret; agent can query evidence but cannot write monitored files; no required paid provider.

**Traceability:** 22.01–22.18. Priority P1; primary phase 13.

## 23 — Testing and QA workbench

**Design:** Runner adapters and approved isolated execution; test matrix, coverage, trace and artifacts.

**Acceptance gate:** Run passing/failing/skipped tests; baseline comparison; timeout blocked; logs and reproduction retained; no false pass for missing results.

**Traceability:** 23.01–23.35. Priority P0; primary phase 8.

## 24 — Automatic regression shield

**Design:** Change-to-test graph and coverage selection, baseline diff and notification policy.

**Acceptance gate:** Change known dependency selects associated test; failure produces evidence; uncertain coverage prompts broader suite; unrun test stays unverified.

**Traceability:** 24.01–24.15. Priority P0; primary phase 8.

## 25 — AI agent supervisor

**Design:** Review human/agent diff against scope, conventions, requirements and actual test evidence.

**Acceptance gate:** External patch removes validation and edits unrelated file; show findings and relevant test; cannot infer authoring agent without provenance; never auto-fix.

**Traceability:** 25.01–25.15. Priority P0; primary phase 8.

## 26 — Bug and incident intelligence

**Design:** Finding lifecycle, incident record, fingerprint dedup and historical evidence search.

**Acceptance gate:** Store failure with actual/expected, steps and location; repeated fingerprint links incident; resolve only after evidence; redact exports.

**Traceability:** 26.01–26.20. Priority P1; primary phase 8.

## 27 — Definition of done and release verification

**Design:** Versioned policy checklist and evidence gates; approval and release report.

**Acceptance gate:** Required migration test missing blocks readiness; passing evidence from different revision rejected; approval logged; no auto-deploy.

**Traceability:** 27.01–27.17. Priority P1; primary phase 8.

## 28 — Living project knowledge

**Design:** Versioned knowledge records, citations, reviewer, freshness and decision history.

**Acceptance gate:** Confirm decision, modify dependent symbol, mark record stale; retain historical decision; search authorized scope.

**Traceability:** 28.01–28.19. Priority P1; primary phase 15.

## 29 — Documentation studio

**Design:** Template report builder and optional narrative layer; export Markdown/HTML/PDF/DOCX and review.

**Acceptance gate:** Generate docs from demo graph and tests; source refs present; no fabricated rationale; redact and preview output; export formats open correctly.

**Traceability:** 29.01–29.23. Priority P1; primary phase 15.

## 30 — Developer onboarding

**Design:** Role-based project tour from graph, setup instructions, confirmed glossary and exercises.

**Acceptance gate:** New backend learner navigates route/model flow, completes quiz and tracks progress; unknown business rationale labeled.

**Traceability:** 30.01–30.18. Priority P2; primary phase 15.

## 31 — Project takeover

**Design:** Read-only takeover scan, architecture reconstruction, setup and risk inventory, baseline tests with consent.

**Acceptance gate:** Undocumented demo project yields setup commands and graph; missing dependencies/knowledge noted; no automatic install or execution.

**Traceability:** 31.01–31.13. Priority P2; primary phase 15.

## 32 — Employee handover and continuity

**Design:** Identity/period-filtered contributions, confirmed responsibility records, handover and successor checklist.

**Acceptance gate:** Generate selected employee/time range report, pending tasks and KT signoff; exclude unrelated identity and secrets; incomplete ticket data disclosed.

**Traceability:** 32.01–32.27. Priority P2; primary phase 15.

## 33 — Engineering journal and career reports

**Design:** Opt-in personal work journal linked to actual evidence, editable sanitized career reports.

**Acceptance gate:** Generate weekly report from confirmed entries; no made-up accomplishments; employer-sensitive content blocked from personal export by default.

**Traceability:** 33.01–33.14. Priority P1; primary phase 15.

## 34 — Engineering time machine

**Design:** Revision pointers and history projections; compare two versions of graph/contract/test/decision data.

**Acceptance gate:** Open older commit, view corresponding source/schema; compare trace results only where recorded; no invented history.

**Traceability:** 34.01–34.14. Priority P1; primary phase 4.

## 35 — Engineering health and governance

**Design:** Rule-based metrics with definitions, project risk and coverage views; ownership as heuristic, not employee score.

**Acceptance gate:** Detect cycle and complexity fixture, show calculation; missing metrics unknown; no individual productivity rankings.

**Traceability:** 35.01–35.20. Priority P2; primary phase 16.

## 36 — Security privacy and compliance

**Design:** Cross-cutting policy engine, grants, redaction, isolation, storage and audit; deny by default.

**Acceptance gate:** Traversal, archive, IPC, secret, cross-workspace, unauthorized command and network tests fail closed; revocation and deletion verified.

**Traceability:** 36.01–36.30. Priority P0; primary phase 1.

## 37 — Developer utilities hub

**Design:** Local utility panels with bounded parsing, safe rendering and no outbound traffic.

**Acceptance gate:** JSON diff, timestamp zone, JWT decode warning (not signature verification), regex timeout, invalid schema errors; payload stays local.

**Traceability:** 37.01–37.18. Priority P1; primary phase 7.

## 38 — Team collaboration and enterprise

**Design:** Optional later self-hosted team sync, tenant isolation, access policy, approvals and licensing.

**Acceptance gate:** Two users with separate roles see only authorized knowledge; revocation enforced; sync conflict resolved and audited; no mandatory cloud.

**Traceability:** 38.01–38.16. Priority P2; primary phase 17.

## 39 — Custom vector database and RAG

**Design:** NumPy vector lab, local embedding adapter, Qdrant/pgvector optional, retrieval evaluation and benchmark.

**Acceptance gate:** Exact top-k agrees with brute force, persistence and filters work, invalid dimensions rejected; compare Qdrant retrieval/latency on same dataset.

**Traceability:** 39.01–39.40. Priority P1; primary phase 9.

## 40 — Neo4j and GraphRAG

**Design:** Cypher learning exercises and graph query layer, temporal modeling and hybrid retrieval.

**Acceptance gate:** Write bounded parameterized traversals, cycle and shortest-path fixtures; graph backup/restore; graph/vector retrieval citations correct.

**Traceability:** 40.01–40.24. Priority P0; primary phase 3.

## 41 — LangGraph and agentic AI

**Design:** LangGraph state, routing, tool policies, checkpoints and human approval; deterministic fallback.

**Acceptance gate:** Pause and resume task, reject unauthorized tool, handle timeout, bounded retries; no-model path succeeds on structured task.

**Traceability:** 41.01–41.30. Priority P1; primary phase 11.

## 42 — Specialized multi-agent system

**Design:** Specialists as typed workers; supervisor selects only relevant roles; verification checks evidence independently.

**Acceptance gate:** Run Git+impact workflow and QA+verification workflow; malformed agent response rejected; conflicting findings surfaced; not all agents invoked.

**Traceability:** 42.01–42.25. Priority P1; primary phase 12.

## 43 — Local AI and model management

**Design:** Local model manager with opt-in download, provider abstraction, budgets and fallback.

**Acceptance gate:** No model installed: core runs; local model unavailable: explicit fallback; external provider disabled; no secret in logs; model/version tracked.

**Traceability:** 43.01–43.20. Priority P1; primary phase 11.

## 44 — LLMOps evaluation observability

**Design:** Local OpenTelemetry/Langfuse optional, evaluation harness, prompt/model versions and resource metrics.

**Acceptance gate:** Golden dataset produces retrieval/citation metrics; trace links to tool calls; compare two prompt versions; external egress disabled and logs redacted.

**Traceability:** 44.01–44.24. Priority P1; primary phase 16.

## 45 — Optional Jira Intelligence & Ticket Management

**Design:** An optional adapter boundary owns Jira transport and maps remote tickets into versioned local records. The core remains usable with manually entered tickets. Reads are the default; writes require explicit authorization, a preview, scoped permissions and an audit record. Secrets never live in project files or logs.

**Acceptance gate:** Contract tests use synthetic Jira responses to verify pagination, rate-limit retry/backoff, incremental cursoring, Cloud/Data Center capability flags, project scoping, cache freshness, offline behavior, redaction, mapping and write-preview denial. No real Jira connection is part of Phase 0.1.

**Traceability:** 45.01–45.32. Priority P1 proposed; primary phase 13 proposed.
