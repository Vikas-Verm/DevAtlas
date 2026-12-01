# Low-level design

Status: Phase 0.3 specification; proposed implementation contracts, not runtime code. Logical boundaries remain inside the future modular core rather than becoming one service per product module.

| Boundary | Responsibilities | Inputs → outputs | Owns | Dependencies / prohibited dependencies | Errors/security | Planned tests / IDs |
|---|---|---|---|---|---|---|
| Desktop shell | Window lifecycle, renderer loading | UI lifecycle → window state | Window session | Preload; no project reads | Fail closed on unsafe origin | startup; 36.x |
| Workspace management | Select/list/revoke workspace | user intent → descriptors | Workspace descriptor | Permissions; no raw OS APIs in renderer | scope and stale grant checks | grant lifecycle; 1.01, 1.13 |
| Permission management | Capabilities and revocation | request → decision | Folder grants | Canonical path service; no implicit trust | deny by default | path/capability tests; 1.17, 36.03 |
| Filesystem access | Canonical read-only file operations | scoped path → metadata/content | Source roots | Permission service; no unrestricted paths | traversal/symlink/TOCTOU defense | allow/reject paths; 1.18 |
| Project discovery | Detect stack and roots | folder snapshot → facts | Discovery facts | Filesystem; no AI requirement | unsupported state | synthetic discovery; 2.01–2.03 |
| Repository observations | Capture repo state | Git/filesystem → observation | Observation record | Git adapter; no checkout | missing/detached/dirty states | Git fixtures; 13.x |
| Static analysis | Parse and normalize facts | source snapshot → facts | Analysis facts | AST adapters; no runtime claims | coverage/unsupported labels | golden AST; 2.04–2.08 |
| AST parsing | Framework-specific extraction | file → symbols/routes | Parser output | Tree-sitter/TS later; no network | bounded input | route fixtures; 2.11–2.12 |
| Indexing | Schedule incremental analysis | snapshot → job/projections | Index checkpoint | Jobs/storage; no direct UI | idempotent retry | checkpoint tests; 2.25 |
| Git intelligence | Revisions/diffs/branches | repo scope → facts | Git observation | Native Git CLI; no push by product | credential/redaction controls | local Git fixture; 13.x |
| Runtime tracing | Ingest approved traces | spans → observations | Trace metadata | approved loader; no secret persistence | size/redaction limits | trace contract; 9.x |
| Test execution | Plan/run authorized tests | request → results | Test result | command policy; no arbitrary shell | approval/timeout | runner contract; 23.x |
| Evidence management | Store provenance/state | producers → evidence | Evidence records | SQLite; no unsupported promotion | immutable history/stale | transition tests; 3.19, 26.x |
| Search | FTS and later retrieval | query → cited results | query metadata | FTS/vector adapters | scope enforcement | retrieval contract; 5.x |
| Jobs/workflows | State, cancellation, retry | job request → events | Job/event records | SQLite; no unbounded loops | legal transitions | state tests; 7.x |
| Canonical storage | Transactions/migrations | records → SQLite | canonical data | SQLite driver; no secrets | FK/WAL/backup | SQL validation; 36.x |
| Graph projection | Revision-aware graph writes | outbox → Neo4j | graph checkpoint | Neo4j adapter; no AI facts | stale/rebuild | Cypher review; 3.x, 40.x |
| Vector projection | Chunks/embeddings/index | outbox → vector store | vector checkpoint | NumPy/Qdrant later | dimensions/scope | dimension tests; 39.x |
| Optional AI service | Retrieval/reasoning contracts | redacted context → inference | model metadata | local provider; no mandatory network | citation/approval | fallback tests; 41–44.x |
| Jira integration | Manual/Cloud/DC adapters | scoped ticket → local snapshot | ticket cache/audit | credential provider; no SDK now | read-only/write approval | synthetic adapter; 17.02, 45.x |
| Observability | Redacted logs/health | component events → diagnostics | health records | local exporters; no default egress | secret filtering | redaction tests; 44.x |
| Configuration | Validate profiles/policy | config → effective policy | local settings | schema package; no secrets in files | invalid config rejected | config tests; 7.16 |

Dependency direction is inward: adapters implement contracts owned by the core; UI depends on preload contracts; projections depend on canonical records; AI depends on approved redacted evidence. No boundary can elevate an inferred result to observed evidence.
## Phase 0.4 executable boundary

The first implementation contains pure contract validation, configuration, permission/path policy, job/evidence/projection invariants and a secure desktop boundary. Filesystem realpath checks, persistence, workers, graph/vector adapters and AI remain deferred. This preserves the distinction between reusable foundation implementation and complete product features.
