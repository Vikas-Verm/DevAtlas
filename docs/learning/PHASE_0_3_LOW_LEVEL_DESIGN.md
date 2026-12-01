# Phase 0.3 low-level design learning guide

## Concepts connected to DevAtlas

1. HLD vs LLD: HLD chooses processes; LLD chooses fields, transitions and validation.
2. Data contracts: shared promises between renderer, core and adapters.
3. JSON Schema: machine-readable shape constraints, not authorization.
4. Validation vs authorization: a valid path may still be outside a grant.
5. UUIDs/content hashes: logical identity survives edits; hashes identify content.
6. Git revisions/working trees: commit history is not the whole current snapshot.
7. Normalization/keys/indexes: relational structure prevents ambiguity and speeds scoped queries.
8. Transactions/WAL/migrations: atomic updates, concurrent readers and controlled schema evolution.
9. State machines: legal transitions make cancellation and failure explicit.
10. Idempotency/outbox: retries do not duplicate projection effects.
11. At-least-once/eventual consistency: derived stores may replay or lag.
12. Capability security/trust boundaries: authority is explicit at each crossing.
13. STRIDE: systematic threat review rather than intuition.
14. Evidence provenance: every claim names producer, revision and limitations.
15. Graph modeling: relationships and traversal need stable scoped identities.
16. Vector dimensions: embeddings are only comparable within compatible spaces.
17. AI tool authorization: models propose; policy and humans authorize effects.
18. Human approval: ambiguity and external mutation require an accountable decision.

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
