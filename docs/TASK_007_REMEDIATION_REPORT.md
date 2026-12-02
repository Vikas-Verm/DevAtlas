# DEVATLAS-007-R1 — Desktop preload bridge remediation

Date: 2026-12-02
Status: Implementation complete; manual owner acceptance pending.
Branch: \`feature/DEVATLAS-007-workspace-selection\`

## Confirmed root cause

\`apps/desktop/tsconfig.main.json\` compiled the preload source as ESM \`dist/preload/preload.js\` because the package is \`"type": "module"\`. The BrowserWindow was configured with that \`.js\` file while the renderer was sandboxed. Electron's sandboxed preload execution requires a CommonJS-compatible preload entry; the preload therefore did not initialize \`contextBridge.exposeInMainWorld\`, leaving \`window.devatlas\` unavailable and the Connect button disabled. The bridge API implementation itself contained the expected workspace methods.

## Corrections

- Converted only the preload entry to \`apps/desktop/src/preload/preload.cts\`, producing \`apps/desktop/dist/preload/preload.cjs\`.
- Updated \`BrowserWindow.webPreferences.preload\` to the compiled \`.cjs\` path.
- Added a runtime smoke mode, enabled only with \`DEVATLAS_ELECTRON_SMOKE=1\`, which checks the actual renderer bridge methods and exits; it does not weaken security controls or expose new APIs.
- Renderer detection now requires all four exposed methods (\`getMetadata\`, \`selectFolder\`, \`listWorkspace\`, \`disconnectProject\`) rather than only testing object presence.
- Browser-preview messaging now states that the desktop bridge is unavailable and that browser preview cannot open local folders.
- Existing sandbox, context isolation, disabled node integration, web security, navigation restrictions, IPC validation and capability authorization remain unchanged.

## Verification

The actual Electron smoke command is:

\`\`\`sh
pnpm --filter @devatlas/desktop build
DEVATLAS_ELECTRON_SMOKE=1 apps/desktop/node_modules/.bin/electron apps/desktop/dist/main/main.js
\`\`\`

Expected runtime evidence is a \`DEVATLAS_ELECTRON_SMOKE\` line listing \`available: true\` and all four bridge methods, followed by clean exit. Native folder-dialog and multi-project acceptance still require the owner's interactive desktop session; no GUI result is claimed until executed.

## Observed results

- \`pnpm --filter @devatlas/desktop build\`: exit 0; emitted \`dist/preload/preload.cjs\`.
- Actual Electron smoke command: exit 0.
- Actual smoke output: \`DEVATLAS_ELECTRON_SMOKE {"available":true,"methods":["getMetadata","selectFolder","listWorkspace","disconnectProject"]}\`.
- \`pnpm --filter @devatlas/desktop test\`: exit 0; 11 tests passed.
- \`pnpm check\`: exit 0; 26 Python tests and 36 standard TypeScript tests passed; formatting, lint, typechecks and builds passed. The original 60 standard tests remain passing; two focused preload tests were added.
- Native dialog interaction with the owner's valid form values, connecting \`fixtures/express-demo/\`, multiple-project selection, duplicate rejection and disconnect revocation still require interactive owner acceptance. The real Electron smoke verifies bridge availability, not an automated click through the native dialog.
- The optional Allure integration and synthetic Express fixture remain unchanged and are covered by the full workspace check.

The clean-checkout result, remediation commit SHA, push SHA and remote CI status will be appended after the remediation commit is validated in an isolated worktree.
