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

- Environment observed: Node.js **20.19.0** (the requested 24.15.0 was not installed in this
  environment) and pnpm **11.25.0**.
- Full `pnpm check`: **exit 0**. The run completed blueprint/spec validation, formatting, lint,
  typecheck, builds, and **127 tests**: Python 26, configuration 2, design tokens 3, contracts 3,
  module registry 3, Express fixture 11, core engine 63 and desktop 16.
- Core-engine suite: **63 passed** across 10 files; desktop suite: **16 passed**.
- New coverage asserts exact internal/external/unresolved relationships, source-location ordering,
  no-source leakage, revocation suppression and trusted IPC contracts.
- Clean committed worktree at `f41cbd89e857b062176e103c3e7a8027bf2885a`: `pnpm install
  --frozen-lockfile` exit 0 and `pnpm check` exit 0 with the same 127-test result.
- Electron smoke: **verified**. `DEVATLAS_ELECTRON_SMOKE=1` launched Vite/Electron and reported
  `available:true`, `coreState:"READY"`, and the dependency bridge methods. This was a bridge and
  readiness smoke, not full interactive GUI acceptance; GUI dependency-tab acceptance is **NOT
  VERIFIED** in this run.
- Linux native CI: **NOT OBSERVED** in this environment; prior Task #017-R3 Linux evidence is
  preserved but is not claimed as new Task #018 CI evidence.
- No generated reports, runtime logs, local workspace data, credentials or private project files
  are included in the commit.

## Owner testing

Use a disposable project with `src/a.ts` importing `./b`, `react`, and literal `require('pkg')`,
re-exporting `./b`, and calling `service.start()`. Open Structure, click **Analyze dependencies**,
approve authorization, and verify resolved internal `src/b.ts`, external package relationships,
unresolved call-site evidence, source locations and no raw source. Select a row to inspect its
evidence. Disconnect/revoke and confirm no current dependency result is published.

## Handoff

No Task #019, API discovery, graph persistence, runtime tracing, network access or AI work is
included. Implementation commit: `f41cbd89e857b062176e103c3e7a8027bf2885a`.

Remote branch SHA and push verification are recorded below after publication. Owner review is
required before marking feature IDs 2.07–2.10 implemented or promoting the branch.

## Publication

- Push command: `git push origin feature/DEVATLAS-018-dependency-relationships` — **succeeded**.
- Remote branch tip accepted by that push: `581245265803809f590e3b5206064800a2045c1d`.
- No merge into `dev` was performed. GitHub Actions status: **NOT OBSERVED**.
