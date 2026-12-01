# ADR-0039: Foundation CI

- Status: ACCEPTED TASK #004 IMPLEMENTATION CHOICE; REMOTE RUN PENDING
- Decision: one bounded GitHub Actions workflow validates blueprint/specifications, Python tests, frozen pnpm install, typecheck, lint, formatting, Vitest and builds with read-only permissions and concurrency cancellation.
- Rationale: deterministic feedback without paid services, large matrices or optional infrastructure.
- Evidence: `.github/workflows/ci.yml`; no remote run was observed during this task.
