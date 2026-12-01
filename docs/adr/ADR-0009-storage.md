# ADR-0009 — Canonical SQLite and derived indexes

- Date: 2026-12-01
- Status: PROPOSED; implementation pending
- Context: local state, evidence, graph relationships and vector similarity have different access patterns.
- Alternatives: Neo4j as system of record; one database for everything; SQLite canonical plus rebuildable graph/vector projections.
- Proposed decision: SQLite is canonical; Neo4j and vector stores are revision-aware derived projections.
- Rationale: offline operation, simple backup and explicit eventual consistency.
- Evidence: `docs/DATA_ARCHITECTURE.md`.
- Consequences: projection jobs, stale states and rebuilds are required.
- Security implications: workspace scoping applies to every projection.
- Resource implications: optional services can be absent.
- Affected feature IDs: 3.x, 5.x, 39.x, 40.x and storage learning entries.
- Owner approval: pending.
