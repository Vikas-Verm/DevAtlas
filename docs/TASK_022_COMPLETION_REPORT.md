# DEVATLAS-022 — Incremental Knowledge Updates

## Scope and baseline

Implemented feature IDs 2.24–2.26 from `origin/dev` `ec9074e2e7b0c431dbfa0adfa3e97d373f9e3a4c`.
Task #021 R2 `aff9ba14d2f7632f5fee41fa933deb8a94873eab` was verified as an ancestor. The repository
baseline was 138 tests; Node.js 20.19.0 and pnpm 11.25.0 were available. Node.js 24.15.0 was not.

## Implementation

- `services/core-engine/src/incremental-knowledge.ts` adds a bounded session cache keyed by workspace and
  project. It records acquired, reused, reparsed, added, changed, confirmed removed and unknown files,
  with parser/policy compatibility and atomic publication.
- `services/core-engine/src/source-analysis.ts` reuses parser facts only after current authorized content
  acquisition and SHA-256 equality. Reused parser facts receive the current snapshot identity.
- `services/core-engine/src/cross-repository.ts` derives only explicit package-identity matches from
  independently active projects and static external dependency evidence. Ambiguous and revoked endpoints
  are suppressed.
- `apps/desktop/src/main/workspace-ipc.ts`, preload, main and renderer expose an explicit Refresh knowledge
  action and current/reused/reparsed/invalidation status. No watcher is claimed; automatic monitoring is
  PARTIAL/DEFERRED by design.
- Documentation: ADR-0047, engineering spec, module specification, Phase 2 plan, blueprint and learning
  note were updated. Feature-register rows 2.24–2.26 are `IMPLEMENTED_UNVERIFIED`.

## Security and limitations

The existing native descriptor-relative source boundary, root identity checks, symlink/hard-link rejection,
128 KiB per-file, 512 KiB aggregate, 32-file, parser/overall deadlines, concurrency one, worker
termination, cancellation, trusted IPC, authorization revocation, snapshot validation and stale-result
suppression are reused. No source contents, credentials, environment values, Git metadata, network data or
absolute project paths are returned in the new summary. There is no persistence migration, Git operation,
network access, runtime instrumentation or project execution. Automatic filesystem monitoring and durable
restart recovery remain deferred.

## Tests and evidence

The focused incremental suite covers unchanged reuse, changed-file reparse, confirmed deletion,
authorization revocation, explicit package identity cross-project evidence and endpoint revocation. Full
results, Electron interaction evidence, fixture commands, screenshots and final SHA are appended after
verification.

### Final verification record

- `python3 -m unittest tests.test_validate_blueprint -v`: 11 passed.
- Elevated `pnpm check`: exit 0. Blueprint/spec validation passed; 27 Python specification tests,
  11 fixture tests, 2 configuration tests, 3 contract tests, 3 design-token tests, 3 module-registry
  tests, 72 core-engine tests and 20 desktop tests passed: **141 tests total**. Formatting, lint,
  typecheck and production build passed. The Sass deprecation warnings are existing dependency warnings.
- Node.js `v20.19.0` and pnpm `11.25.0` were used. Node.js `24.15.0` was unavailable.
- Actual Electron commands attempted:
  `env DEVATLAS_USER_DATA_DIR=/private/tmp/DevAtlas-Task022-R2-UserData pnpm dev:desktop` failed with
  `Error: No available loopback port in 5173-5192`; a manual Vite launch on `127.0.0.1:5201` succeeded,
  but direct Electron launches terminated with `SIGABRT` or opened Electron's default app page. No GUI
  PASS, screenshot or target-viewport row measurement is claimed. Renderer interaction testing is therefore
  NOT VERIFIED in this environment.
- Synthetic fixture commands are safe, disposable and do not execute fixture source:
  `mkdir -p /private/tmp/devatlas-022-consumer/src /private/tmp/devatlas-022-library/src`, create a
  consumer TypeScript import of `@demo/library`, and create a library `package.json` with only the
  synthetic name `@demo/library`. Expected core evidence is one explicit supported cross-project match
  after both projects are observed/analyzed; revoking either project yields zero visible matches. The
  focused test creates equivalent temporary fixtures and verifies those counts.
- Owner-sized Configuration-Demo, Other-Config-Demo, Dependency-Demo, Large-Project-Demo and
  Boundaries-Demo Electron interactions are NOT VERIFIED because the Electron renderer could not start.
  No owner fixture counts are relabeled as tested.
- Security references: `services/core-engine/src/native-secure-fs.ts`, `source-analysis.ts`,
  `incremental-knowledge.ts`, `cross-repository.ts`, `apps/desktop/src/main/workspace-ipc.ts`, and
  existing tests for worker termination, cancellation, 128 KiB/file, 512 KiB aggregate, 32-file,
  deadline, concurrency-one, descriptor-relative acquisition, symlink/hard-link rejection, trusted
  IPC, authorization revocation, root identity and stale-result suppression. ADR-0047 records the new
  boundary. No universal security claim is made.
- Latest remote CI was not observable because GitHub CLI authentication was unavailable; no CI PASS is
  claimed.

### Delivery

- Implementation commit: `73fd7852c3c8aef8183868a0a594dce7be3fe0b1`.
- Fresh checkout `/private/tmp/DevAtlas-022-fresh` at that SHA was clean, installed with
  `pnpm install --frozen-lockfile`, and passed full `pnpm check` with 141 tests.
- The feature branch was pushed to `origin/feature/DEVATLAS-022-incremental-knowledge-updates`.
  Final remote tip after this report update is `ef9164663a1c766103b6d853dbb6f9b0ba5cd26d`.
  No merge into `dev` was performed and Task #023 was not started.
