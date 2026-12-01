PRAGMA foreign_keys = ON;

CREATE TABLE schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);
CREATE TABLE workspaces (
  workspace_id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 200),
  created_at TEXT NOT NULL
);
CREATE TABLE projects (
  project_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(workspace_id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 200),
  created_at TEXT NOT NULL,
  UNIQUE(workspace_id, name)
);
CREATE TABLE repositories (
  repository_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  identity_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(project_id, identity_key)
);
CREATE TABLE source_roots (
  source_root_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  canonical_path TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(project_id, canonical_path)
);
CREATE TABLE folder_grants (
  grant_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(workspace_id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  source_root_id TEXT NOT NULL REFERENCES source_roots(source_root_id) ON DELETE CASCADE,
  capability TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('ACTIVE','REVOKED','EXPIRED')),
  granted_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE TABLE revisions (
  revision_id TEXT PRIMARY KEY,
  repository_id TEXT REFERENCES repositories(repository_id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('GIT','WORKTREE','NO_GIT')),
  external_ref TEXT,
  snapshot_fingerprint TEXT NOT NULL,
  observed_at TEXT NOT NULL
);
CREATE TABLE jobs (
  job_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(workspace_id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('QUEUED','RUNNING','CANCELLING','CANCELLED','SUCCEEDED','FAILED','TIMED_OUT','INTERRUPTED')),
  idempotency_key TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(workspace_id, idempotency_key)
);
CREATE TABLE job_events (
  event_id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES jobs(job_id) ON DELETE CASCADE,
  sequence INTEGER NOT NULL CHECK(sequence >= 0),
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(job_id, sequence)
);
CREATE TABLE evidence_records (
  evidence_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  revision_id TEXT REFERENCES revisions(revision_id) ON DELETE SET NULL,
  evidence_type TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK(verification_status IN ('OBSERVED','STATIC','HISTORICAL','HUMAN_CONFIRMED','INFERRED','PROPOSED','UNTESTED','UNAVAILABLE')),
  freshness TEXT NOT NULL CHECK(freshness IN ('CURRENT','STALE','INVALIDATED')),
  producer TEXT NOT NULL,
  observed_at TEXT NOT NULL,
  payload_json TEXT NOT NULL
);
CREATE TABLE projection_outbox (
  event_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  revision_id TEXT REFERENCES revisions(revision_id) ON DELETE SET NULL,
  projection TEXT NOT NULL CHECK(projection IN ('GRAPH','VECTOR','QDRANT')),
  event_type TEXT NOT NULL,
  sequence INTEGER NOT NULL,
  payload_version TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  delivery_state TEXT NOT NULL CHECK(delivery_state IN ('PENDING','DELIVERED','FAILED')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts >= 0),
  next_attempt_at TEXT,
  last_error TEXT
);
CREATE INDEX idx_grants_scope ON folder_grants(workspace_id, project_id, state);
CREATE INDEX idx_revisions_repo ON revisions(repository_id, observed_at);
CREATE INDEX idx_jobs_state ON jobs(workspace_id, state);
CREATE INDEX idx_evidence_project ON evidence_records(project_id, observed_at);
CREATE INDEX idx_outbox_delivery ON projection_outbox(projection, delivery_state, next_attempt_at);
