# Task #015 completion report — Project Structure Discovery

## Scope and baseline

Task #015 is the owner-authorized implementation of feature **2.01 — Discover project structure**, on `feature/DEVATLAS-015-project-structure-discovery`. The branch was created from merged `origin/dev` at `f51f017d578004201a9dc44780978aab2ad1204d`, which contains Task #014/R2. Tasks #016–#023 remain planned and unauthorized.

The implementation is metadata-only. It does not read arbitrary source contents, execute project code, write project files, persist snapshots, add network access, or expand the renderer into a generic filesystem API. Existing supported manifest observations remain unchanged.

## Implementation

- `services/core-engine/src/project-structure.ts` adds schema `1.0` snapshots with workspace/project scope, observation identity, deterministic relative entries, stable project-scoped entry IDs, parent relationships, limits, evidence references and explicit status.
- The service reuses `walkNativeFilesystem`; no pathname fallback is used for production discovery. It validates the trusted root, scoped `READ_SOURCE` grant, root identity, relative paths, duplicate records and parent relationships before publication.
- `services/core-engine/src/native-secure-fs.ts` now enforces a bounded native record size (128 KiB default). Existing descriptor-relative traversal, no-follow, identity, exclusion, cancellation and fail-closed policies remain active.
- Trusted IPC adds `workspace.discoverStructure`; preload exposes only that typed operation. `apps/desktop/src/renderer/App.vue` adds a `Structure` action and displays actual metadata in the existing Inspector, including a compact scrollable tree with client-side expand/collapse over the immutable snapshot. No source content is returned or opened.
- `FEATURE_REGISTER.csv` records 2.01 as `IMPLEMENTED_UNVERIFIED`; 2.02 and 2.03 remain `PLANNED`.

## Snapshot semantics

The root is represented as `PROJECT_ROOT`; absolute canonical paths are not returned. Entries are `DIRECTORY` or `FILE`, sorted by project-relative path, with validated parent IDs. Stable structural comparison should ignore `observationId`, `observedAt` and request-specific lifecycle fields. Partial, failed and cancelled snapshots never claim complete coverage; revoked or cancelled traversal clears entries and evidence before publication.

Configured limits are depth 4, 2,000 entries, 64 KiB per manifest, 512 KiB aggregate manifest content, 128 KiB per helper record and a 5-second deadline. Native helper stdout is consumed incrementally; helper stderr is bounded. Existing concurrency and descriptor cleanup controls remain in force.

## Verification

Observed on the current macOS ARM64 host with Node `v20.19.0` (Node 24.15.0 was not the active runtime), pnpm `11.25.0` and the local C compiler:

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS |
| `pnpm --filter @devatlas/core-engine build` | PASS; native helper rebuilt |
| `pnpm --filter @devatlas/core-engine test -- --run` | PASS; 44 tests |
| `pnpm check` | PASS; 104 tests total, exit 0 |
| Electron smoke | NOT VERIFIED; launcher found no available loopback port in 5173–5192 |

The 104-test total is 26 Python specification tests plus 78 TypeScript tests: 44 core-engine, 13 desktop, 11 Express fixture, 3 contracts, 3 design tokens, 2 configuration and 3 module-registry tests. Native tests cover authorized nested discovery, deterministic ordering, parent relationships, empty projects, excluded/sensitive/generated entries, outside-root symlinks, scope errors, revoked grants and revocation during traversal. Existing Task #014 root-identity, replacement, sentinel and unsupported-helper tests remain in the core suite.

Linux native execution and GitHub Actions were not observed here. Windows remains fail-closed through native-helper availability checks. A fresh committed checkout must be repeated after commit; previous clean-checkout attempts were blocked by unavailable npm registry access (`ENOTFOUND`), so that check is reported separately rather than claimed as passed.

## Desktop acceptance

Actual Electron UI acceptance is **NOT VERIFIED** because `pnpm dev:desktop` could not obtain a loopback port. The owner should launch with an available 5173–5192 port, connect a synthetic disposable project, select **Structure**, verify the Inspector tree, switch projects, disconnect, and confirm the structure action is unavailable for disconnected projects. Selecting an entry must display metadata only and must not open source content.

## Security and limitations

The native helper remains the trust boundary: descriptor-relative traversal, root anchoring, opened-object identity checks, no-follow components, special-file and cross-device rejection, hard-link policy, bounded output, cancellation and authorization rechecks. Helper overrides and test hooks are not enabled by normal production execution. O_NOFOLLOW and descriptor-relative traversal do not claim universal TOCTOU elimination, OS sandboxing, mount namespace isolation or protection against every concurrent rename scenario. Arbitrary source reads and AST indexing remain blocked pending later authorized tasks.

## Files changed

- `services/core-engine/src/project-structure.ts`
- `services/core-engine/src/native-secure-fs.ts`
- `services/core-engine/src/index.ts`
- `services/core-engine/tests/project-structure.test.ts`
- `apps/desktop/src/main/main.ts`
- `apps/desktop/src/main/workspace-ipc.ts`
- `apps/desktop/src/preload/preload.cts`
- `apps/desktop/src/renderer/env.d.ts`
- `apps/desktop/src/renderer/App.vue`
- `FEATURE_REGISTER.csv`
- `PROJECT_STATUS.md`
- `docs/PHASE_1_TRACEABILITY.md`
- `docs/PHASE_2_IMPLEMENTATION_PLAN.md`
- `docs/learning/PHASE_2_015_PROJECT_STRUCTURE.md`
- this report

The implementation commit is `23305d0f60e95835f82973280f52e756ded72a91`; the subsequent focused UI correction commit and final remote SHA are recorded in the final handoff. No merge to `dev` and no Task #016 work were performed.
