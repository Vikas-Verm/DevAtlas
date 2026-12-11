# Phase 3 Release 1 R1 UX Stabilization Report

Date: 2026-12-10  
Branch: `feature/DEVATLAS-phase3-architecture-explorer`  
Scope: Release 1 R1/R2 focused fixes only. Product Release 2 and Release 3 remain deferred.

## Outcome

The Architecture Explorer was rebuilt as a dedicated, compact logical-module page. It is no longer a file tree, file-card collection, or evidence table. The graph and table are both derived from authorized static analysis facts and retain the read-only/source-boundary language of the existing product.

The previous R1 corrections were not visible because the Electron renderer that the owner was viewing was stale. The live process was stopped and relaunched from the current Phase 3 branch; the refreshed renderer displayed the new compact explorer and dynamic layer controls. No monitored project was modified.

## Implemented R1 scope

- `apps/desktop/src/renderer/architecture-modules.ts`: conservative project-derived grouping for routes, middleware, controllers, services, models, pages, components, state/logic, API calls, utilities, helpers, configuration, shared and other structures. Unsupported or ambiguous evidence remains in `Other`; no module or relationship is invented.
- `apps/desktop/src/renderer/architecture-layout.ts`: deterministic domain-aligned layout, readable bounded auto-fit, curved adjacent edges, corridor routing for non-adjacent edges, backward-edge routing, collision-safe card placement, pan/zoom/reset and trace highlighting.
- `apps/desktop/src/renderer/workspace-pagination.ts`: bounded five-project pagination and metadata-only project search.
- `apps/desktop/src/renderer/App.vue`: compact shared controls, Graph/Table switch, dynamic layer filter, project overview, semantic area table, module/relationship inspector, keyboard navigation, one global status footer and truthful partial/wide-map notices.
- `apps/desktop/tests/architecture-ux.test.ts`: dynamic layers/evidence, graph fit/non-overlap/routing, dense cyclic graph determinism, pagination/search and readable-layer behavior.
- `services/core-engine/tests/source-analysis-scale.test.ts`: disposable 450-file backend scale baseline, 32-file authorization cap, truthful coverage counters and secret-sentinel redaction.

The existing logical projection, Phase 0–2 behavior, Obsidian Amber tokens, local-first operation and read-only security boundaries were preserved. No graph library, network capability, runtime execution, Git integration or source-write capability was added.

## Electron acceptance evidence

The following were exercised in the actual Electron application against synthetic or existing owner-provided fixtures. Captures were emitted from the Electron renderer during the verification session; the supplied owner images were used only as composition references.

| Fixture                                                  | Observed result                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Architecture Reset Backend                               | Completed, 8/8 modules, 5/5 supported connections, 9/9 eligible files. Graph showed Routes, Controllers, Services, Models and Other. Selecting `orders · Services` populated the inspector with its actual grouped source file and dependency/consumer evidence. Table showed three actual areas.                                                          |
| Architecture Reset Frontend                              | Completed, 4/4 modules, 2/2 supported connections, 4/4 eligible files. Dynamic layers were Pages, Components and API calls.                                                                                                                                                                                                                                |
| UX Multi-domain 11 (independent synthetic fixture)       | Completed, 11/11 eligible source files, 11 modules and 8 supported connections. Dynamic layers included Routes, Middleware, Controllers, Services, Models, Utilities, Helpers, Configuration and Other. Table showed four actual areas and cross-area connectivity derived from imports.                                                                   |
| UX Multi-domain Complete (independent synthetic fixture) | Honest partial result: 11/13 eligible files, 11 modules and 9 supported connections. The UI reported partial coverage and retained the observed cross-domain relationship; no missing evidence was filled in.                                                                                                                                              |
| Architecture Reset Large                                 | The 45-file structure and read-only project grant were present. In the resumed GUI run, re-entering the architecture page did not transition, so a fresh large-graph result is explicitly **not verified** here. The earlier owner capture showing partial 14/45 coverage is retained as historical evidence only, not claimed as a new acceptance result. |

Workspace pagination was exercised with the registered fixture set: the UI reported `Showing 21–23 of 23`, bounded page navigation and a single global footer. The fixture registrations are synthetic/session test data; no source contents were exposed or changed.

