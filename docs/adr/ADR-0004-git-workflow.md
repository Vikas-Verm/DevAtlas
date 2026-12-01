# ADR-0004 — DevAtlas Git branching workflow

- Date: 2026-12-01
- Status: ACCEPTED DEVELOPMENT WORKFLOW
- Context: DevAtlas development needs traceable promotion without granting the finished product repository write authority.
- Alternatives: direct master work; main/master dual production branches; feature → dev → stage → master.
- Decision: use `master`, `stage`, `dev`, and task-named feature branches with reviewed promotion.
- Rationale: separates development, integration and release evidence.
- Evidence: Task #002 owner instructions and `docs/GIT_WORKFLOW.md`.
- Consequences: PR/review discipline and branch synchronization are required.
- Security implications: no force-push; monitored repositories remain read-only by default.
- Resource implications: no paid service required.
- Affected feature IDs: process/security requirements; no product feature status change.
- Owner approval: explicitly authorized by Task #002.
