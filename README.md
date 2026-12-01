# DevAtlas AI — Codex-ready blueprint package

Start with MASTER_PRODUCT_BLUEPRINT.md. For development, follow START_WITH_CODEX.md and keep AGENTS.md at the repository root.

- MASTER_PRODUCT_BLUEPRINT.md — product requirements and scope
- docs/FEATURE_CATALOGUE.md — 45 modules / 1,026 numbered requirements and learning entries
- FEATURE_REGISTER.csv — machine-readable scope and status tracker
- docs/ENGINEERING_SPEC.md — proposed architecture, data contracts, security, algorithms and testing
- docs/MODULE_SPECIFICATIONS.md — design and minimum acceptance gates for each module
- docs/ROADMAP.md — phases, first vertical slice and learning plan
- docs/DECISIONS.md — accepted constraints and proposed architecture decisions
- docs/UI_UX_SPECIFICATION.md — Obsidian Amber shell and state requirements
- docs/DESIGN_SYSTEM.md — centralized visual tokens
- docs/JIRA_INTEGRATION_SPEC.md — optional Jira contracts and privacy boundaries
- docs/ENVIRONMENT_AUDIT.md — observed local machine and feasibility notes
- docs/TECHNOLOGY_COMPATIBILITY.md — preliminary compatibility and licensing matrix
- docs/PHASE_0_FOUNDATION_PLAN.md — proposed minimal architecture and security foundation
- docs/PHASE_0_FIXTURE_PLAN.md — synthetic Express fixture and S00–S07 acceptance plan
- docs/BLUEPRINT_V1_1_RECONCILIATION_REPORT.md — baseline, scope and evidence report
- docs/GIT_WORKFLOW.md — branch and promotion policy
- docs/HIGH_LEVEL_ARCHITECTURE.md — system context and process boundaries
- docs/DATA_ARCHITECTURE.md — canonical and derived data ownership
- docs/AI_ENGINEERING_ARCHITECTURE.md — staged optional AI architecture
- docs/SERVICE_LIFECYCLE.md — on-demand service profiles
- docs/SECURITY_ARCHITECTURE.md — trust boundaries and security requirements
- docs/TESTING_STRATEGY.md — layered tests and future CI
- docs/DISTRIBUTION_STRATEGY.md — packaging and commercial review
- docs/TASK_001_ARCHITECTURE_REVIEW.md — prior-task review conditions
- docs/learning/PHASE_0_2_ARCHITECTURE.md — learning guide
- docs/LOW_LEVEL_DESIGN.md — logical low-level module boundaries
- docs/IDENTITY_AND_REVISION_MODEL.md — entity and snapshot identities
- docs/DATA_CONTRACTS.md — versioned contract policy
- docs/IPC_PROTOCOL_SPECIFICATION.md — proposed IPC channels
- docs/PERMISSION_MODEL.md — capability and scope rules
- docs/SQLITE_SCHEMA_DESIGN.md — canonical schema design
- docs/EVIDENCE_MODEL.md — provenance and state dimensions
- docs/JOB_EXECUTION_MODEL.md — job state machine
- docs/GRAPH_PROJECTION_DESIGN.md — Neo4j projection design
- docs/PROJECTION_CONSISTENCY_MODEL.md — outbox and eventual consistency
- docs/VECTOR_AND_RETRIEVAL_CONTRACTS.md — vector/retrieval contracts
- docs/AI_SERVICE_CONTRACTS.md — optional AI/agent interfaces
- docs/ERROR_HANDLING_SPECIFICATION.md — shared error model
- docs/THREAT_MODEL.md — STRIDE-oriented risks
- docs/SEQUENCE_DIAGRAMS.md — Phase 0.3 flows
- docs/PHASE_0_3_TRACEABILITY.md — feature-to-design mapping
- docs/learning/PHASE_0_3_LOW_LEVEL_DESIGN.md — learning guide
- specs/contracts/v1/ — JSON Schema contract artifacts
- specs/sqlite_v1.sql — in-memory validated SQL specification
- docs/modules.json — structured module inventory
- AGENTS.md — persistent repository instructions
- PROJECT_STATUS.md — initial implementation state
- START_WITH_CODEX.md — start, resume and review prompts

Task #004 adds the first executable foundation while preserving the documentation and feature-register baseline. Use `docs/DEVELOPMENT_SETUP.md` for Node 24/pnpm setup. The contracts, design tokens, configuration, deterministic core policies and minimal secure desktop shell are executable; product capabilities remain planned unless independently verified. No paid APIs, AI models, graph/vector services, Jira connection or production source access is required.
