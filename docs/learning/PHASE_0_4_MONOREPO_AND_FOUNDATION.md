# Phase 0.4 learning guide: monorepo and executable foundation

Each row gives the definition, actual DevAtlas example and file, why it matters, a common mistake, and a verification action.

| # | Concept | DevAtlas example and file | Why / mistake / verification |
|---:|---|---|---|
| 1 | Monorepo architecture | Workspace packages and apps in pnpm-workspace.yaml | Shared contracts stay aligned; mistake: split every module into a service; verify pnpm install. |
| 2 | pnpm workspace resolution | workspace:* core-to-contract dependency | Local packages resolve without npm linking; mistake: workspace protocol for root-only tools; verify lockfile. |
| 3 | Content-addressable stores | pnpm store reported during install | Reuses identical package content; mistake: confuse store with project dependencies; inspect pnpm store path. |
| 4 | Lockfiles | pnpm-lock.yaml | Reproducibility; mistake: hand-edit lock entries; verify frozen install. |
| 5 | Node version management | .node-version selects 24.15.0 | Prevents runtime drift; mistake: replace another project’s Node; verify node --version. |
| 6 | Semantic versioning | Workspace packages begin at 0.4.0 | Communicates compatibility; mistake: treat 0.x as stable API; inspect manifests. |
| 7 | Package exports | packages/contracts/package.json exports | Prevents deep-import coupling; mistake: compiler-only aliases; import the package API. |
| 8 | Build dependency graphs | Recursive pnpm scripts | Dependencies build before consumers; mistake: unsatisfied parallel builds; run pnpm build. |
| 9 | TypeScript project configuration | tsconfig.base.json plus package configs | Shared strict baseline with target overrides; mistake: one incompatible config; run typecheck. |
| 10 | ESM versus CommonJS | type: module and NodeNext | Runtime imports match emitted code; mistake: use __dirname in ESM; inspect Electron main. |
| 11 | Strict TypeScript | noUncheckedIndexedAccess and exact optional types | Finds boundary bugs early; mistake: disable strict mode; run typecheck. |
| 12 | Type inference | Token objects use literal inference | Reduces duplicate declarations; mistake: widen literal tokens; inspect declarations. |
| 13 | Generics | validateContract<T> | Keeps validated results useful; mistake: treat generic as runtime validation; test malformed input. |
| 14 | Discriminated unions | JobState and PermissionDecision unions | Restricts legal states; mistake: arbitrary strings; compile an invalid transition. |
| 15 | Type guards | validateContract result valid field | Narrows safe values; mistake: cast untrusted input; inspect contract tests. |
| 16 | Unknown versus any | Public boundaries accept unknown | Forces validation; mistake: use any to silence errors; lint rejects explicit any. |
| 17 | Compile-time versus runtime validation | TypeScript types plus AJV | Types cannot protect IPC payloads; mistake: skip AJV; test malformed request. |
| 18 | JSON Schema | specs/contracts/v1 | Cross-language wire contract; mistake: duplicate handwritten schemas; compare build copies. |
| 19 | AJV Draft 2020-12 | packages/contracts/src/index.ts | Enforces nested, array and pattern rules; mistake: ignore annotations; compile all 20. |
| 20 | Schema/type synchronization | Build copies authoritative schemas | One source of truth; mistake: edit dist; run package build and review drift. |
| 21 | Pure functions | Core permission and transition functions | Deterministic and easy to test; mistake: hidden global state; pass explicit context. |
| 22 | Immutability | Transition functions return new results | Prevents state races; mistake: mutate terminal objects; inspect tests. |
| 23 | Domain logic | evaluatePermission and validateEvidence | Policy stays independent of transport; mistake: put policy in UI; run core tests. |
| 24 | Dependency inversion | Core receives timestamps and context | Storage and production clocks can be injected; mistake: read globals; use explicit now. |
| 25 | Capability permission evaluation | Capability and evaluatePermission | Authorization is explicit; mistake: valid ID implies access; test cross-project denial. |
| 26 | State machines | applyJobTransition | Illegal states are rejected; mistake: terminal success after cancel; test terminal transition. |
| 27 | Idempotency | Projection key and event identity | Retries do not duplicate effects; mistake: sequence alone is identity; test duplicates. |
| 28 | Structured errors | ErrorEnvelopeInput and safe issues | UI gets stable safe errors; mistake: expose raw exceptions; inspect serialization. |
| 29 | Correlation IDs | ErrorEnvelope and request contracts | Links operations safely; mistake: unrelated IDs; validate preservation. |
| 30 | Configuration validation | defaultConfig and validateConfig | Safe defaults become policy; mistake: expose paths/secrets; test publicConfig. |
| 31 | Unit testing | Package-local Vitest suites | Fast feedback on pure logic; mistake: call unit tests integration proof; inspect scope. |
| 32 | Positive and negative tests | Valid and invalid contract examples | Failure behavior is specified; mistake: test only happy paths; count both. |
| 33 | Parameterized tests | Loop over all 20 schemas/examples | Broad coverage without duplication; mistake: hide failures; retain schema names. |
| 34 | Test fixtures | Policy JSON and schema examples | Synthetic repeatability; mistake: use employer data; inspect specs/policy. |
| 35 | Regression testing | Existing Python tests remain in pnpm check | Previous baseline stays protected; mistake: delete historical tests; run unittest. |
| 36 | Linting | ESLint flat config | Finds maintainability issues; mistake: use formatting as lint; run pnpm lint. |
| 37 | Formatting | Prettier config and ignore rules | Small consistent diffs; mistake: reformat historical docs; run format:check. |
| 38 | Continuous integration | .github/workflows/ci.yml | Repeats local gates on PRs; mistake: claim remote success without a run. |
| 39 | Frozen-lockfile installations | CI pnpm install --frozen-lockfile | Rejects dependency drift; mistake: regenerate lock in CI; run exact command. |
| 40 | Supply-chain security | pnpm lifecycle allowlist | Native scripts are deliberate; mistake: approve all builds; inspect allowBuilds. |
| 41 | Electron main/preload/renderer | apps/desktop/src directories | Separates privilege; mistake: expose ipcRenderer wholesale; inspect preload. |
| 42 | Secure IPC | One app.getMetadata handler | Small allowlist limits authority; mistake: generic command channel; test surface. |
| 43 | Context isolation | BrowserWindow option | Renderer cannot share main globals; mistake: enable nodeIntegration; inspect main. |
| 44 | Renderer sandboxing | sandbox and CSP settings | Reduces compromised-renderer impact; mistake: weaken production CSP; inspect HTML/options. |
| 45 | Design tokens | packages/design-tokens CSS/TS | Centralized visual language; mistake: replace Amber with defaults; run token tests. |

