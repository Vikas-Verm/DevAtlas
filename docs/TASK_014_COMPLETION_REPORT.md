# Task #014 completion report — secure filesystem access and Phase 2 security gate

## Scope and baseline

Task #014 was explicitly authorized as the filesystem security gate proposed by Task #013. It is limited to the existing bounded observation boundary; Tasks #015 onward and arbitrary source indexing remain unauthorized. The branch is `feature/DEVATLAS-014-secure-filesystem-access`.

Task #013 was verified merged into `origin/dev` at `7dac728952adf52cecb532eec2c50cdb167c05c5`. The exact Phase 2 prerequisite is 2.01–2.03; no catalogue status was promoted.

## Findings and implementation

The production adapter previously used path-based `opendir`, `lstat` and `realpath`. Node's available `FileHandle` API supports descriptor-backed file reads/statistics but not descriptor-relative directory enumeration/openat traversal. Task #014 now supplies a small C helper process using `openat`, `fstatat`, `fstat`, `fdopendir`, `O_DIRECTORY`, `O_NOFOLLOW` and `AT_SYMLINK_NOFOLLOW`. The trusted Node core-engine wrapper streams only bounded records from that helper, rechecks authorization before publication, and kills it on cancellation/revocation. Missing helpers and unsupported platforms still fail closed with `UNSUPPORTED_SAFE_TRAVERSAL`. No generic filesystem API or renderer capability was added.

Manifest reads through an explicitly marked adapter now accept a maximum byte limit, read at most one byte beyond that limit through an opened descriptor, close the descriptor in `finally`, and report `MANIFEST_SIZE` without parsing oversized content. Existing grant, root identity, path-component, no-follow final-file, revocation, cancellation, stale-result, deadline, concurrency and entry-budget checks remain in place. Test-only adapters are explicitly labeled and are not production authorization.

## Tests

- `pnpm --filter @devatlas/core-engine test -- --run`: PASS, 35 core-engine tests, including native nested traversal and native symlink sentinel protection.
- Existing deterministic root identity regression remains: `FAILED` with `ROOT_IDENTITY_CHANGED` when identity changes.
- Native/default adapter denial: PASS, `FAILED` with `UNSUPPORTED_SAFE_TRAVERSAL`, no manifests published.
- Bounded manifest test: PASS; oversized content is not parsed and no unbounded read is used by the default descriptor-backed reader.
- Full `pnpm check`: PASS, exit 0; 26 Python tests and 70 TypeScript tests = 96 total. Core-engine contributed 35 tests, including native traversal and explicit unsupported-adapter denial.
- Electron smoke: NOT VERIFIED, exit 1; `scripts/dev_desktop_port.mjs` reported no available loopback port in 5173–5192. No GUI behavior is claimed.
- `pnpm install --frozen-lockfile`: no dependency changes were made and the existing worktree lockfile was up to date. Native helper build passed with the local C compiler. Active runtime: Node `v20.19.0`, pnpm `11.25.0`, Python `3.14.4`, arm64; Node 24.15.0 was not active.
- Fresh committed clone at `71b1f01`: checkout succeeded, but offline `pnpm install --frozen-lockfile` exited 1 with `ERR_PNPM_NO_OFFLINE_TARBALL`; network-backed clean-checkout validation was unavailable, so the clone's `pnpm check` is NOT VERIFIED.

## Gate decision

**B. CONDITIONAL — explicit restrictions and limitations.** Authorized bounded observations now succeed through the native helper on the current macOS ARM64 environment. Linux CI execution, packaged-helper inclusion, cross-filesystem mount/hard-link policy and full adversarial replacement coverage remain NOT VERIFIED here. Arbitrary source reads and AST indexing remain blocked until those checks and owner review complete.

## Files changed

- `services/core-engine/src/observations.ts`
- `services/core-engine/src/native-secure-fs.ts`
- `services/core-engine/native/secure_fs_helper.c`
- `scripts/build_secure_fs_helper.mjs`
- `services/core-engine/package.json`
- `.gitignore`
- `services/core-engine/tests/observations.test.ts`
- `docs/PHASE_2_IMPLEMENTATION_PLAN.md`
- `docs/PHASE_1_EXIT_ASSESSMENT.md`
- `docs/PHASE_1_TRACEABILITY.md`
- `docs/adr/ADR-0045-bounded-observation-security.md`
- `docs/learning/PHASE_2_014_FILESYSTEM_SECURITY.md`
- `PROJECT_STATUS.md`
- this report

Owner testing uses synthetic disposable folders only. Do not use employer repositories. Do not interpret the test-only adapter marker as proof of OS containment. The helper requires `cc`/clang on macOS or GCC/clang on Linux; the generated binary is ignored and must be rebuilt per platform. Electron smoke was attempted and is NOT VERIFIED because ports 5173–5192 were unavailable. Implementation commit: `71b1f01`; final documentation SHA and remote SHA are supplied in the handoff. Linux CI was not observed.

Implementation commit: `690ecab17dba9111cd19801a33eb66cf78cded19`. It was pushed to `origin/feature/DEVATLAS-014-secure-filesystem-access`. The final documentation-amendment SHA is supplied with the handoff; GitHub Actions status was not observed.
