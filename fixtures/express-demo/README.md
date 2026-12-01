# DevAtlas synthetic Express fixture

This small Express 5 project is a deterministic reference application for Phase 0.5 testing. It is separate from DevAtlas production services and contains only synthetic users and audit records.

## Architecture

`src/routes` registers mounted routes, `src/controllers` adapts HTTP requests, `src/services` owns update and audit ordering, and `src/repositories` provides resettable in-memory state. `requestContext`, `validateUserPatch` and `errorHandler` make the request boundary explicit. TypeScript builds with source maps.

Start it with `pnpm fixture:dev`; it listens on `http://127.0.0.1:4100` by default.

```sh
curl http://127.0.0.1:4100/health
curl -X PATCH http://127.0.0.1:4100/api/users/user-001 \
  -H 'content-type: application/json' -H 'x-correlation-id: manual-1' \
  -d '{"credit_limit":2500}'
curl http://127.0.0.1:4100/api/audits/audit-user-001
```

The successful update awaits audit persistence before performing its dependent lookup. To reproduce the deliberate ordering bug:

```sh
curl -X PATCH 'http://127.0.0.1:4100/api/users/user-001?auditScenario=timing-failure' \
  -H 'content-type: application/json' -H 'x-correlation-id: manual-failure' \
  -d '{"credit_limit":3000}'
```

This returns `500 AUDIT_NOT_READY`, while the user mutation has already occurred. The audit persistence is held behind a deterministic promise barrier in the test harness; this is intentional teaching material, not a production pattern.

Run `pnpm fixture:test` for the build plus seven Vitest checks. Run `pnpm fixture:build` to refresh `dist/` and verify `dist/src/server.js.map`. The dynamic route `/api/dynamic-reports/:id` works at runtime, but its computed route string is intentionally not a statically literal route candidate.

To create disposable local history, select an empty absolute directory outside this checkout and run `pnpm fixture:git /tmp/devatlas-express-history`. The generator refuses a non-empty destination, sets identity locally, creates `main` and `feature/audit-timing`, and never creates a nested Git repository in the tracked fixture. Delete the disposable directory manually when finished. `git` history generation is not a remote operation.

Expected source symbols include `createUserRouter`, `updateUser`, `AuditService.create`, `registerDynamicReportRoute`, `requestContext` and `errorHandler`. Reset is available through `createFixtureState().reset()` for tests; restarting the process resets the HTTP fixture.
