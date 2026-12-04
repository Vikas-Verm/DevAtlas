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

## R2 discovery correction

The confirmed root cause was in `services/core-engine/native/secure_fs_helper.c`: `walk_directory()` returned immediately for every nonzero child status. A depth-limited child returns `1`, so a deep branch could terminate discovery of later siblings. The correction treats only negative child status as fatal and lets depth/entry-limit status continue through the parent directory. `ProjectStructureService` now consumes native `LIMIT` records, marks the snapshot `PARTIAL` and records the limit instead of silently reporting complete coverage. `.DS_Store` is excluded at every traversal level in the native helper and the existing observation policy.

For the synthetic regression, root depth is `0` and the configured maximum directory depth is `4`. The before-correction eligible set was truncated at the deep branch. The corrected exact set is:

`'', 'deep', 'deep/l1', 'deep/l1/l2', 'deep/l1/l2/l3', 'deep/l1/l2/l3/l4', 'package.json', 'src', 'src/controllers', 'src/controllers/userController.js', 'tests', 'tests/user.test.js'`

The omitted `deep/l1/l2/l3/l4/l5/deepFile.js` is an intentional depth-limit omission; `package.json`, `src`, `tests` and their eligible descendants remain present. `.DS_Store` is absent from root and nested exact-set checks. The native helper emits these records, the TypeScript wrapper parses them incrementally, the snapshot validates parent IDs and sorting, and the renderer projects the validated flat set into an expandable tree without another filesystem read.

The project explorer now opens the first directory level initially, uses inline accessible SVG chevrons and folder/file glyphs, retains 15px rows with 18px indentation, applies ellipsis/tooltips to basenames, adds subtle tree guides, and keeps the selected entry's complete relative path in the existing Inspector. Absolute canonical paths and source content remain excluded.

## Verification

Observed on the current macOS ARM64 host with Node `v20.19.0` (Node 24.15.0 was not the active runtime), pnpm `11.25.0` and the local C compiler:

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS |
| `pnpm --filter @devatlas/core-engine build` | PASS; native helper rebuilt |
| `pnpm --filter @devatlas/core-engine test -- --run` | PASS; 47 tests |
| `pnpm check` | PASS; 110 tests total, exit 0 |
| Fresh detached worktree (`1b0dc23`) install + `pnpm check` | PASS; 110 tests, exit 0 |
| Electron smoke | NOT VERIFIED; launcher found no available loopback port in 5173–5192 |
| Fresh detached worktree (`c246315`) install + `pnpm check` | PASS; 109 tests, exit 0 |

The final 109-test total is 26 Python specification tests plus 83 TypeScript tests: 47 core-engine, 14 desktop, 11 Express fixture, 3 contracts, 3 design tokens, 2 configuration and 3 module-registry tests. This reconciles the earlier report arithmetic; the prior 106 total was correct, R2 added two tests and R3 added one native-boundary test. Native tests now also cover deep-branch pruning in both sibling orders, `.DS_Store` exclusion at multiple levels, depth 8 discovery and invalid/excessive depth rejection. `pnpm check` completed with exit 0, including format, lint, typecheck, builds and all workspace test suites.

Linux native execution and GitHub Actions were not observed here. Windows remains fail-closed through native-helper availability checks. A fresh committed checkout must be repeated after commit; previous clean-checkout attempts were blocked by unavailable npm registry access (`ENOTFOUND`), so that check is reported separately rather than claimed as passed.

## R1 UI correction and desktop acceptance

The structure action now opens a dedicated central `PROJECT STRUCTURE` view. It has Back to Workspace, project/connection/observation status, actual file/directory/total counts, limit messaging, Refresh Structure, Expand all and Collapse all controls. Rows use folder/file indicators, 30px density, 18px directory indentation, basename ellipsis, keyboard focus/activation and selected/hover states. The right Inspector shows only the selected entry's name, type, complete relative path, extension, provenance and read-only status; absolute roots and source contents are not exposed. Refresh replaces the snapshot while retaining valid expansion and selection state; disconnect invalidates the view.

Actual Electron UI acceptance and screenshots are **NOT VERIFIED** because the R2 smoke command exited with `No available loopback port in 5173-5192`. The owner should launch with an available port, connect a synthetic disposable project, select **Structure**, exercise tree expansion, entry selection and refresh, then use Back to Workspace. Selecting an entry must display metadata only and must not open source content.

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

