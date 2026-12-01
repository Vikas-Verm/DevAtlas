# Data architecture and ownership

Status: proposed; detailed schemas are Phase 0.3 work.

## SQLite canonical store

SQLite owns projects, scoped folder grants, repository observations, revisions, indexing state, jobs, trace metadata, tests, evidence references, local tickets, settings and audit records. FTS5 provides deterministic local search. Writes use short transactions and a single storage-owner boundary; readers see revision/status metadata. Migrations are versioned, forward-applied and tested on copies. Backups are consistent SQLite snapshots with integrity checks. Workspace deletion is explicit, audited and recoverable only from an owner-managed backup.

## Neo4j derived projection

Conceptual entities include Project, Repository, Revision, File, Symbol, Function, API, Component, DatabaseModel, Test, Commit, Ticket, RuntimeObservation and Evidence. Relationships include CONTAINS, IMPORTS, CALLS, DEPENDS_ON, EXPOSES, READS, WRITES, TESTS, CHANGED_IN, IMPLEMENTS and OBSERVED_IN. Stable IDs include workspace/project scope and source revision. Projection jobs are idempotent, revision-aware and rebuildable; stale graph state is visible. Core workflows do not fail closed merely because Neo4j is absent.

## Vector projections

The custom Python/NumPy engine is a learning and local implementation path covering representations, cosine/dot/L2, exact top-k, filters, CRUD, persistence, serialization, batch operations and benchmarks. Qdrant is an optional production-oriented adapter with collection/project/revision metadata, rebuild and comparison benchmarks. Neither is canonical.

## Consistency

SQLite records projection jobs and source revisions. Neo4j/vector updates are eventually consistent and idempotent. Rebuilds use a known revision and publish a new projection status atomically from the application’s perspective. No distributed transaction is introduced. Evidence always names its source revision and projection freshness.
