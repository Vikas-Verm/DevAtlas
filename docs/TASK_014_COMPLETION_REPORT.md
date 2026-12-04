# Task #014 completion report — secure filesystem access and Phase 2 security gate

## Scope and baseline

Task #014 was explicitly authorized as the filesystem security gate proposed by Task #013. It is limited to the existing bounded observation boundary; Tasks #015 onward and arbitrary source indexing remain unauthorized. The branch is `feature/DEVATLAS-014-secure-filesystem-access`.

Task #013 was verified merged into `origin/dev` at `7dac728952adf52cecb532eec2c50cdb167c05c5`. The exact Phase 2 prerequisite is 2.01–2.03; no catalogue status was promoted.

## Findings and implementation

The production adapter used path-based `opendir`, `lstat` and `realpath`. Node's available `FileHandle` API supports descriptor-backed file reads/statistics but not descriptor-relative directory enumeration/openat traversal. A pathname fallback would not establish the required ancestor containment. The default adapter is therefore explicitly marked `unsupported`, and authorized observations fail closed with `UNSUPPORTED_SAFE_TRAVERSAL` before traversal. No generic filesystem API or renderer capability was added.

Manifest reads through an explicitly marked adapter now accept a maximum byte limit, read at most one byte beyond that limit through an opened descriptor, close the descriptor in `finally`, and report `MANIFEST_SIZE` without parsing oversized content. Existing grant, root identity, path-component, no-follow final-file, revocation, cancellation, stale-result, deadline, concurrency and entry-budget checks remain in place. Test-only adapters are explicitly labeled and are not production authorization.

## Tests

- `pnpm --filter @devatlas/core-engine test -- --run`: PASS, 33 core-engine tests.
- Existing deterministic root identity regression remains: `FAILED` with `ROOT_IDENTITY_CHANGED` when identity changes.
- Native/default adapter denial: PASS, `FAILED` with `UNSUPPORTED_SAFE_TRAVERSAL`, no manifests published.
- Bounded manifest test: PASS; oversized content is not parsed and no unbounded read is used by the default descriptor-backed reader.
- Full `pnpm check`: PASS, exit 0; 26 Python tests and 68 TypeScript tests = 94 total. Core-engine contributed 33 tests, including the explicit native-adapter fail-closed regression.
- Electron smoke: NOT VERIFIED, exit 1; `scripts/dev_desktop_port.mjs` reported no available loopback port in 5173–5192. No GUI behavior is claimed.
- `pnpm install --frozen-lockfile`: no dependency changes were made and the existing worktree lockfile was up to date. Active runtime: Node `v20.19.0`, pnpm `11.25.0`, Python `3.14.4`, arm64; Node 24.15.0 was not active.

## Gate decision

**C. BLOCKED — required protections remain unavailable for native directory traversal.** Bounded observations remain safe only where a separately supplied descriptor-relative adapter is present; the bundled Node adapter denies the affected operation. This is readiness for a controlled security review, not readiness for arbitrary source reads or production use. A future native helper/adapter must document build prerequisites, packaging, platform support and maintenance cost, then pass adversarial macOS ARM64 and Linux tests for intermediate replacement, symlink/special-file rejection, descriptor cleanup, cancellation and revocation.

## Files changed

- `services/core-engine/src/observations.ts`
- `services/core-engine/tests/observations.test.ts`
- `docs/PHASE_2_IMPLEMENTATION_PLAN.md`
- `docs/PHASE_1_EXIT_ASSESSMENT.md`
- `docs/PHASE_1_TRACEABILITY.md`
- `docs/adr/ADR-0045-bounded-observation-security.md`
- `docs/learning/PHASE_2_014_FILESYSTEM_SECURITY.md`
- `PROJECT_STATUS.md`
- this report

Owner testing uses synthetic disposable folders only. Do not use employer repositories. Do not interpret the test-only adapter marker as proof of OS containment. A fresh committed checkout could not complete dependency installation in this restricted environment because the npm registry was unavailable; offline install reported `ERR_PNPM_NO_OFFLINE_TARBALL`, so clean-checkout validation is NOT VERIFIED. Final commit SHA, remote SHA and CI status are supplied in the handoff.

Implementation commit: `690ecab17dba9111cd19801a33eb66cf78cded19`. It was pushed to `origin/feature/DEVATLAS-014-secure-filesystem-access`. The final documentation-amendment SHA is supplied with the handoff; GitHub Actions status was not observed.