The actual Electron captures show the graph, table, inspector, dynamic layer menu, frontend result, backend trace result and workspace pagination. Exact owner viewport certification at both 1280×800 and 1440×900 was not re-run; the captures were produced in the available Electron desktop session. A native screenshot-to-Desktop shortcut was unavailable, so the captures remain in the verification transcript rather than being represented by fabricated file paths.

## Automated and security regression evidence

Executed with Node 24.15.0 selected explicitly:

```text
PATH=/Users/apple/.nvm/versions/node/v24.15.0/bin:$PATH pnpm check
```

Observed:

- Blueprint validation passed: 45 modules, 1,026 entries, `product_verified=0`.
- Phase 0.3 specification validation passed: 20 contracts.
- Python specification suite: 27 passed.
- Prettier, ESLint and TypeScript checks passed.
- Core-engine tests: 15 files, 81 passed.
- Desktop tests: 8 files, 40 passed.
- Workspace production builds passed, including Electron renderer output.
- Build emitted only existing Quasar/Dart Sass `@import` deprecation warnings.
- `pnpm audit --prod --audit-level high` reported no known vulnerabilities. `npm audit` was not used as a
  second signal because this pnpm workspace has no npm lockfile.
- `git diff --check` passed.

Security regression coverage remains read-only and local-first: authorization/revocation tests, source redaction, bounded acquisition, parser limits, worker isolation and existing IPC validation remained green through the core and desktop suites. The implementation does not treat indexed source as instructions and does not execute monitored projects.

## Boundaries and follow-up

This is Release 1 R1 stabilization, not a production-readiness claim. Release 2 features such as deeper semantic/call-graph inference, persistence upgrades, exports and broader project acquisition remain deferred. Release 3 features remain untouched. The branch was not merged into `dev`.

The next owner action is to review the Electron captures and repeat the two exact viewport checks, then decide whether the bounded large-fixture re-entry needs a follow-up defect. No acceptance is assumed by this report.

## R2 focused fixes and scale gate — 2026-12-10

R2 preserves the R1 projection and adds:

- Mac trackpad-compatible canvas gestures: Chromium pinch-wheel conventions zoom around the pointer focal point; ordinary two-finger wheel deltas pan; keyboard arrows, `+`, `-`, `0` and icon controls remain available. Browser/page zoom is not changed outside the graph canvas.
- Central-pane-aware wrapping for analysis toolbars and architecture controls. Primary Analyze/Reanalyze actions remain actionable; long project headings retain full accessible titles; the Architecture Explorer More menu is anchored below its trigger.
- Wide graphs retain the readable scale floor and larger primary/secondary labels. A truthful wide-map notice remains visible instead of shrinking labels below the readable target.
- Inspector source files are now a counted, bounded scrollable disclosure, and overview coverage distinguishes discovered entries, eligible files, analyzed files and unobserved files.

The current scale diagnosis and the separately authorized next-slice plan are recorded in `docs/P3_R1_R2_MULTI_BATCH_INDEXING_SPEC.md`. R2 does not widen source limits, acquire an employer repository or implement multi-batch indexing.

R2 Electron verification status: a live Electron workspace screenshot was captured after restarting the
branch dev process on Vite 5174. The available renderer window was 2880×1620 physical pixels (approximately
1440×810 CSS pixels). CUA input injection returned `noWindowsAvailable` when clicking the renderer, so
interactive architecture navigation, exact 1280×800/1440×900 viewport captures and a real Mac pinch gesture
could not be completed in this run. This is recorded as **NOT VERIFIED**, not GUI PASS; the automated tests
and static/source-boundary checks remain green.

## R3 focused correction record

The R3 owner evidence was traced before editing. The All layers popup used
`var(--da-color-surface-raised)` even though the shipped token set only defined
`surface`, `elevated` and `hover`; the invalid declaration made the popup
transparent. The fix adds the approved opaque raised-surface alias and explicit
popup z-index/opacity behavior, plus Escape and outside-click dismissal.

Wide-map initial fitting and user zoom had been coupled to a `.75` clamp. A
wide project that opened at that floor could not zoom out further, which made
the UX Multi-domain 11 pinch-out report reproducible from the transform math.
The layout now has a readable default scale of `.75`, a documented user minimum
of `.35`, and an explicit Fit overview mode that may use the lower scale to fit
all nodes and routed edges. The default remains readable and pannable.

