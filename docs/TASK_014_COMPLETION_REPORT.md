# Task #014 completion report — secure filesystem access and Phase 2 security gate

## Scope and decision

Task #014 is limited to restoring the existing bounded, read-only project observation boundary. It does not authorize arbitrary source reads, AST indexing, renderer filesystem APIs, or Task #015.

**Decision: B — CONDITIONAL, explicit restrictions remain.** Authorized bounded observations succeed through the native helper on the current macOS ARM64 host. The gate is ready for owner review for bounded observations, but not for arbitrary source analysis or production filesystem isolation.

## Native architecture

The implementation uses a small standalone C helper launched by the trusted core-engine process. The helper is built by `scripts/build_secure_fs_helper.mjs` with `cc -std=c11 -O2 -Wall -Wextra -Werror` on macOS/Linux. It is not a renderer API and no pathname fallback is used by the native path.

The helper anchors traversal to a trusted root descriptor and uses `openat`, `fstatat(..., AT_SYMLINK_NOFOLLOW)`, `fstat`, `fdopendir`, `O_DIRECTORY`, `O_CLOEXEC` and `O_NOFOLLOW`. It validates device/inode identity after opening directories and manifests, rejects symlinks, special files, cross-device entries and hard-linked manifests, bounds manifest reads, and closes descriptors on all helper paths. The TypeScript wrapper bounds stderr, validates protocol records, rechecks authorization before publication, and terminates the child on cancellation or revocation.

Policies are explicit: mount/device changes are rejected; hard-linked manifests are rejected; symlinks are skipped/rejected and never followed; unsupported platforms or missing helpers return `UNSUPPORTED_SAFE_TRAVERSAL`. These controls do not eliminate ancestor-directory replacement races or provide OS-level sandboxing.

## Verification evidence

On macOS ARM64, with the local compiler and Node `v20.19.0` (Node 24.15.0 was not the active runtime), the following passed:

- Native authorized nested-directory observation, including manifest evidence.
- Intermediate-directory replacement: replacement identity is rejected and replacement content is not published.
- Final-file replacement: symlink replacement is rejected and outside content is not published.
- Outside-root sentinel protection through intermediate and final symlinks.
- Unsupported helper/adapter denial and malformed helper-record rejection.
- Descriptor-backed size and aggregate-budget behavior, special-file policy, authorization, cancellation/revocation and stale-result handling covered by the core-engine suite.
- 20 consecutive core-engine test runs with no failure.
- Repeated native observations complete without observable helper/descriptor leakage; helper and wrapper close root, directory and manifest descriptors deterministically. OS-level FD sampling was not performed.

The deterministic root-identity regression remains in the existing test suite and requires `FAILED` with `ROOT_IDENTITY_CHANGED`. A native helper test hook was used only for deterministic intermediate/final replacement tests; it is inactive unless explicitly set by tests.

Commands and observed results:

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS, no lockfile changes |
| `pnpm --filter @devatlas/core-engine build` | PASS, helper compiled locally |
| `pnpm --filter @devatlas/core-engine test -- --run` | PASS, 39 tests |
| Same core-engine command repeated 20 times | PASS, 20/20 runs |
| `pnpm check` | PASS, exit 0: 26 Python + 74 TypeScript = 100 tests |
| Electron smoke | NOT VERIFIED: no loopback port available in 5173–5192 |

The full check included 39 core-engine tests, 11 Express fixture tests, 13 desktop tests, 3 contracts tests, 3 design-token tests, 2 configuration tests and 3 module-registry tests, plus the 26 Python specification tests. All 100 reported tests passed.

Linux CI/native execution was not available in this environment and is **NOT VERIFIED**. Windows is unsupported and fails closed. Packaged Electron helper inclusion is **NOT VERIFIED** because the repository has no packaging configuration; packaging integration remains a future, separately scoped task.

## Security limitations

The native helper protects the final opened object and intermediate components used by its descriptor-relative traversal, but it does not claim universal TOCTOU elimination. Mount namespaces, hard-link behavior, directory renames performed concurrently by another process, and OS-level sandboxing remain outside this task. The helper's trusted path is resolved from the built core-engine location; test-only path overrides require the explicit `DEVATLAS_ALLOW_NATIVE_HELPER_OVERRIDE=1` flag and an absolute path.

The existing Node test adapter remains available only for deterministic unit tests. Production observations use the native adapter and fail closed when it is unavailable. No connected project files are modified, and no generic filesystem operation is exposed to Electron.

## Files changed in the R2 correction

- `services/core-engine/native/secure_fs_helper.c`
- `services/core-engine/src/native-secure-fs.ts`
- `services/core-engine/src/observations.ts`
- `services/core-engine/tests/observations.test.ts`
- `services/core-engine/tests/native-secure-fs.test.ts`
- `scripts/build_secure_fs_helper.mjs`
- this report

Earlier Task #014 commits added the native adapter, build integration, ADR and Phase 1/2 traceability updates. No UI redesign or new filesystem capability was added.

## Clean checkout and CI

The committed clone at `1f86ae05d4e5e176e8fb9d8704cbae1427af89b1` was created successfully. `pnpm install --frozen-lockfile` could not complete because the environment could not resolve `registry.npmjs.org` (`ENOTFOUND`); clean-checkout `pnpm check` is therefore **NOT VERIFIED**. The owner should repeat it with registry access.

R2 implementation commit: `1f86ae05d4e5e176e8fb9d8704cbae1427af89b1`. The subsequent report-only commit and final remote branch SHA are recorded in the handoff after push. GitHub Actions status was not observed from this environment; no CI success is claimed.

Owner review should first repeat `pnpm install --frozen-lockfile` and `pnpm check` on macOS ARM64, then verify the same native helper build and adversarial suite on Linux CI. Only after those checks should the bounded-observation gate be reconsidered for a stronger status. Arbitrary source reads and AST parsing remain blocked.
