# Phase 0.5 fixture traceability

| Acceptance slice | Evidence |
|---|---|
| S00/S01 fixture and tests | `fixtures/express-demo/src`, `tests/fixture.test.ts`, `pnpm fixture:test` |
| Mounted route and middleware boundaries | `src/app.ts`, `src/routes/userRoutes.ts`, `src/middleware/*` |
| Deterministic async failure | `src/services/auditService.ts`, timing-failure test, partial user assertion |
| Runtime/static route distinction | `src/routes/dynamicRoutes.ts`, dynamic route test and README limitation |
| Source evidence | stable symbol assertions and `dist/src/server.js.map` |
| Disposable Git evidence | `scripts/generate_git_history.ts` and generator test/manual command |

All evidence is synthetic. No product feature status is promoted to VERIFIED by this fixture.
