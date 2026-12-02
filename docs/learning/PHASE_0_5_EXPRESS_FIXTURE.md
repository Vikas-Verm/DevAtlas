# Phase 0.5 learning: synthetic Express fixture

The fixture is a small laboratory for tracing a request without connecting to a real project. Express executes application middleware in registration order; `app.use("/api", router)` mounts a router whose route remains declared as `/users/:id`. The controller translates HTTP input, the service coordinates the use case, and the repository owns storage.

The intentional failure in `src/services/auditService.ts` starts a persistence promise but does not await it. `UserService.updateUser` has already changed the user when its dependent audit lookup observes no committed record. A promise barrier makes the behavior deterministic instead of relying on a race or sleep. Dependency injection makes repositories and state resettable between tests. The error middleware converts internal failures into a safe code/message/correlation response; it never sends a stack trace.

TypeScript source maps connect generated JavaScript stack frames to the original files. The route in `src/routes/dynamicRoutes.ts` is registered from a computed string, so runtime behavior is known while a basic static route extractor should report it as unresolved. The disposable Git generator creates revision evidence without accessing a remote repository.

## Exercises

1. Add a `GET /api/users/:id` route that uses the repository and returns a safe 404. Add a test proving the mounted prefix is required.
2. Add a third audit scenario that queues persistence and exposes an explicit test-only flush. Explain which state is visible before and after the flush.

## Assessment questions

1. Why is the router path `/users/:id` different from the public path `/api/users/:id`?
2. Which layer should validate business rules about a credit limit?
3. Why is a promise barrier preferable to an arbitrary timeout in this fixture?
4. What partial write is observable in `timing-failure`?
5. Why should correlation IDs be returned in both headers and error bodies?
6. What does a source map add to a generated stack trace?
7. Why is the dynamic route runtime-observable but not statically verified?
8. How does dependency injection improve test isolation?
9. Why does the fixture generator reject non-empty destinations?
10. Which parts of this fixture are not evidence that DevAtlas product functionality exists?

## Answer key

1. The router is mounted under `/api`, so Express composes the prefix and declaration.
2. The service owns the domain rule; middleware only checks request shape.
3. A barrier gives controlled ordering and no flaky timing assumption.
4. The user update is committed in memory while the audit record is not yet visible.
5. They let clients and logs correlate the same request.
6. It maps generated locations back to TypeScript source locations.
7. The route string is computed, so a literal-only parser cannot prove its value.
8. Tests can inject fresh repositories and reset state.
9. It prevents overwriting unrelated files or repositories.
10. It is only synthetic fixture evidence; no DevAtlas project analysis or production feature is implemented.
