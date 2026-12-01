# Phase 0 foundation plan

Status: proposed, owner approval required. This plan does not scaffold the applications.

## Proposed monorepo

```text
apps/desktop/                 Electron main, preload and Vue renderer
services/core-engine/         deterministic indexing, evidence and local workflows
services/ai-engine/           optional local model adapter; can be absent
packages/contracts/           versioned IPC/local-service schemas
packages/design-tokens/       Obsidian Amber tokens
packages/configuration/       validated workspace and privacy configuration
fixtures/express-demo/        synthetic S00/S01 project, later increment
scripts/                      reproducible maintenance/validation commands
tests/                        contract and validation tests
docs/adr/                     decision records
infrastructure/              optional profiles only; never mandatory
```

Dependency direction: renderer → preload API → core contracts/services; core owns canonical SQLite state and evidence; graph/vector services are derived and on-demand; AI engine consumes approved, redacted contracts and cannot become a core dependency. Shared packages contain schemas, not business logic. A modular local architecture keeps failure domains understandable and avoids premature distributed systems while retaining process boundaries for Electron security and optional heavy services.

## Process and data boundaries

Electron main owns window lifecycle, grants and validated privileged operations. The renderer has context isolation, sandboxing and no Node integration. A narrow preload exposes typed, allow-listed IPC. Core engine owns canonical local records, jobs, source evidence and redaction policy. Neo4j is a derived graph; vector stores are derived indexes. Optional services fail closed to explicit unavailable states; no-LLM deterministic paths continue.

## Security foundation

Context isolation; sandboxed renderer; `nodeIntegration=false`; no privileged remote content; schema-validated IPC; loopback-only services with session authentication where needed; origin validation; canonical paths; scoped folder grants; symlink/path-traversal rejection; explicit command approval; read-only inspection; redaction; deny-by-default outbound traffic; and no trust in instructions embedded in indexed source. Every finding carries source/revision/evidence/coverage/status.

## Mermaid architecture

```mermaid
flowchart LR
  U[User] --> R[Vue renderer]
  R --> P[Secure preload IPC]
  P --> M[Electron main + grants]
  M --> C[Core engine]
  C --> S[(SQLite canonical state)]
  C --> G[(Neo4j derived graph)]
  C --> V[(Vector index optional)]
  C --> T[Local Git / tests / approved traces]
  C -. redacted contract .-> A[Optional AI engine]
  A -. unavailable fallback .-> C
  C --> E[Evidence report]
```

## Testing strategy and open choices

Start with pure contract/path tests, synthetic fixture tests, process-boundary tests and evidence-report golden files. Add integration tests only when a service is explicitly enabled. Cross-platform work requires path, process, credential-store and packaging matrices. Open choices remain proposed: exact Electron/Quasar/Nest/FastAPI versions, SQLite migration library, Neo4j deployment profile, vector-store adapter, service authentication mechanism and packaging/signing.
