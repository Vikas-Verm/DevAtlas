# Neo4j graph projection design

Status: design examples only; Neo4j was not installed or executed.

Labels: Project, Repository, Revision, File, Symbol, Function, API, Component, DatabaseModel, Test, Commit, Ticket, RuntimeObservation and Evidence. Stable IDs include project scope and logical identity. Relationships include CONTAINS, IMPORTS, CALLS, DEPENDS_ON, EXPOSES, READS, WRITES, TESTS, CHANGED_IN, IMPLEMENTS and OBSERVED_IN.

Projection writes are idempotent, revision-aware and driven by the SQLite outbox. Static and runtime relationships carry provenance and must not be conflated. Deletions create tombstones for historical views. Checkpoints record source revision, event sequence and projection version. A failed or unavailable graph is stale; SQLite evidence remains canonical. Rebuilds can replace a projection at a known revision.

Synthetic Cypher example (unexecuted):

```cypher
MERGE (p:Project {projectId: $projectId})
MERGE (r:Revision {revisionId: $revisionId, projectId: $projectId})
MERGE (p)-[:CONTAINS]->(r)
MERGE (f:File {fileId: $fileId, projectId: $projectId})
MERGE (r)-[:OBSERVED_IN {evidenceId: $evidenceId}]->(f)
```

All queries must be parameterized, bounded and project-scoped. AI-generated relationships remain inferred until independently supported.
