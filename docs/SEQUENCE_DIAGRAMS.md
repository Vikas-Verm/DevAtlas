# Phase 0.3 sequence diagrams

Status: design diagrams; Mermaid rendering was not installed. Sequences are consistent with the proposed IPC, permission, storage, evidence and projection contracts.

## Startup and workspace grant

```mermaid
sequenceDiagram
  participant R as Renderer
  participant P as Preload
  participant M as Main
  participant C as Core
  R->>P: workspace.selectFolder(request)
  P->>M: validate channel and sender
  M->>C: grant.request(scope)
  C-->>M: PermissionDecision
  M-->>P: response envelope
  P-->>R: scoped descriptor
```

## Index job and projection retry

```mermaid
sequenceDiagram
  participant C as Core
  participant S as SQLite
  participant G as Graph
  C->>S: transaction(snapshot + outbox)
  C->>S: enqueue job
  C->>G: project(event)
  G-->>C: unavailable
  C->>S: mark projection stale/retry
  C->>G: retry idempotently
  G-->>C: checkpoint revision
```

## AI approval and Jira write

```mermaid
sequenceDiagram
  participant U as User
  participant C as Core
  participant A as AI
  participant J as Jira
  C->>A: redacted evidence context
  A-->>C: cited proposal
  C->>U: approval request
  U-->>C: explicit approval
  C->>J: version-bound preview/write
  J-->>C: audited result
```

## Required interaction catalogue

| Sequence | Required invariant |
|---|---|
| Application startup | preload is ready before renderer authority; services are health-checked |
| Workspace selection | canonical path and grant are separately validated |
| Folder grant creation | capability, scope, actor and audit evidence are recorded |
| Local project indexing | snapshot precedes facts; job is cancellable and idempotent |
| Job execution | state transitions and event sequence are legal |
| Job cancellation | cancellation cannot become silent success |
| Evidence persistence | evidence and revision scope are committed together |
| Neo4j projection update | outbox event and checkpoint are revision-aware |
| Projection retry | duplicate events are safe; stale status is visible |
| Service degradation | optional failure does not fabricate results or crash core |
| Authorized local Git fetch | explicit capability and redaction apply |
| Test execution approval | command is previewed and bounded |
| Runtime trace ingestion | payload size and secrets are controlled |
| Optional AI retrieval | only approved redacted evidence is supplied |
| Agent workflow approval | tool allowlist and human approval are enforced |
| Jira synchronization | scoped cache and cursor produce stale/offline states |
| Jira update preview | remote version and authorization are checked |
| Workspace deletion | canonical data and projections follow retention/audit policy |
