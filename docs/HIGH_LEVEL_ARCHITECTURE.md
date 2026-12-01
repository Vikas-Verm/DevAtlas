# High-level system architecture

Status: proposed; no application runtime is implemented.

## System context

```mermaid
flowchart TB
  Developer[Developer] --> Desktop[DevAtlas Desktop]
  Desktop --> LocalProject[Authorized local project]
  Desktop --> Git[Local Git CLI]
  Desktop --> Tests[Authorized local test runners]
  Desktop -. optional .-> Jira[Authorized Jira connection]
  Desktop -. optional local .-> AI[Local AI services]
  Desktop --> Report[Evidence-backed reports]
```

## Containers and processes

```mermaid
flowchart LR
  R[Vue renderer] <-->|validated IPC| P[Secure preload]
  P <-->|window/grants| M[Electron main]
  M <-->|child-process IPC| C[Core engine]
  C --> S[(SQLite canonical store)]
  C --> G[(Neo4j derived graph)]
  C --> V[(Vector projection)]
  C --> F[Filesystem/Git/test adapters]
  C -. redacted contract .-> A[Optional AI engine]
  C -. optional .-> J[Jira adapter]
```

The renderer never receives arbitrary filesystem or process authority. Electron main handles lifecycle and grants; a managed core process handles CPU-heavy indexing and evidence workflows. Python services are optional child processes with explicit lifecycle and typed contracts. The core remains useful when Neo4j, vectors, AI or Jira are unavailable.

## Core components

Workspace/permissions own grants and project scope. Filesystem/discovery/indexing own canonical paths, exclusions and AST facts. Git intelligence reads revisions and diffs without checkout. Runtime tracing, testing and integrations produce evidence. Storage owns canonical local records and derived-index jobs. Search, jobs and observability provide bounded local workflows. No one product module becomes a separate microservice.

## Data ownership and failure handling

SQLite is canonical for local configuration, job state, evidence metadata and normalized tickets. Neo4j and vector indexes are derived and rebuildable. A failed projection marks stale and preserves the last valid revision. An unavailable optional service returns a typed unavailable state, never fabricated data. Cross-platform adapters isolate path, process, credential-store and packaging differences.

## Optional lifecycle

Services start on demand, are health-checked, receive cancellation and bounded retries, and shut down in reverse dependency order. No external broker is required; Kafka, Redis and RabbitMQ are out of scope unless a measured later requirement justifies one.
## Phase 0.4 implementation alignment

The executable monorepo now follows the owner-approved `apps/desktop`, `services/core-engine`, `services/ai-engine`, and `packages/{contracts,design-tokens,configuration}` structure. The core remains a deterministic library in this increment; managed NestJS process supervision is future work. The AI service is optional and documentation-only. See `docs/MONOREPO_ARCHITECTURE.md`.
