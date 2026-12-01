# Phase 0.3 low-level design learning guide

## Twenty-five-topic coverage matrix

| # | Topic | DevAtlas-specific learning objective and example |
|---:|---|---|
| 1 | High-level versus low-level design | HLD sets bounded contexts and trust boundaries; LLD fixes fields, transitions and validation for a `JobRequest`. |
| 2 | Data contracts | JSON contracts are the shared promises between renderer, core and adapters. |
| 3 | JSON Schema | Draft 2020-12 describes shapes and constraints; it does not grant permission. |
| 4 | Schema validation versus authorization | A valid `SourceLocation` can still be denied when its folder grant is revoked. |
| 5 | UUIDs and content-addressed identities | UUIDs identify logical workspaces/evidence; content hashes identify exact bytes and revisions. |
| 6 | Git revisions and working-tree snapshots | A commit is not a dirty working tree; `SourceSnapshot` records both revision reference and observed state. |
| 7 | Database normalization | Separate workspace, project, repository and grant tables prevent repeated contradictory facts. |
| 8 | Primary and foreign keys | IDs identify rows; foreign keys reject orphan projects, jobs and evidence. |
| 9 | Database indexes | Scoped indexes make project/revision lookups predictable without weakening tenant boundaries. |
| 10 | Transactions | A canonical mutation and its pending projection event commit atomically. |
| 11 | SQLite WAL | WAL supports readers during writes, with explicit tradeoffs around checkpointing and disk usage. |
| 12 | Schema migrations | Versioned migrations evolve SQLite deliberately; rollback and backup policy remain release decisions. |
| 13 | State machines | Job cancellation is observable through legal `RUNNING → CANCELLING → CANCELLED` transitions. |
| 14 | Idempotency | Replayed event or projection keys must produce the same result, not duplicate effects. |
| 15 | Transactional outbox | The SQLite outbox is the durable handoff to graph/vector projections. |
| 16 | At-least-once event delivery | Consumers must tolerate duplicates and retries; exactly-once delivery is not claimed. |
| 17 | Eventual consistency | Graph/vector projections may lag SQLite and must expose `STALE` or `REBUILDING`. |
| 18 | Capability-based security | Operations require explicit capabilities such as `READ_SOURCE` or `WRITE_JIRA`. |
| 19 | Trust boundaries | Renderer, core, adapters, local data and optional AI/Jira services are separate trust zones. |
| 20 | STRIDE threat modeling | Spoofing, tampering, repudiation, information disclosure, denial of service and elevation of privilege structure review. |
| 21 | Evidence provenance | Every claim names producer, source/revision, timestamps and limitations; inferred data is not silently observed data. |
| 22 | Graph data modeling | Stable, project-scoped nodes and typed edges support revision-aware traversal. |
| 23 | Vector dimensions and model compatibility | Embeddings compare only when dimensions, model identity/version and project scope match. |
| 24 | AI tool authorization | The AI may propose a tool call; policy validates it and the core enforces capability and scope. |
| 25 | Human-in-the-loop approvals | Jira writes and other external mutations require an accountable human approval record. |

The matrix is learning coverage, not evidence of product implementation. All product features remain PLANNED.

Common mistakes include treating JSON validation as permission, using commit SHA for dirty state, claiming exactly-once delivery, storing secrets in SQLite settings, allowing generic IPC, and promoting AI inference to fact.

### Exercises

1. Take a dirty Git working tree and design its SourceSnapshot identity and evidence fields.
2. Write three legal and three illegal Job state transitions and explain retry identity.
3. Draw the SQLite → outbox → graph/vector flow and label stale behavior.

### Assessment questions

1. Why are logical and content identity separate?
2. Why is a syntactically valid path not authorized?
3. What does a transaction protect in the outbox design?
4. Why is exactly-once not claimed?
5. What makes a job cancellation observable?
6. Why must evidence have both freshness and verification status?
7. Why do vector dimensions include model identity?
8. What prevents a generic IPC command channel?
9. What does STRIDE add to a design review?
10. Why must AI findings cite evidence?

Answer key: 1 logical identity survives edits while content changes; 2 grant scope is contextual; 3 canonical mutation and pending projection event commit together; 4 failures can cause replay; 5 explicit state/event transition; 6 currentness and truth status differ; 7 models create incompatible spaces; 8 allowlists, schemas and capability checks; 9 repeatable threat coverage; 10 to preserve provenance and uncertainty.

Senior backend questions: explain WAL tradeoffs, migration rollback, idempotent consumers, revision-aware graph queries and bounded job recovery. AI engineering questions: design a cited RAG result, reject a tool call, prevent agent loops and evaluate retrieval independently of generation.
