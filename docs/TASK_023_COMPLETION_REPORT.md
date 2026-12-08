# DEVATLAS-023 — Coverage and Unsupported Patterns

## R2 correction record — 2026-12-08

R2 is limited to shared Coverage and empty-source renderer presentation. No core contracts, source limits,
authorization rules or security boundaries changed.

### Changes

- Replaced the inherited-underlined Unicode Coverage glyphs with a local 14px inline SVG chevron. The
  chevron is in the same inline-flex control as the label, appears to the right of the text, is vertically
  centered, points down when collapsed and up when expanded, and has no inherited underline.
- Standardized the `Click to see` and `Hide details` states to the same 112px × 30px button, border,
  padding, gap and line-height. The existing keyboard activation, `aria-expanded`, `aria-controls`,
  right alignment and distinct `:focus-visible` indicator remain intact.
- Completed zero-eligible coverage now reads `Coverage · No eligible source files`; expanded details still
  show actual zero counts, root-inclusive observed entries and no ratio.
- All five source-analysis tabs use the same explicit empty-scope state after completed authorized
  analysis: `No source files to analyze` and `No eligible source files within the current authorized
scope.` The predicate is based only on completed coverage with an eligible-file count of zero, so
  filtered results, zero findings in a nonempty project, partial/unknown results and failures retain their
  original messages and controls.

### R2 verification

- Focused desktop regression: 5 files / 22 tests passed, including Coverage accessibility/style markers
  and the shared empty-scope predicate.
- Full `pnpm install --frozen-lockfile`: passed.
- Full `pnpm check`: passed with the preserved **148-test** total: 27 Python, 11 fixture, 2 configuration,
  3 contracts, 3 design-token, 3 module-registry, 77 core-engine and 22 desktop tests. Blueprint,
  specification, formatting, lint, typecheck and production build checks passed.
- Supported Electron attempt:

  ```sh
  env DEVATLAS_USER_DATA_DIR=/private/tmp/DevAtlas-Task023-R2-UserData pnpm dev:desktop
  ```

  Result: `Error: No available loopback port in 5173-5192` under Node `v20.19.0`. Actual R2 Electron
  interaction, computed DOM measurements, 1280×800/1440×900 screenshots, focus-state measurements and
  all-tab GUI verification are **NOT VERIFIED** here. Owner screenshots are retained as owner evidence;
  no GUI PASS is claimed from this environment.

### R2 owner retest

Run `pnpm install --frozen-lockfile && pnpm dev:desktop` with the existing untouched
`$HOME/DevAtlas-Test/task023` projects. Verify the Coverage button at 1280×800 and 1440×900 in both
states and focus states; confirm the chevron is right of the label, centered, and not underlined. In
Empty-Demo, check all five source-analysis tabs for the two exact empty-scope messages, completed status,
reanalyze controls and zero counts. Also confirm Supported-Demo, Partial-Demo, filtered zero findings,
excluded-only scope and genuine failures retain their distinct messages. Capture actual Electron
screenshots and record the icon/label center difference and overlap checks.

## R1 correction record — 2026-12-08

### Confirmed root causes

- Empty authorized projects failed before analysis: the trusted IPC validator required at least one
  `entryId`, and `SourceAnalysisService.analyze()` repeated that rejection. An empty authorized scope is
  now valid; it returns `COMPLETED`, zero acquired/parsed inputs, complete-within-scope coverage with no
  ratio (zero denominator), and no fabricated diagnostic. Non-empty unauthorized, duplicate, stale or
  over-limit selections still fail closed.
- The TypeScript adapter already collected diagnostics from `transpileModule`, but the source-level result
  could remain `COMPLETED` and the renderer had no safe source-level diagnostic to show. Parser-bearing
  files now add only `PARSER_DIAGNOSTIC:<relative-path>` to the source result, producing `PARTIAL`; the
  Coverage report continues to map nested parser text to bounded categories/messages and never publishes
  raw parser text, source literals or secrets. The existing no-fabricated-symbol behavior for the known
  malformed fixture is preserved.
- The Coverage control was a native `details/summary` disclosure with no explicit control label. It is now
  one right-aligned button with `Click to see`/`Hide details`, chevron state, keyboard activation,
  `aria-expanded` and `aria-controls`; details remain bounded and scrollable.
- Project structure discovery records the `PROJECT_ROOT` directory as the first entry. The UI now labels
  observed counts “root included”; eligible-file ratios continue to exclude directories.

### R1 verification

- Focused pre-correction evidence: the parser regression initially failed because changing recovery to
  visit a diagnostic-bearing AST exposed a fabricated `broken` symbol. That change was reverted; the
  final regression asserts safe partial diagnostics while preserving zero symbols.
- Focused final results: core-engine 15 files / 77 tests passed; desktop 5 files / 22 tests passed.
- Full `pnpm check` final results: 27 Python specification tests, 11 fixture tests, 2 configuration,
  3 contracts, 3 design-token, 3 module-registry, 77 core-engine and 22 desktop tests: **148 tests, 0
  failures**. Blueprint validation, Phase 0.3 validation, formatting, lint, typecheck and build passed.
