# ADR-0034: Node.js and pnpm foundation

- Status: ACCEPTED TASK #004 IMPLEMENTATION CHOICE
- Decision: pin Node.js `24.15.0` in `.node-version`, require `>=24.15.0 <25`, and pin pnpm `11.25.0` in `package.json`.
- Rationale: supported LTS-oriented user-level runtime already installed on ARM64; reproducible workspace installs.
- Consequence: Electron's embedded runtime remains separately tested; older project Node installations are untouched.
