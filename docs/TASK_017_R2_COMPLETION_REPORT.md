# Task #017-R2 completion report — Symbol Explorer UX and safe partial analysis

## Scope and confirmed root cause

R2 continued on `feature/DEVATLAS-017-r1-secure-source-symbol-explorer` from the R1 baseline
`9bbb5e5bfbfabf5e677eb34c7a4812837e986a20`. Reproduction through the native helper confirmed
that a hard-linked source file is visible in the metadata-only structure snapshot but native
source acquisition rejects it as `HARD_LINK_REJECTED` before reading bytes. The R1 service then
treated that individual rejection as a fatal batch error, cleared safe results and returned
`FAILED`. The reported `hardlinkSecret` was therefore metadata/test-fixture visibility; the
regression test now proves it is not acquired, parsed or serialized as symbol evidence.

## Corrections

- `services/core-engine/src/source-analysis.ts`: hard-link and symlink entry rejection is now
  skippable per entry. Safe files remain in the result, rejected entries carry only an entry ID,
  relative path and sanitized reason, and the batch is `PARTIAL`. Authorization failures, root or
  entry identity changes, malformed protocol, helper failures, cancellation and revocation remain
  fatal or suppress publication.
- `services/core-engine/tests/source-analysis.test.ts`: added real native partial-result coverage
  and asserts the rejected symbol name never appears in the result.
- `apps/desktop/src/renderer/App.vue`: replaced the stacked Structure/Symbols presentation with
  mutually exclusive tabs; added actual function/class/method/total counts, rejected count,
  description, clear filters and symbol metadata in the existing Inspector.
- `docs/learning/PHASE_2_017_R1_SECURE_SOURCE_SYMBOLS.md`: added R2 learning notes and exercise.

The native hard-link policy, source allowlist, descriptor-relative traversal, no-follow checks,
identity checks, byte budgets, worker limits and separate source-analysis authorization were not
weakened. Semantic analysis and API/route discovery remain outside scope.

## Verification

- Core-engine targeted suite: **61 passed** across 9 files.
- Full `pnpm check`: passed; **125 tests total** (26 Python specification tests and 99 TypeScript
  tests: 61 core-engine, 16 desktop, 11 fixture, 3 contracts, 3 design tokens, 2 configuration,
  3 module-registry).
- Formatting, lint, typecheck, native helper rebuild, parser-worker artifact copy and workspace
  builds passed. Quasar emitted existing Sass deprecation warnings only.
- The hard-link regression used disposable native filesystem fixtures and verified safe symbols,
  `PARTIAL`, `HARD_LINK_REJECTED`, and absence of `hardlinkSecret` from serialized evidence.
- Electron visual interaction, 1280×800/1440×900 rendering, Linux native CI and remote CI were not
  observed in this environment: **NOT VERIFIED**. The prior smoke attempt was blocked because
  loopback ports 5173–5192 were occupied.
- No Task #018 work was started and the branch was not merged into `dev`.

## Owner verification

Use only disposable synthetic projects. Create a normal `safe.ts` and a hard-linked `hardlink.ts`,
connect the project, open **Structure**, then **Symbols**, authorize analysis and confirm the safe
symbols remain while the hard-linked entry is shown as rejected/partial. Select a symbol and verify
the Inspector shows its name, kind, relative path and source span, with no source contents or
absolute paths. Switch back to Structure and confirm the accepted tree remains available.

## Final handoff

- Implementation commit: `9bbb5e5bfbfabf5e677eb34c7a4812837e986a20`.
- R2 implementation commit: `f614f0d`.
- Final documentation tip and remote branch SHA: `f69d6591395ad72162c016a075b8b1fe32afe944`.
- GitHub Actions, Linux native CI and live Electron visual acceptance remain **NOT VERIFIED**.
