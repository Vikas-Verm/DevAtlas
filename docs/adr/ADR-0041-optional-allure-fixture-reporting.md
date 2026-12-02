# ADR-0041: Optional Allure reporting for the synthetic fixture

Status: Accepted as an optional Task #005 experiment

## Decision

Use `allure-vitest` 3.15.0 with `allure-js-commons` 3.15.0 and Allure Report 3 package `allure` 3.33.0 only in `fixtures/express-demo`. The normal Vitest command, root `pnpm test`, CI and `pnpm check` do not load the Allure reporter. The opt-in commands are `pnpm fixture:test:allure` and `pnpm fixture:report`.

## Compatibility and licensing

Node 24.15.0 satisfies the Allure Vitest Node 18+ guidance and Allure Report 3 package engine requirement of Node >=22.18.0. Vitest 4.1.12 satisfies the integration peer range >=1.3.0; the matching Vitest runner is already present through the workspace foundation. The official npm metadata declares Apache-2.0 for these packages. The Java-based Allure 2 CLI is not installed.

## Boundaries

Allure output is local, optional and ignored by Git. Attachments contain synthetic request/response JSON only. Imported results and attachments are untrusted and must later pass redaction, project-scope and path-containment checks before any DevAtlas evidence ingestion.

Future architecture: test runners → optional Allure adapter → normalized DevAtlas evidence → SQLite → native dashboard → optional Neo4j/AI analysis. This ADR does not implement the normalized adapter or Testing Workbench UI.