- New regression coverage is in `services/core-engine/tests/source-analysis.test.ts` (authorized empty
  scope and sanitized malformed TypeScript), `services/core-engine/tests/coverage.test.ts` (root-count
  semantics), and `apps/desktop/tests/security.test.ts` (accessible Coverage control).
- Electron was attempted with:

  ```sh
  env DEVATLAS_USER_DATA_DIR=/private/tmp/DevAtlas-Task023-R1-UserData pnpm dev:desktop
  ```

  Actual result: `Error: No available loopback port in 5173-5192` under Node `v20.19.0`. GUI interaction,
  DOM rectangles, computed styles, screenshots and 1280×800/1440×900 measurements are **NOT VERIFIED**;
  no GUI PASS is claimed. The renderer assertions above are automated source/runtime tests only.

### Owner retest

Run `pnpm install --frozen-lockfile && pnpm dev:desktop` with the untouched `$HOME/DevAtlas-Test/task023`
fixtures. In Supported-Demo and Partial-Demo, verify the collapsed right-aligned `Click to see` button,
keyboard focus/activation, expanded `Hide details`, and sanitized parser/coverage diagnostics. Analyze
Empty-Demo and an excluded-only project in all five source-analysis tabs and confirm completed empty results
with no ratio or `VALIDATION_ERROR`; then verify malformed TypeScript before/after repair, the 33-file
partial project, dynamic environment access, cache reuse and project/revocation isolation. Capture actual
Electron screenshots and record viewport/element rectangles at 1280×800 and 1440×900.

## Scope and baseline

Task #022/R2 was accepted and merged before implementation. Refreshed `origin/dev` is
`a471d77d87479fb29e24c06693e05f2cbed9d98c`, a merge of the Task #022 branch whose second parent is
`2db14d4633f7c7581af17f546d6460bbdf937617`. R2 implementation `00397e9c703cfa9b5bd91141063aa1450e537938`
is an ancestor. The Task #022 baseline was 142 tests.

Feature IDs in scope are 2.27 Unsupported pattern detection and 2.28 Analysis coverage report. Both
remain `IMPLEMENTED_UNVERIFIED` until owner Electron acceptance is completed. Phase 3 was not started.

## Implementation

- `services/core-engine/src/coverage.ts` defines the versioned bounded `CoverageReport`, explicit coverage
  states, denominators, optional complete-scope ratio and sanitized diagnostic categories.
- `services/core-engine/src/source-analysis.ts` attaches coverage to actual authorized acquisition/parser
  outcomes, preserving the existing native helper, source hash, snapshot, revision and budget checks.
- `dependency-analysis.ts`, `application-analysis.ts`, `data-boundaries.ts` and
  `configuration-rules-analysis.ts` preserve the shared report and add unresolved static relationships
  where the existing adapters establish them.
- `apps/desktop/src/renderer/App.vue` displays a bounded keyboard-accessible Coverage disclosure inside
  the existing content track. No seventh tab, new source capability or R2 layout track was added. The
  direct structure children remain header, overview, tabs and content; only content is flexible.
- `FEATURE_REGISTER.csv`, `PROJECT_STATUS.md`, `docs/PHASE_2_IMPLEMENTATION_PLAN.md`, ADR-0049 and the
  learning note record the implementation and its honest acceptance state.

## Coverage semantics

The report distinguishes observed structure entries, eligible source files, acquired inputs, parsed inputs,
reused compatible facts, policy exclusions, unsupported inputs, unavailable inputs, failed inputs and
unobserved inputs. A percentage is emitted only for a complete structure and source result, and is labeled
as parsed eligible source files within the complete authorized snapshot. Partial/unknown scans carry no
whole-project percentage. Empty evidence is not treated as proof of absence.

Diagnostics use bounded identifiers and sanitized messages for unsupported patterns, parser failure,
unresolved relationships, policy exclusion, acquisition failure, budget exhaustion, cancellation,
revocation and stale snapshots. Relative paths are retained only when safely established; raw source,
literal values, credentials, absolute roots and unbounded parser diagnostics are not exposed.

## Synthetic fixtures

Owner fixtures under `$HOME/DevAtlas-Test/task023` were not present in this environment and no owner fixture
was modified. The deterministic unit fixtures use `mkdtemp` under the OS temporary directory and never
install or execute fixture source. An owner-safe disposable setup is:

```sh
TASK023_ROOT="$HOME/DevAtlas-Test/task023-r2"
mkdir -p "$TASK023_ROOT/supported/src" "$TASK023_ROOT/unsupported/src" "$TASK023_ROOT/partial/src"
printf '%s\n' 'export function supported() { return 1; }' > "$TASK023_ROOT/supported/src/main.ts"
printf '%s\n' 'const key = process.env[dynamicKey];' > "$TASK023_ROOT/unsupported/src/dynamic.ts"
for i in $(seq 1 33); do printf 'export function f%s() {}\n' "$i" > "$TASK023_ROOT/partial/src/file-$i.ts"; done
```