## Exercises

1. Add an optional response field and prove compatible-reader behavior without weakening privileged request validation.
2. Add an expired-grant fixture and a table-driven core test using an injected timestamp.
3. Trace pnpm check from the root script to package outputs and identify future-only boundaries.

## Assessment questions

1. Why is a lockfile not the same as a package manifest?
2. Why does workspace:* work for package dependencies but not root tools?
3. Why does ESM change Electron path handling?
4. Why are TypeScript types insufficient at an IPC boundary?
5. Why is AJV strict mode useful for security-sensitive schemas?
6. Why must x-invalidExamples be registered as metadata?
7. Why is a pure permission function preferable before filesystem integration?
8. Why must terminal jobs reject later success events?
9. What makes an idempotency key stable?
10. Why does public configuration hide the data directory?
11. Why are lifecycle scripts allowlisted instead of enabled globally?
12. What does context isolation protect?
13. Why is CSP not a substitute for IPC authorization?
14. Why does a successful desktop build not prove GUI startup?
15. Why do product features remain planned despite executable foundations?

## Answer key

1. The manifest declares intent; the lock records exact resolution. 2. Workspace resolution only targets workspace packages. 3. ESM has no CommonJS __dirname; use module URL conversion. 4. Runtime input is untrusted and erased types cannot validate it. 5. It rejects unknown configuration mistakes instead of silently accepting them. 6. It is project metadata, not a validation keyword. 7. It is deterministic and cannot accidentally read unrelated files. 8. Terminal mutation corrupts job truth. 9. It uses stable scope, revision and source identity. 10. Paths are internal details and must not be renderer data. 11. Native scripts execute code during install. 12. It limits renderer access to main-process globals. 13. Authorization still belongs to explicit handlers and capabilities. 14. Build does not exercise display, packaging or interaction. 15. No complete product acceptance gate has been met.

## Interview preparation

Backend questions: explain the package build graph; design schema drift checks; make permission policy clock-testable; recover an interrupted job; distinguish idempotency from exactly-once delivery.

AI engineering questions: design a schema-validated MCP tool boundary; ground RAG evidence in revision-aware records; reject an unauthorized agent tool call; map transitions to LangGraph; measure retrieval independently of generation.

## Code walkthrough and next learning

Start with packages/contracts/src/index.ts, then packages/configuration/src/index.ts, services/core-engine/src/index.ts, and Electron main.ts/preload.ts. Run pnpm check, change one synthetic fixture, and observe the failing assertion. Next learn SQLite migrations and transactional outbox implementation before adding the Task #005 synthetic Express fixture.
