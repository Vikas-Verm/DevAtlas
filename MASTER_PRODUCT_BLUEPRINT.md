# DevAtlas AI — Master Product Blueprint

**Version:** 1.1 • **Status:** reconciled planning baseline; implementation not claimed • **Audience:** founder, developer, Codex and future engineering team

## 1. Mission and product boundaries

DevAtlas is a local-first software engineering intelligence workspace: understand software, observe execution, predict potential impacts, verify behavior and preserve knowledge. It is not a coding IDE or autonomous application-code generator. The user continues to write code in their preferred editor or external coding agent. Codex is a development tool for building DevAtlas, not a mandatory dependency of the delivered product.

The complete scope is defined by `docs/FEATURE_CATALOGUE.md` and `FEATURE_REGISTER.csv` (45 modules, 1,026 entries: 994 preserved V1.0 entries plus 32 Jira entries, including learning objectives and agent roles). Every ID stays stable. This is a multi-release roadmap, not a single MVP commitment. `docs/ENGINEERING_SPEC.md` defines the proposed architecture and contracts; `docs/MODULE_SPECIFICATIONS.md` provides module-specific implementation requirements and test gates; `docs/ROADMAP.md` defines staged delivery and learning. `AGENTS.md` defines how Codex works on this repository. Decisions that are not explicitly approved are proposed defaults, recorded in `docs/DECISIONS.md` and the ADRs.

### V1.1 reconciliation history

- Added Module 45, Optional Jira Intelligence & Ticket Management, with IDs 45.01–45.32. Jira is optional, read-only by default, privacy-preserving and proposed for Phase 13.
- Finalized the Obsidian Amber design system; earlier Atlas Midnight/navy/indigo/cyan directions are superseded.
- Reconciled the canonical document location to `docs/`; the original V1.0 text remains recoverable in `DevAtlas_Chat_Handover.md` appendices. No Git baseline was available in this working tree.
- Added Phase 0.1 audit, architecture, fixture, compatibility, design and validation artifacts. These are planning and documentation evidence, not product implementation.

### Non-negotiable requirements

- No automatic production application code generation, autocomplete, source edits, commits, merges, pushes, production migrations or deployment. Read-only analysis by default. Temporary prototypes are declarative UI simulations, not production code. Existing or externally produced code can be tested in an authorized isolated workspace.
- Local folders are primary. No mandatory GitHub/Bitbucket OAuth, paid API, cloud hosting or external transmission. Remote fetch is optional and uses existing authorized Git access. Organizational permission is still necessary.
- No-LLM mode must support discovery, graph exploration, exact search, Git reports, runtime tracing, test results, rule-based analysis and template reports. Optional local embeddings and LLMs improve semantic capabilities; label disabled features honestly.
- Keep Neo4j, a custom small vector engine, Qdrant, LangGraph and multi-agent workflows as learning and product objectives. Services start on demand. No paid provider required. Consumer ChatGPT/Gemini subscriptions are for interactive development and approved manual exports, not production API entitlement.
- Every finding must carry provenance, revision, analysis coverage and status. Never assert complete project understanding, guaranteed blast radius, or absence of all bugs.
- No employee surveillance or performance ranking. Work history uses authorized Git/tickets and employee-confirmed records. Never export proprietary information for personal career use without authorization.

## 2. Users, jobs and retention

Primary user: full-stack/backend developer maintaining existing Node/Express, Vue and MongoDB projects. Secondary: frontend, QA, tech lead, DevOps, PM/BA, support, engineering manager, freelancer and new joiner. Initial design partner cohort: 5–10 consenting developers using public/synthetic or authorized repositories. Validate willingness to return and pay; no pricing or market claims treated as established.

Daily loop: open workspace → view newly observed branch changes → restore current task → start authorized services → execute an API or test → inspect actual trace and captured variables → review changes and affected tests → verify results → save work journal. This loop does not depend on new tickets or employee transitions. Ticket loop: import requirements → resolve ambiguities → current/proposed views of UI, backend, schema and contracts → approve plan → implement externally → compare actual diff and behavior → test → export evidence. Continuity loop: capture decisions and work continuously → produce audience-specific docs → transfer responsibility and validate knowledge.

## 3. Product information architecture

