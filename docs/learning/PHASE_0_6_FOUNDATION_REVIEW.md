# Phase 0.6 learning: foundation review

This review connects the executable foundation to the architecture decisions. The workspace is a pnpm monorepo: `apps/desktop` owns Electron/Vue, `services/core-engine` contains deterministic policies, `packages/contracts` validates boundaries, and `fixtures/express-demo` is synthetic evidence rather than product functionality. The future `services/ai-engine` remains documentation-only.

Runtime validation is layered: `scripts/validate_blueprint.py` protects catalogue integrity, `scripts/validate_phase03.py` protects contracts and state rules, Vitest covers packages/desktop/fixture behavior, and the workflow runs these with Node 24, pnpm 11 and Python. The fixture’s `UserService` deliberately demonstrates a promise-ordering failure while its tests assert the expected HTTP 500 as a passing negative case. `fixtures/express-demo/dist/src/server.js.map` maps generated output to `src/server.ts`; this is fixture evidence, not production tracing.

Electron keeps `contextIsolation`, sandboxing, disabled Node integration, web security, denied windows and a restricted preload surface in `apps/desktop/src/main/main.ts` and `src/preload/preload.ts`. Capability authorization, realpath containment, revocation and filesystem enforcement remain Phase 1 work. State machines and evidence provenance are specified and partially implemented in the core/contracts foundation; production persistence is deferred.

The optional Allure path uses `allure-vitest` only when explicitly requested. Its files and synthetic attachments are ignored and untrusted. Future ingestion is test runners → optional result providers → normalized DevAtlas evidence → SQLite → native Testing Workbench → optional Neo4j/AI analysis. No importer exists.

The owner logo is local under `apps/desktop/assets/branding/`, with `sips`-generated sizes. Git fixture history is generated only into an explicit disposable directory and never uses a remote. Resource-aware engineering matters on the 8 GB Apple Silicon machine: keep workers bounded, avoid heavyweight services and separate optional checks from default CI.

## Review questions

1. Which package owns schema validation, and why should the renderer not validate authorization alone?
2. What does context isolation protect in the Electron boundary?
3. Why must a folder grant be checked again at use time after revocation?
4. What makes the Express timing failure deterministic rather than flaky?
5. Which evidence distinguishes the current audit event from historical events?
6. What does the source map prove, and what does it not prove?
7. Why are Allure result attachments untrusted inputs?
8. Which catalogue invariant must the future module registry enforce?
9. Why are Neo4j, Qdrant and AI services outside the Phase 0 exit gate?
10. What is the purpose of running `pnpm check` in a clean worktree?

## Answer key

1. `packages/contracts` owns boundary validation; authorization requires main/core policy and capability checks.
2. It prevents renderer JavaScript from directly using privileged Electron/Node APIs.
3. Permissions can be revoked or paths can change between selection and use.
4. A promise barrier controls when audit persistence is released.
5. A unique operation/event ID plus user scope and correlation ID identifies the current event.
6. It maps generated locations to TypeScript sources; it does not establish production tracing correctness.
7. They may contain malicious or sensitive content and must pass redaction/scope/path checks.
8. All 45 IDs must appear exactly once with no accidental omission or duplicate.
9. They are optional future boundaries and would violate the Phase 0 resource/scope boundary.
10. It proves tracked source and lockfile state work without local untracked artifacts.
