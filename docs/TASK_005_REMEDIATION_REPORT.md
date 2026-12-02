# DEVATLAS-005-R1 — Audit Lookup Consistency Remediation

Date: 2026-12-02
Branch: `feature/DEVATLAS-005-express-fixture`

## Root cause

`UserService.updateUser` created every audit with the fixed ID `audit-${userId}`. `AuditService.findById` and `InMemoryAuditRepository.findById` correctly returned the record for that key, but the key represented the user rather than the current update operation. After a successful 2500 update, a later timing-failure update at 3000 found the old 2500 audit and incorrectly returned HTTP 200.

## Correction

Each `UserService` instance now assigns a monotonic operation identity: `operation-${userId}-${sequence}`. The audit event ID is derived from that identity, for example `audit-operation-user-001-2`, and the record retains `operationId`, `userId`, `correlationId` and `creditLimit`. The dependent lookup uses the current event ID, so an older event cannot satisfy a newer operation even when credit limits are equal.

The intentional bug remains: timing-failure starts persistence behind a promise barrier and does not await it. The current audit is absent at lookup time, the user mutation is already visible, and the error middleware returns `AUDIT_NOT_READY`. `flushPending()` now cleans each barrier entry in a `finally` block after deterministic release. Historical records are never deleted.

## Regression coverage

The fixture now tests:

- Successful update followed by timing failure for the same user and application instance.
- Multiple successful updates with distinct event IDs, operation IDs and correlation IDs.
- Timing failure with no prior audit.
- Timing failure with historical audit present.
- Timing failure when historical and current credit limits are equal.
- Partial mutation after failure.
- Historical audit preservation.
- Recovery through a subsequent successful request.
- Existing health, validation, missing-user, route-prefix, dynamic-route, source-map and reset checks.

The expected HTTP 500 is asserted as a passing negative test. Optional Allure coverage continues to describe the timing failure as an expected result.

## Exact manual reproduction

Against one running `pnpm fixture:dev` process:

```text
Request A: PATCH /api/users/user-001 with {"credit_limit":2500}, x-correlation-id: A
Observed: HTTP 200; audit id audit-operation-user-001-1; creditLimit 2500; correlationId A.

Request B: PATCH /api/users/user-001?auditScenario=timing-failure with {"credit_limit":3000}, x-correlation-id: B
Observed: HTTP 500; error AUDIT_NOT_READY; correlationId B.
```

The corrected second response contains no stale audit. The user’s 3000 mutation is retained in the in-memory repository; after explicit pending flush in the test harness, the current event is persisted with correlation B while event 1 remains preserved.

## Validation results

| Command | Result |
|---|---|
| `pnpm fixture:test` | exit 0; 2 files, 11 passed, 0 failed |
| `pnpm fixture:test:allure` | exit 0; 3 files, 13 passed, 0 failed |
| `pnpm fixture:report` | exit 0; Allure Report 3 index generated |
| `pnpm check` | exit 0; blueprint/spec validation, 26 Python tests, lint, typecheck, standard tests and builds passed |

The final `pnpm check` preserved 45 modules, 1,026 entries, 994 original IDs, 32 Jira IDs, 25 specialized agents, 18 phases, 20 contracts and `product_verified=0`. Existing product scope and architecture boundaries remain unchanged.

## Files changed

- `fixtures/express-demo/src/models/types.ts`
- `fixtures/express-demo/src/services/userService.ts`
- `fixtures/express-demo/src/services/auditService.ts`
- `fixtures/express-demo/tests/fixture.test.ts`
- `fixtures/express-demo/tests/allure.test.ts`
- `fixtures/express-demo/README.md`
- `docs/TASK_005_COMPLETION_REPORT.md`
- This report

No Task #006 work was started. No merge into `dev`, `stage` or `master` was performed.