Navigation: Workspace (dashboard, projects, command center, journal); Intelligence (digital twin, architecture, search, code guardian); Workbenches (API, execution visualizer, visual debugger, database, browser, Git, utilities); Planning (handoff, impact, preview, simulator, implementation plan); Quality (testing, regression, supervisor, bugs, release, security); Knowledge (memory, time machine, docs, onboarding, handover); AI Lab (vector engine, GraphRAG, agents, models, evaluation); Administration (teams, settings, privacy). Group advanced learning tools under AI Lab rather than cluttering the daily UI.

Every screen supports loading, empty, error, stale, permission-denied and unsupported states; keyboard navigation, searchable content, accessible contrast, no reliance on color alone. Use a shared workspace and revision selector. Graphs have a table alternative, expandable neighborhoods and source links. Each risk displays evidence and uncertainty; details distinguish source analysis from actual observations.

### Primary screens

1. Project wizard: choose folders, show detected stack, exclusions, repository roots and optional connections; preview exactly what is indexed; confirm. Start scan with progress/cancel/retry.
2. Dashboard: last successful synchronization, incoming commits, active task, trace failures, relevant unrun tests, service status. Each item opens the underlying record. No fabricated counters.
3. API execution: request list with status, duration, time, service; trace tree/waterfall; source pane; input/output snapshots; exception stack; data redaction state. Distinguish observed versus static candidate calls.
4. Debugger: attach/launch permission, breakpoints, call stack, variables, step controls; timeline of captured snapshots only. Repeated lines and async branches retain distinct event IDs. Uncaptured value = unavailable, not null.
5. Git intelligence: per repo/branch last observed SHA, change count, commit/file/function diff, ahead/behind, rewrite indicator; compare any two revisions, identify potential overlap with current work. Never checkout or merge current branch for monitoring.
6. Feature studio: Current / Proposed / Implemented tabs plus side-by-side; additions/modifications/removals for UI, backend, schema, API, permissions and workflow. Current evidence and proposed assumptions visually distinct. PM approval binds to proposal version.
7. Test center: discovered runner, selected tests, command preview, execution logs, coverage, failure trace, passed/failed/skipped/blocked/not-run. Show baseline failures separately from newly introduced failures.
8. Knowledge and handover: date range, confirmed employee identity and projects, contributions and unresolved gaps, editable review, export redacted artifact. No automatic personal disclosure.

### Branch-aware project workspace contract

The registered project, authorized worktree, Git branch, commit, and actual working-tree revision are
separate identities. A developer may connect a Git project once and select an explicitly authorized
branch or independent worktree without registering the same directory repeatedly. The workspace may
display the current branch, commit, local branches, cached remote references, dirty/untracked status,
detached HEAD, conflict state, revision-aware analysis, branch-specific API discovery, branch
comparison, incremental knowledge invalidation and regression-verification context. A commit is not a
complete source identity when uncommitted changes exist.

Branch changes observed from an IDE or Terminal are treated as external source-revision changes. They
invalidate stale analysis, graph knowledge, Inspector selections and pending results until the new
revision is validated. Cached knowledge is reusable only after revision and authorization checks. A
branch switch does not prove that a server restarted or that a deployment matches local source. DevAtlas
must not automatically checkout, stash, reset, merge, push, discard files, execute developer code or
fetch remote refs. Explicit Git management belongs to Module 13 and release comparisons to Module 14.
Optional worktrees require independent authorization and are not security sandboxes.

Traceability: Module 13 / feature IDs 13.01–13.35 and Module 14 / feature IDs 14.01–14.16. These are
existing planned IDs; this clarification adds no catalogue entries and does not mark them implemented.

### Intelligent API Workbench contract

The planned API Workbench is an integrated, project-aware Postman-like workbench, not an automatic
route executor. It will combine static route discovery with a searchable catalogue, method/URL builder,
provenance-aware path/query/body/header field suggestions, schema-backed required/optional/unknown
classification, manual field editing, supported JSON bodies, authentication references, environment
profiles and saved collections/history. Static predictions remain visibly separate from runtime
observations.