The Inspector duplicate heading was a static `h3` followed by the counted
`details` summary. The static heading was removed; the counted expandable list
now owns its bounded scroll region, so the first and last rows remain reachable.
Secondary labels were increased to preserve a 10 CSS-pixel target at the
readable floor.

R3 also adds the separately reviewable
`docs/P3_R1_R3_SECURE_SOURCE_VIEWER_SPEC.md`. Feature 4.19 remains deferred:
the current approved source-analysis path returns sanitized facts only, and R3
does not add raw-source IPC, a generic file reader, or a fake viewer action.

R3 regression coverage adds readable-vs-overview fit and minimum-scale
assertions. Full verification must still include actual Electron input at both
target CSS viewports; desktop automation input was previously blocked by
`noWindowsAvailable` and is not treated as hardware proof.

### R3 verification update — 2026-12-10

Native Electron interaction successfully reached the disposable `Synthetic
Express R3` architecture page. The observed fixture structure was 338 files,
19 directories and 357 entries; the architecture view reported 358 discovered
entries and 129 eligible source files before analysis. The opaque All layers
popup was visually confirmed in the live renderer. The bounded Analyze action
remained at `0/129` analyzed in this session, so no graph result or gesture
pass is claimed from this fixture.

The native window reported 2880×1620 physical pixels (approximately 1440×810
CSS pixels). CUA has no reliable native-window resize or hardware trackpad
pinch injection here, so exact 1280×800 and 1440×900 viewport certification
and physical pinch-out remain NOT VERIFIED. `pnpm audit --prod
--audit-level high` was attempted with Node 24.15.0 but the registry request
failed with `ENOTFOUND`; this is a network-blocked audit, not a clean security
result.

## R3 More menu hotfix closure — 2026-12-11

The owner completed all 12 R3 acceptance checks, including the full `pnpm
check`, before this focused hotfix. The remaining defect was isolated to the
More menu geometry: its absolutely positioned actions used `left: 0`, so the
menu extended rightward beyond the central workspace and was clipped at the
Inspector boundary. The fix uses `right: 0; left: auto` on the existing opaque
menu surface, preserving native details keyboard behavior, Escape/outside
dismissal, Graph/Table reuse, Inspector collapsed/expanded layouts and All
layers behavior.

The focused regression asserts the menu remains absolutely positioned,
right-aligned within its toolbar boundary, retains its minimum readable width
and uses the raised opaque surface token. Full `pnpm check` passed after the
hotfix: 27 specification tests, 82 core tests, 42 desktop tests, lint,
typecheck, formatting and builds. Existing Quasar Sass deprecation warnings
remain non-failing. No multi-batch indexing or source viewer implementation was
started.

### Synthetic Express R3 zero-analysis disposition

The earlier Electron session observed `0/129` analyzed on the disposable
Synthetic Express R3 registration. This was a bounded test-session observation
while the Analyze action remained in its pre-analysis state, not evidence of
unauthorized access, data loss or a production repository failure. The owner’s
accepted Large re-entry and 12/12 R3 results provide the current acceptance
evidence. The observation is retained as a separate fixture/automation follow-
up; it is not silently counted as resolved and does not expand this hotfix into
multi-batch indexing.

## Final merge-readiness record — 2026-12-11

Owner visual and functional acceptance is recorded as **PASS — 18/18**: the
12 R3 checks plus all 6 More-menu hotfix checks. The relevant feature-register
rows remain `IMPLEMENTED_UNVERIFIED`, not `VERIFIED`, because the repository’s
product gate reserves `VERIFIED` for complete release evidence; 4.19 Source
navigation remains `PLANNED` and source-viewer spec-only.

Final repository evidence used Node.js 24.15.0 and pnpm 11.25.0. Blueprint
validation preserved 45 modules, 1,026 entries, 994 original entries, 32 Jira
entries, 25 specialized agents and 18 phases. Full `pnpm check` passed after
the hotfix, including 27 specification tests, 82 core tests, 42 desktop tests,
security boundary tests, lint, typecheck and builds.

Remaining limitations are explicit: exact 1280×800 and 1440×900 viewport
artifacts, Linux native-helper execution, packaged-helper verification and
independent remote CI evidence remain NOT VERIFIED. The final dependency audit
retry passed with `No known vulnerabilities found`; an earlier retry was
temporarily blocked by registry `ENOTFOUND`. These remaining items are
release/distribution evidence gaps, not a reason to alter the accepted Release
1 implementation.
