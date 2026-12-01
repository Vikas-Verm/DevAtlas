# DevAtlas AI — DEVATLAS-004-R1 Remediation Report

## Status

PASS WITH MINOR CORRECTIONS REQUIRED remediation completed on the existing branch `feature/DEVATLAS-004-monorepo-foundation`. Task #005 was not started and no merge or promotion was performed.

## Root cause of browser-only startup

The original root `dev:desktop` script delegated only to the desktop package’s Vite development script. That script started a browser-oriented Vite server and had no Electron child process, readiness wait or signal cleanup. Electron main always called `loadFile` against the production renderer path, so development did not have a renderer URL handoff. The observed Chrome page was therefore the Vite renderer, not an Electron window.

## Startup corrections

- Root `pnpm dev:desktop` now runs `scripts/dev_desktop.mjs`.
- The launcher compiles Electron main/preload TypeScript first.
- It starts Vite bound to `127.0.0.1:5173`.
- It polls the renderer until an HTTP response is available.
- It launches the Electron binary with `DEVATLAS_RENDERER_URL`.
- Electron main uses `loadURL` only when that explicit development variable is present.
- Production continues to use `loadFile` for the built local renderer.
- SIGINT, SIGTERM, Vite exit and Electron exit clean up associated child processes.
- Existing context isolation, sandbox, disabled nodeIntegration, webSecurity, denied permission requests, denied new windows and navigation allowlist remain enabled.

Exact launch command:

    pnpm dev:desktop

Expected development behavior: Vite reports `http://127.0.0.1:5173/`, then an independent Electron window opens and loads that URL. It must not require Chrome. The first sandboxed attempt failed before startup with `listen EPERM`; the approved escalated attempt reached Vite readiness and launched the Electron binary. No GUI screenshot or accessibility confirmation was available, so visual standalone-window startup remains manually verifiable by the owner.

## Layout corrections

- The shell now occupies 100% of the viewport with `height: 100vh` and document overflow hidden.
- Grid rows use `minmax(0, 1fr)` so toolbar, content, activity panel and status bar fit the viewport.
- Toolbar and status bar remain fixed in the shell grid.
- Sidebar, workspace, inspector and bottom panel have explicit min-size constraints.
- Sidebar, workspace, inspector and activity panel scroll independently where needed.
- Sidebar collapse changes the actual grid column from 220px to 64px.
- Responsive rules reduce sidebar/inspector widths below 980px.
- Main content uses `min-width: 0` and bounded welcome width to prevent horizontal overflow.
- Navigation now has compact local text icons, clearer spacing, hover states and keyboard focus treatment.
- Obsidian Amber colors, branding, borders and honest empty-state copy are preserved.

## Design token verification

The TypeScript test now verifies all sixteen semantic colors, including primary button text `#101010` and selected navigation `#292419`. A second test reads the CSS token file and confirms every TypeScript color value is present in CSS. The approved palette remains unchanged.

## Test review

The previous ten TypeScript tests were preserved. Two focused tests were added: CSS/TypeScript token consistency and explicit development/production renderer loading paths. The final TypeScript count is 12 tests: contracts 3, design tokens 3, configuration 2, core 2 and desktop 2. Historical Python tests remain intact and still run 26 tests. The Python fixture-copy helpers were only updated to ignore generated node_modules/dist/coverage/.vite directories so monorepo dependencies do not make synthetic tests copy generated artifacts; assertions and historical checks were not weakened.

## Files changed

Modified:

- `package.json` — dev:desktop launcher script.
- `apps/desktop/src/main/main.ts` — development URL loading and navigation allowlist.
- `apps/desktop/src/renderer/App.vue` — fixed workstation layout, responsive sizing, navigation hierarchy and independent panel scrolling.
- `packages/design-tokens/tests/tokens.test.ts` — all sixteen color values and CSS consistency regression checks.
- `apps/desktop/tests/security.test.ts` — renderer loading regression check.
- `tests/test_phase03_specifications.py` — generated-directory copy exclusions.
- `tests/test_validate_blueprint.py` — generated-directory copy exclusions.

Created:

- `scripts/dev_desktop.mjs` — Vite readiness, Electron launch and cleanup orchestration.
- `docs/TASK_004_REMEDIATION_REPORT.md` — this report.

No product feature status, blueprint entry, schema, architectural scope or Task #005 fixture was changed.

## Validation results

Commands executed on the remediation branch:

- `pnpm typecheck` — exit 0.
- `pnpm lint` — exit 0.
- `pnpm format:check` — exit 0.
- `pnpm test` — exit 0; 12 TypeScript tests passed.
- `pnpm build` — exit 0; all workspace packages and desktop renderer built.
- `pnpm check` — exit 0 after the final remediation changes; blueprint, Phase 0.3 validation, 26 Python tests, formatting, lint, typecheck, 12 TypeScript tests and builds passed.

The desktop build continues to emit upstream Quasar Sass `@import` deprecation warnings; these do not fail the build and are not caused by the DevAtlas token CSS.

## Preservation checks

The combined validation continued to report 45 modules, 1,026 feature/learning entries, 994 original IDs, 32 Jira IDs, 25 specialized agents, 18 phases, 20 schemas and zero verified product features.

## Remaining limitations

- GUI screenshot/accessibility verification was unavailable in this environment.
- The owner should run `pnpm dev:desktop` and confirm an independent Electron window, not Chrome, displays the empty DevAtlas shell.
- Electron packaging, cross-platform startup and production installer behavior remain future verification work.
- Real filesystem enforcement, persistence, service supervision, AI, graph/vector services and Task #005 remain out of scope.

## Git handoff

Changes remain on `feature/DEVATLAS-004-monorepo-foundation`. They are ready for review and push as a remediation commit. No merge into `dev`, `stage` or `master` was performed.