Expected outcomes are grounded in the current adapters: the supported file is parsed within scope; the
dynamic environment access yields `DYNAMIC_ENVIRONMENT_KEY`; the 33-file project is bounded at the existing
32-file policy and reports partial/unobserved coverage. These commands do not execute source or install
dependencies.

## Tests and verification

Focused tests:

- `services/core-engine/tests/coverage.test.ts`: complete scoped ratio, excluded/non-source inputs,
  unsupported diagnostic sanitization, partial denominator suppression, budget and revocation states.
- `services/core-engine/tests/source-analysis.test.ts`: actual authorized synthetic acquisition now
  asserts coverage counts/ratio and revoked coverage state.
- Existing core tests remained green: 15 files, 75 tests.
- Existing desktop tests remained green: 5 files, 21 tests, including R2 layout/security assertions.

The local full check is the required command:

```sh
pnpm install --frozen-lockfile
pnpm check
```

Final counts and exact commit hashes are appended after the final committed-checkout verification. Node
`v20.19.0` and pnpm `11.25.0` are available; Node `24.15.0` is unavailable.

## Electron evidence and limitations

Actual Electron was attempted through the supported launcher:

```sh
env DEVATLAS_USER_DATA_DIR=/private/tmp/DevAtlas-Task023-UserData pnpm dev:desktop
```

It failed with `Error: No available loopback port in 5173-5192`. A manual Vite renderer on port 5201
started, but the real Electron binary launched against it terminated with `SIGABRT`. No GUI PASS,
renderer DOM rectangles, computed-style measurements, screenshots or 1280×800/1440×900 interaction
results are claimed. Coverage-before/after analysis, all six tabs, disclosure states, Inspector resize,
project switching and owner-sized fixture counts therefore remain NOT VERIFIED here. The exact owner
retest command is `pnpm install --frozen-lockfile && pnpm dev:desktop`; then use untouched
`$HOME/DevAtlas-Test/task023` fixtures and record `innerWidth`, `innerHeight` and bounding rectangles for
the header, overview, tabs, toolbar and content scroll region at both target sizes.

## Security and preserved scope

No new filesystem, IPC or network capability was added. The implementation preserves trusted sender/frame/
origin checks, explicit project authorization/revocation, descriptor-relative acquisition, symlink/hard-link
rejection, 32-file/128 KiB/512 KiB limits, parser/overall deadlines, concurrency one, worker termination,
source hash validation, snapshot/revision validation and stale-result suppression. It does not add Git,
runtime instrumentation, HTTP execution, watchers, persistence migration, Neo4j, graph UI, AI, vectors,
RAG, MCP, Jira or Phase 3 work. Module 04 Architecture Explorer mappings, including 4.11, remain intact.

## Final delivery

- Implementation commit: `34ab04fb40442bf2478edd251307fa72b41ec2c4`.
- Feature branch: `feature/DEVATLAS-023-coverage-unsupported-patterns`.
- Remote branch SHA at implementation push: `34ab04fb40442bf2478edd251307fa72b41ec2c4`.
- Remote CI: NOT OBSERVED from this environment.
- No merge into `dev`; Task #024 and Phase 3 were not started.

### Previous Task #023 verification record

- Original implementation commit: `cb162ce6f0e8d25e005f2277c8d65590f1bc63e8`.
- Fresh checkout `/private/tmp/DevAtlas-023-fresh` at that SHA was clean, used
  `pnpm install --frozen-lockfile`, and passed elevated `pnpm check`.
- Previous fresh counts: 27 Python tests, 11 fixture tests, 2 configuration tests, 3 contract tests, 3
  design-token tests, 3 module-registry tests, 75 core-engine tests and 21 desktop tests: **145 tests total**.
- Explicit `python3 -m unittest tests.test_validate_blueprint -v`: 11 passed.
- Versions: Node.js `v20.19.0`, pnpm `11.25.0`; Node.js `24.15.0` was unavailable.
- The unprivileged fresh fixture run failed only because the environment denied loopback binding with
  `listen EPERM: operation not permitted 127.0.0.1`; the elevated rerun passed.
- The feature branch was pushed before this report-only commit at the implementation SHA above. The final
  report commit is pushed on the same branch; no merge into `dev` was performed.

### R1 final checkout record

- R1 implementation was pushed at `34ab04fb40442bf2478edd251307fa72b41ec2c4`; the report/documentation
  follow-up is committed and pushed separately on the same feature branch.
- R1 `pnpm check` counts: 27 Python, 11 fixture, 2 configuration, 3 contracts, 3 design-token,
  3 module-registry, 77 core-engine and 22 desktop: **148 tests total**.
- The working tree was clean immediately after the implementation commit and the remote branch resolved to
  the same SHA. The later report-only documentation commit is the only expected tip change.
- A fresh detached worktree attempt at final SHA `5bef70792eb490159c2570f267bb793982318942` was **NOT
  VERIFIED** because this managed environment rejected creation of `.git/worktrees/DevAtlas-023-R1-fresh.IZO92d`
  with `Operation not permitted`. No fresh-checkout PASS is claimed.
