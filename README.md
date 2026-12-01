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
- docs/modules.json — structured module inventory
- AGENTS.md — persistent repository instructions
- PROJECT_STATUS.md — initial implementation state
- START_WITH_CODEX.md — start, resume and review prompts

This is a documentation-only baseline, not working software. Detailed low-level class designs and per-feature executable tests are to be refined and verified in each slice. No paid APIs, third-party account access or production code required to start. `scripts/validate_blueprint.py` validates the reconciled scope without network access or third-party packages.