## R3 focused correction

R3 confirmed and corrected three issues:

1. The partial `MAX_DEPTH` notice now sits in a normal-flow `structure-main` row with automatic height, 10px padding, 13px text and 8px separation before the independently scrolling tree. Header, controls and summary remain fixed within the structure view. The CSS prevents the banner from shrinking and gives the tree only the remaining height. Actual Electron bounding-box verification was not available because the development launcher could not obtain a loopback port.
2. Structure counts now exclude the synthetic `PROJECT_ROOT`: files count eligible file entries, directories count non-root directory entries, and total entries exclude the root. The root remains in the snapshot and visible tree. An empty project therefore reports `0 files · 0 directories · 0 total entries` while still rendering its root row. Observation counts already use the same root-excluded convention.
3. Structure discovery accepts only depths `4` (Quick), `8` (Standard, default) and `12` (Deep). The renderer changes the pending selection without scanning; the selected depth is sent only when the user invokes Structure or Refresh Structure. IPC, `ProjectStructureService`, the Node wrapper and the C helper all validate the bounded values. Observe remains at depth 4. Root depth is 0; at depth 8 the synthetic `deep/l1/l2/l3/l4/l5/deepFile.js` is discovered.

The existing 2,000-entry limit, 5-second deadline, manifest budgets, record/output bounds, cancellation, revocation, descriptor cleanup and metadata-only authorization were not increased or bypassed.

No merge to `dev` and no Task #016 work were performed. The final R3 commit and remote branch SHA are recorded in the final handoff below.

## R4 final handoff

- R4 implementation commit SHA: `1b0dc239f14faaa10007518b5945786a1a4b7e96`.
- Remote branch SHA at R4 implementation push: `1b0dc239f14faaa10007518b5945786a1a4b7e96`.
- This final report update is committed separately after the implementation push.
- CI status: not observed from this environment; no GitHub Actions result is claimed.
- Linux native CI: NOT VERIFIED locally; the macOS ARM64 helper build and native tests passed.
- Clean committed checkout: PASS at `c246315`; install and full check exited 0.

## R4 runtime regression correction

The owner-facing failure was reproduced and traced to `apps/desktop/src/renderer/App.vue`, not the native helper. R3 accidentally added `maxDepth` to the `observeProject` payload while leaving it out of the `discoverStructure` payload. `workspace-ipc.ts` correctly requires exactly the original three fields for Observe and exactly four fields, including a bounded depth, for Structure. Both calls therefore threw `VALIDATION_ERROR` before authorization/native traversal; the renderer catch blocks reduced that to the generic message “The project observation could not be completed.”

The minimal correction removes `maxDepth` from Observe and sends the selected bounded depth only to Structure. Observe remains depth 4; Structure defaults to 8 and supports only 4, 8 and 12. Renderer catch diagnostics now expose only a sanitized uppercase error code with actionable guidance; no paths, tokens or source content are returned.

Regression evidence includes a handler-level integration test using the actual `ProjectObservationService`, `ProjectStructureService`, native helper and canonical filesystem adapter. It verifies Observe and Structure succeed sequentially, Structure accepts depth 8, and a missing depth is rejected. The same test would fail against the R3 payload wiring because the Observe/Structure request contracts would not reach the services.

R4 verification on the current macOS host used Node `v20.19.0` (Node 24.15.0 was not active) and pnpm `11.25.0`:

| Command | Result |
|---|---|
| `pnpm --filter @devatlas/core-engine test -- --run` | PASS; 47 tests |
| `pnpm --filter @devatlas/desktop test -- --run tests/workspace-ipc.test.ts` | PASS; 15 tests across the desktop suite |
| `pnpm check` | PASS; 110 tests total, exit 0 |
| Actual native helper Observe + Structure handler integration | PASS; both returned `COMPLETED` sequentially |
| Electron runtime smoke | NOT VERIFIED; no available loopback port in 5173–5192 |

The final 110-test total is 26 Python specification tests plus 84 TypeScript tests: 47 core-engine, 15 desktop, 11 Express fixture, 3 contracts, 3 design tokens, 2 configuration and 3 module-registry tests. The native helper was rebuilt through the normal build workflow. No security limits or authorization checks were weakened.
