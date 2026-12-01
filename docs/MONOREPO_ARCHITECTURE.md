# Task #004 monorepo architecture

The owner-approved structure is now established:

```text
apps/desktop/       Electron main/preload and Vue/Quasar renderer
services/core-engine/  deterministic domain foundation
services/ai-engine/    future optional Python/FastAPI boundary
packages/contracts/   AJV Draft 2020-12 boundary validation
packages/design-tokens/ Obsidian Amber TypeScript/CSS tokens
packages/configuration/ safe shared configuration
fixtures/            reserved synthetic Task #005 project
specs/               authoritative schemas, policy and SQL
scripts/             validation and synchronization tools
tests/               existing Python specification tests
docs/                architecture, operations and learning
.github/workflows/    pull-request and branch validation
```

SQLite, graph/vector projections and managed-process supervision remain future boundaries. The core package contains pure functions only; it is not a server. The AI directory is documentation-only. Workspace packages use scoped names and package exports. `specs/` is the single schema source of truth.
