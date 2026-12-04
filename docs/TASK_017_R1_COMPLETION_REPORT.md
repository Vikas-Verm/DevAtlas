# Task #017-R1 completion report — Secure source acquisition and symbol explorer

## Scope and baseline

R1 is implemented on `feature/DEVATLAS-017-r1-secure-source-symbol-explorer`, based on merged Task #017 at `origin/dev` SHA `f456407c1b43b9461899479dc98295fdd8d83594`. Scope is the owner-authorized prerequisite for features **2.04** and **2.06**. Feature **2.05 semantic analysis remains unsupported**.

## Security decision

**CONDITIONAL — synthetic bounded source analysis enabled; production/general source analysis remains restricted.** The new path requires a separate short-lived source-analysis authorization, a current validated structure snapshot and opaque entry IDs. It accepts only `.js`, `.jsx`, `.ts` and `.tsx` entries. It does not accept renderer paths, widen authorization implicitly, expose a generic filesystem API or return raw source to the renderer.

The native helper source mode uses root anchoring, descriptor-relative component traversal, `O_NOFOLLOW`, opened-object identity checks, same-device validation, regular-file checks and hard-link rejection. Actual bytes are bounded at 128 KiB and hashed with SHA-256. Cancellation, grant revocation and post-read authorization checks suppress publication. Residual ancestor rename, mount and universal TOCTOU limitations remain and are documented in ADR-0045; unsupported platforms/helpers fail closed.

## Implementation

- `services/core-engine/native/secure_fs_helper.c`: bounded `--source` protocol and descriptor-relative source acquisition.
- `services/core-engine/src/native-secure-fs.ts`: validated source request, bounded protocol parsing, exact-byte SHA-256 and helper cleanup.
- `services/core-engine/src/source-analysis.ts`: separate authorization lifecycle, snapshot entry selection, grant checks, parser integration and stale-result suppression.
- `services/core-engine/src/parser-worker.js`: bounded worker entry used by built core-engine artifacts.
- `apps/desktop/src/main/workspace-ipc.ts`, `apps/desktop/src/main/main.ts`, `apps/desktop/src/preload/preload.cts`, `apps/desktop/src/renderer/env.d.ts`: allowlisted authorization and analysis IPC.
- `apps/desktop/src/renderer/App.vue`: compact Symbols panel with explicit Analyze symbols action, local search/filter and honest blocked/partial states.

## Resource limits

128 KiB per source, 512 KiB aggregate, 32 files, 10,000 AST nodes, 32 diagnostics, 2-second parser deadline, concurrency 1 and bounded native output. Existing discovery limits were not increased.

## Verification status

Focused native and source-analysis tests passed with **60 core-engine tests** and desktop IPC passed with **16 tests**. The tests cover successful native source acquisition, symlink and hard-link rejection, unsupported extensions, source-size limits, exact symbol extraction, SHA-256 evidence, invalid entry IDs, same-path source identity replacement and revocation suppression. Full `pnpm check` passed with **124 tests total**: 26 Python specification tests and 98 TypeScript tests (60 core-engine, 16 desktop, 11 Express fixture, 3 contracts, 3 design tokens, 2 configuration and 3 module-registry). Formatting, lint, typecheck, native helper build, worker artifact copy and workspace builds all exited 0.

The actual Electron smoke command was attempted but could not launch because loopback ports 5173–5192 were occupied; GUI workflow verification is **NOT VERIFIED**. Linux native execution, Linux CI and GitHub Actions status were not observed.

## Owner testing

Use a disposable synthetic project only. Add `src/server.ts` containing `export class Server { start() {} }`. Connect it, open Structure, click **Analyze symbols**, and verify `Server` (CLASS) and `start` (METHOD) with their relative path and 1-based location. Add a symlink outside the project and a hard link; neither should be analyzed. Disconnect the project and verify analysis is cancelled/blocked. Raw source content must never appear in the renderer.

## Remaining limitations

Connected parsing has not been promoted to semantic analysis. No imports, runtime behavior, project execution, plugin loading, configuration evaluation, source viewer or broad language adapter was added. Linux native execution, package-level helper inclusion and live Electron visual acceptance are not claimed until observed.

## Final handoff evidence

- Implementation and validation SHA: `9bbb5e5bfbfabf5e677eb34c7a4812837e986a20`.
- The pushed feature branch resolved to the same SHA at final verification.
- A fresh detached worktree at that exact committed SHA completed `pnpm install --frozen-lockfile` and `pnpm check` successfully: **124 tests**, with formatting, lint, typecheck, native helper build, worker artifact copy and workspace builds passing.
- The branch was not merged into `dev`; Task #018 was not started.
- GitHub Actions and Linux native execution were not observed from this environment and remain **NOT VERIFIED**.
