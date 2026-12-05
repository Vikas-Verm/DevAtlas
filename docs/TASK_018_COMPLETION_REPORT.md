# Task #018 completion report — Dependency relationships

## Scope and baseline

Task #017-R3 is merged into `origin/dev` at `3a890389a04bf57825f9dc80d28b11c4722e7544`.
Task #018 is implemented on `feature/DEVATLAS-018-dependency-relationships` for feature IDs
**2.07–2.10**: import/export mapping, syntactic call-site evidence, internal dependencies and
external dependencies. The feature register remains PLANNED pending owner/desktop acceptance.

## Implementation

- `services/core-engine/src/parser-adapters.ts` adds bounded syntax evidence for ES imports,
  re-exports, exported declarations, literal CommonJS requires and syntactic call sites.
- `services/core-engine/src/dependency-analysis.ts` adds a versioned result contract, delegated
  explicit authorization, deterministic snapshot-only relative resolution, external package
  classification, ambiguous/unresolved statuses and revision-bound evidence.
- Existing `SourceAnalysisService`, native descriptor-relative acquisition and parser worker remain
  the source/read path; no new filesystem capability or pathname lookup was added.
- `apps/desktop/src/main/workspace-ipc.ts`, `main.ts`, `preload.cts` and `renderer/env.d.ts` add
  allowlisted dependency authorization/analysis operations with trusted sender/frame/origin checks.
- `apps/desktop/src/renderer/App.vue` adds an authorized Dependencies tab, aligned searchable table,
  counts and Inspector metadata without redesigning the accepted Structure/Symbols layout.
- Syntax explanations now use grammatical deterministic text derived only from AST facts.

## Supported and unsupported patterns

Supported: relative/static ES imports, default/named import metadata, re-exports, literal CommonJS
requires, exported declarations, external package specifiers, snapshot-based internal resolution
and unresolved syntactic call-site evidence. Circular relationships are retained as independent
deterministic edges. Dynamic imports, computed requires, semantic binding resolution, runtime calls,
API routes and complete call graphs remain unsupported or unresolved.

## Security evidence

Dependency analysis requires explicit authorization and trusted entry IDs. It reuses native
descriptor-relative acquisition, hard-link/symlink rejection, revision checks, worker isolation,
128 KiB/file, 512 KiB aggregate, 32-file, 2-second and concurrency-1 limits. No raw source,
absolute paths, credentials or source literals are returned. Revocation/cancellation suppresses
publication. Existing fatal fail-closed behavior is unchanged.

## Verification

- Core-engine suite: **63 passed** across 10 files.
- Desktop suite: **16 passed**.
- New coverage asserts exact internal/external/unresolved relationships, source-location ordering,
  no-source leakage, revocation suppression and trusted IPC contracts.
- Final full `pnpm check`, clean committed checkout, Linux native CI and live Electron interactions
  remain to be run in the final handoff; unavailable checks will be reported as **NOT VERIFIED**.

## Owner testing

Use a disposable project with `src/a.ts` importing `./b`, `react`, and literal `require('pkg')`,
re-exporting `./b`, and calling `service.start()`. Open Structure, click **Analyze dependencies**,
approve authorization, and verify resolved internal `src/b.ts`, external package relationships,
unresolved call-site evidence, source locations and no raw source. Select a row to inspect its
evidence. Disconnect/revoke and confirm no current dependency result is published.

## Handoff

No Task #019, API discovery, graph persistence, runtime tracing, network access or AI work is
included. Final commit SHA, remote SHA, clean-checkout and CI status will be recorded after the
validation commit.