With explicit request-execution authorization and target validation, the workbench may later provide
bounded local or hosted requests, response status/body/headers/timing, cURL import/export, OpenAPI
integration, mocking, response comparison, performance tests, regression assertions, execution-flow
visualization, function debugging, source/exception mapping, database-operation tracing, relevant test
discovery and change-impact links. It must verify deployed/runtime revision compatibility before source
mapping and must provide HTTP-level observations only when compatible instrumentation is unavailable.
There is no automatic execution of discovered routes. Credentials are protected and redacted; production
targets require safeguards, bounded budgets and explicit approval. This contract maps to Module 15 /
feature IDs 15.01–15.26 and remains planned.

## 4. Product success and release gates

### Incremental knowledge updates

The approved 2.24–2.26 slice uses bounded session knowledge over the existing trusted source boundary.
It reports acquired, reused, reparsed, added, changed, confirmed removed and unknown facts with precise
limits. Complete scans can publish confirmed deletion; incomplete scans cannot. Explicit authorized refresh
is supported, while automatic filesystem monitoring remains deferred. Cross-project evidence is published
only for independently authorized projects with explicit package identity and an unambiguous supported
dependency match. Cached facts are invalidated by project/revision/policy/parser incompatibility, grant
revocation or source identity change. Git operations, network access and persistent indexing remain outside
this task.

### One-click Architecture Explorer clarification

The planned Module 04 experience includes a prominent View Architecture action for a connected project.
The action navigates to a project-aware overview when compatible authorized knowledge exists; it never
implicitly authorizes source access. The documented projections map exactly to 4.01–4.04/4.09 (system,
frontend, backend, repository and module views), 4.05–4.08/4.14/4.17 (API, function, database, event and
lineage relationships), 4.18–4.20 (drill-down, interactive nodes, zoom/pan, grouping, search/filter and
accessible Inspector/table), 4.21–4.22 (before/after and drift) and 4.24 (redacted filtered export).
Partial, stale, unresolved and unsupported knowledge is shown honestly. Missing edges do not establish
absence, static predictions are not runtime traces, and branch identity is not working-tree revision.
Modules 09–11, 15 and change-impact integrations remain future dependencies; this clarification does not
authorize a graph visualizer, Neo4j, Git operations or runtime instrumentation.

Proposed pilot targets (not validated): first useful deterministic finding within 5 minutes on a reference repository; no paid API calls in core flows; no unexpected external traffic; median incremental update under 2 seconds for a small edit on a documented reference machine; at least 90% precision on curated supported route extraction fixtures; all confirmed bug reports have reproducible evidence; at least 3 of 5 pilot developers choose to return weekly. Track actual results and revise. Record hardware, sample sizes and fixtures with metrics. No artificial confidence score or green status for untested work.

MVP vertical slice: local folder → Express route extraction → Neo4j graph → two local API traces (success/failure) → exact stack/source location → local Git diff → execute existing test → evidence report, entirely without paid APIs. Add Vue/Mongoose adapters, deeper debugger, daily workbench and regression workflows before expanding language support. Feature register remains full backlog.

## 5. Budget and distribution

Additional mandatory API/hosting target: INR 0/month for local development. Optional models require hardware/storage and installation downloads. Neo4j Community, Qdrant, SQLite, Python/NumPy, local embedding models and LangGraph are proposed local choices; review exact versions and license obligations (especially commercial distribution, model licenses, desktop packaging and Docker licensing). No paid API keys required in tests. Do not assume subscriptions can be scripted. No mandatory server infrastructure. Hardware benchmark before launching all services together; lightweight mode disables local LLM/vector services. Packaging/signing, hardware, electricity and future commercial hosting not guaranteed free.

## 6. Acceptance, evidence and change control

A feature is DONE only when its ID maps to implemented code, an acceptance test or justified manual verification, a recorded result, documented limitations, and review. Use PLANNED, IN_PROGRESS, BLOCKED, IMPLEMENTED_UNVERIFIED, VERIFIED, DEFERRED. No hidden deletion of scope. Record deviations in decisions and update the register only with explicit rationale. Product claims reflect actual supported frameworks. Security gates apply from day one, not only at the hardening phase.

## 7. Reading order for Codex

Read AGENTS.md, this document, engineering spec, module specifications, roadmap and relevant feature IDs. Start from phase 0, then one small vertical slice. Never attempt the complete catalogue in one generation. Preserve user learning: explain concepts, design alternatives, expected tests and review exercises before implementation; provide code walkthrough after each slice. See START_WITH_CODEX.md for the initial prompt.
