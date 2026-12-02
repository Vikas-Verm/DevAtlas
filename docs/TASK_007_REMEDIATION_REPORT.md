# DEVATLAS-007-R1 — Desktop preload bridge remediation

Date: 2026-12-02
Status: Implementation complete; manual owner acceptance pending.
Branch: feature/DEVATLAS-007-workspace-selection

## Confirmed root cause

apps/desktop/tsconfig.main.json compiled the preload source as ESM dist/preload/preload.js because the package is type module. BrowserWindow was configured with that JavaScript file while the renderer was sandboxed. Electron sandboxed preload execution requires a CommonJS-compatible preload entry; the preload therefore did not initialize contextBridge.exposeInMainWorld, leaving window.devatlas unavailable and the Connect button disabled. The bridge API implementation itself contained the expected workspace methods.

## Corrections

- Converted only the preload entry to apps/desktop/src/preload/preload.cts, producing apps/desktop/dist/preload/preload.cjs.
- Updated BrowserWindow.webPreferences.preload to the compiled CJS path.
- Added a runtime smoke mode, enabled only with DEVATLAS_ELECTRON_SMOKE=1, which checks the actual renderer bridge methods and exits; it does not weaken security controls or expose new APIs.
- Renderer detection now requires all four exposed methods: getMetadata, selectFolder, listWorkspace and disconnectProject.
- Browser-preview messaging now states that the desktop bridge is unavailable and that browser preview cannot open local folders.
- Existing sandbox, context isolation, disabled node integration, web security, navigation restrictions, IPC validation and capability authorization remain unchanged.

## Observed results

- Desktop build: exit 0; emitted dist/preload/preload.cjs.
- Actual Electron smoke command: exit 0.
- Actual smoke output: DEVATLAS_ELECTRON_SMOKE {"available":true,"methods":["getMetadata","selectFolder","listWorkspace","disconnectProject"]}.
- Desktop tests: exit 0; 11 tests passed.
- pnpm check: exit 0; 26 Python tests and 36 standard TypeScript tests passed; formatting, lint, typechecks and builds passed. The original 60 standard tests remain passing; two focused preload tests were added.
- Native dialog interaction with the owner's valid form values, connecting fixtures/express-demo/, multiple-project selection, duplicate rejection and disconnect revocation still require interactive owner acceptance. The real Electron smoke verifies bridge availability, not an automated click through the native dialog.
- Optional Allure and the synthetic Express fixture remain unchanged and are covered by the full workspace check.

## Runtime smoke command

    pnpm --filter @devatlas/desktop build
    DEVATLAS_ELECTRON_SMOKE=1 apps/desktop/node_modules/.bin/electron apps/desktop/dist/main/main.js

Expected output includes available true and all four bridge methods, followed by clean exit.

## Clean checkout and push evidence

- Final implementation/test SHA validated in an isolated worktree: 186d3f2875c4c285716b03583584528de74fba7a.
- pnpm install --frozen-lockfile --offline: exit 0.
- pnpm check in the clean worktree: exit 0; 26 Python and 36 standard TypeScript tests passed, with formatting, lint, typechecks and builds successful.
- The exact branch was pushed to origin/feature/DEVATLAS-007-workspace-selection. The final branch SHA and remote check state are returned in the handoff.
- Remote CI was observed successful for implementation commit 1b6f10a2ee9343cfd6b001b6cb55dc5d1b370a6e. The final report-only push is not claimed successful until GitHub reports completion.
