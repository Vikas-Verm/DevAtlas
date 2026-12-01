# Testing and CI strategy

Status: proposed; complete CI is not configured in Task #002.

Test layers: standard-library blueprint/unit tests; contract tests for IPC, storage and adapters; filesystem permission/path tests; AST and Git golden fixtures; runtime tracing tests; SQLite migration tests; Neo4j projection tests; vector retrieval and benchmark tests; RAG citation/retrieval evaluations; agent workflow evaluations; security regression tests; Electron E2E tests; and cross-platform packaging smoke tests.

Future GitHub Actions should run blueprint validation, formatting, linting, type checks and relevant tests on feature PRs; broader integration/regression checks on `dev`; E2E, security and packaging checks on `stage`; and approved release verification/tagging on `master`. Use hosted runners only where appropriate and avoid paid infrastructure assumptions. Secrets must not be required for deterministic checks.

A feature becomes `VERIFIED` only when its implementation, acceptance test or justified manual verification, actual result, evidence, revision and limitations are recorded. Infrastructure tests, synthetic fixture tests and product acceptance tests must be labeled separately. S00–S07 remains the first vertical sequence.
