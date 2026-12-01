# SQLite schema design

Status: specification only. The SQL artifact is validated in-memory; no production database is created.

Canonical tables: workspaces, projects, repositories, source_roots, folder_grants, repository_observations, revisions, source_snapshots, files, jobs, job_events, evidence_records, evidence_relationships, projection_checkpoints, projection_outbox, service_health, settings, audit_events and schema_migrations. Ticket and trace tables remain later extensions.

Ownership: one storage writer serializes migrations and mutations. Foreign keys are enabled, WAL is a proposed mode, busy timeout is bounded and transactions are short. Secrets are never ordinary settings. Deletion is explicit, scoped, audited and respects evidence retention. Backups use SQLite backup/integrity checks; corruption recovery is a documented failure state.

The initial SQL design uses TEXT UUIDs, integer timestamps, explicit workspace/project foreign keys, unique scoped identities and indexes for grants, revisions, jobs, evidence and outbox status. FTS5 remains a later capability and must be checked against the selected SQLite build rather than assumed.
