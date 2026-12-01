# Decision log

Accepted constraints: local-first; privacy-first; read-only source by default; no application-code-writing product; no mandatory paid AI APIs; no mandatory cloud, Git provider or Jira connection; local Git auth without mandatory provider integration; live execution visualization, line-by-line captured data, branch monitoring; Neo4j, vector lab + free self-hosted vector store, LangGraph and multi-agent learning; all previously accepted daily and lifecycle modules retained; V1.1 has 45 modules and 1,026 entries; Obsidian Amber is the finalized default theme.

Accepted development workflow: DevAtlas itself uses `feature → dev → stage → master` with reviewed promotion and no force-push. This does not change the finished product’s read-only default for monitored repositories.

Phase 0.3 boundary: low-level design, versioned contracts, synthetic specification validation and threat modeling are authorized; application/runtime implementation, dependency installation and service startup remain out of scope. See ADR-0031.

Proposed defaults (validate before locking): Electron/Vue/TypeScript, Quasar/Pinia, Node/NestJS and optional Python/FastAPI, SQLite canonical state, Neo4j derived graph, Qdrant production-oriented vector adapter, NumPy learning vector store, local embeddings and Ollama/llama.cpp, LangGraph, MCP, OpenTelemetry, Playwright. macOS first, later Windows/Linux. Initial supported stack Node/Express/Vue/Mongoose/Git; add others incrementally. No mandatory concurrent services. Priorities and release sequence are proposed, not scope deletion. Version choices intentionally deferred until implementation compatibility checks. Licensing must be reviewed before commercial packaging. Actual resource limits depend on benchmark and hardware.

Task #004 implementation decisions: owner-approved monorepo directories are fixed in `docs/MONOREPO_ARCHITECTURE.md`; Node 24.15.0 and pnpm 11.25.0 are pinned; AJV Draft 2020-12 is the runtime contract validator; `specs/contracts/v1` is the only schema source; pure deterministic policy functions remain in `services/core-engine`; Obsidian Amber tokens are centralized in `packages/design-tokens`; configuration defaults are AI-off, Jira-off, network-denied and read-only; Electron uses isolated, sandboxed, non-node-integrated renderer boundaries. See ADR-0033 through ADR-0039.

V1.1 proposal: Module 45 Jira support is optional, read-only by default and primarily scheduled for Phase 13. Cloud and Data Center support share a typed adapter contract but their authentication and capability differences must be verified before implementation.

ADR template: ID/date; status; context; alternatives; decision; rationale; consequences; evidence; migration/rollback; affected feature IDs; owner approval.
