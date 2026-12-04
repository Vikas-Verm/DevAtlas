# Task #017 completion report — Parser and symbol extraction

## Scope and baseline

Task #017 is owner-authorized on `feature/DEVATLAS-017-parser-symbol-extraction` for feature IDs **2.04 AST analysis**, **2.05 Semantic analysis** and **2.06 Discover functions/classes**. The branch is based on merged Task #016 at `origin/dev` SHA `cccc7567a6d22d371b1afebf0ee0a1c028ffd450`.

## Security-gate decision

**CONDITIONAL — connected parsing is BLOCKED.** ADR-0045 supports bounded descriptor-relative metadata and approved-manifest observations, but the repository does not expose a generic descriptor-backed source-byte acquisition operation with the guarantees required for connected parser input. The implementation does not widen `READ_SOURCE`, add pathname fallback, expose source IPC or read connected files. `connectedSourceParsingGate()` returns `UNSUPPORTED_SAFE_SOURCE_ACQUISITION`.

The safe portion is **EVIDENCED for synthetic in-memory input**: JavaScript and TypeScript syntax are parsed without execution, module resolution, configuration evaluation or network access. Semantic analysis (2.05) remains unsupported and is not presented as implemented.

## Implementation

`services/core-engine/src/parser-adapters.ts` adds schema `1.0`, parser version `typescript-5.9-syntax-1`, a typed `ParserAdapter` contract, deterministic `ParserCapabilityRegistry`, JavaScript/TypeScript adapters and bounded parser limits. It extracts named and anonymous functions, classes and methods. Evidence preserves project ID, relative path, snapshot ID, stable symbol ID, symbol kind, parser version and 1-based line/column plus UTF-16 offsets. Raw source is absent from results.

`services/core-engine/src/index.ts` exports the additive parser types and registry. No renderer or Electron parser IPC was added because connected source acquisition is blocked by the security gate.

## Limits and behavior

Defaults are 128 KiB per source, 512 KiB aggregate budget, 32 files, 10,000 AST nodes, 32 diagnostics, 2 seconds and concurrency 1. Malformed syntax is `PARTIAL` with bounded diagnostics; cancellation is `CANCELLED`; unsupported languages are `BLOCKED`; oversized input is `PARTIAL`. The implementation remains syntax-only and does not claim semantic or runtime facts.

## Verification

Focused core-engine test run passed: **54 tests**, including the five new parser test cases plus the existing core suite. Full `pnpm check` passed with **117 tests total**: 26 Python specification tests and 91 TypeScript tests (54 core-engine, 15 desktop, 11 Express fixture, 3 contracts, 3 design tokens, 2 configuration and 3 module-registry). Formatting, lint, typecheck, native helper build and workspace builds all exited 0.

The final committed SHA `cb40d3bff70c4abfb495a57c1de7c264227dc80b` was validated in a detached temporary Git worktree with `pnpm install --frozen-lockfile` and `pnpm check`; both exited 0. The remote feature branch points to the same SHA. The actual Electron smoke command was attempted, but the launcher could not start because loopback ports 5173–5192 were occupied; Electron interaction is therefore **NOT VERIFIED**. Linux native CI and GitHub Actions status were not observed.

No connected project source was read, no employer repository was accessed, and no project files were modified. The accepted Observe/Structure IPC and UI were not changed.

## Remaining limitations and next gate

Before connected parsing can be enabled, a separately reviewed security increment must provide safe bounded source-byte acquisition anchored to the authorized root, opened-object identity validation, cancellation/revocation checks and stale-result suppression on supported platforms. O_NOFOLLOW and existing descriptor-relative metadata traversal do not establish universal TOCTOU elimination. Task #018 and later analysis are outside this task.

## Owner verification

Run `pnpm --filter @devatlas/core-engine test -- --run` and inspect the parser tests using only synthetic in-memory buffers. Confirm that serialized results contain symbol metadata but not source text. For the connected-project path, verify that the explicit blocked result is returned; do not attempt to authorize arbitrary renderer paths.

Final commit SHA: `cb40d3bff70c4abfb495a57c1de7c264227dc80b`. Remote feature branch SHA: `cb40d3bff70c4abfb495a57c1de7c264227dc80b`. No merge to `dev` was performed. CI status was not observed.
