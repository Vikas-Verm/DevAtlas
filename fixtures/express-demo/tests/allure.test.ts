import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import * as allure from 'allure-js-commons';
import { ContentType } from 'allure-js-commons';
import { createApp, createFixtureState } from '../src/app.js';

describe('optional Allure evidence experiment', () => {
  let state: ReturnType<typeof createFixtureState>;
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let baseUrl: string;

  beforeEach(async () => {
    state = createFixtureState();
    server = createApp(state).listen(0, '127.0.0.1', () => undefined);
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    if (!server.listening) return;
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  });

  it('records a safe successful request and response', async () => {
    await allure.feature('Synthetic Express fixture');
    await allure.story('Successful user update');
    await allure.step('Send synthetic PATCH request', async () => {
      const response = await fetch(`${baseUrl}/api/users/user-001`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-correlation-id': 'allure-success' },
        body: JSON.stringify({ credit_limit: 2500 }),
      });
      const responseBody = await response.json();
      await allure.attachment(
        'Request body',
        JSON.stringify({ credit_limit: 2500 }),
        ContentType.JSON,
      );
      await allure.attachment('Safe response body', JSON.stringify(responseBody), ContentType.JSON);
      expect(response.status).toBe(200);
      expect(responseBody.user.credit_limit).toBe(2500);
    });
  });

  it('records the expected audit timing failure as a passing negative test', async () => {
    await allure.feature('Synthetic Express fixture');
    await allure.story('Known audit ordering failure');
    await allure.expectedResult(
      'The user mutation is visible, then the dependent audit lookup returns AUDIT_NOT_READY',
    );
    const response = await allure.step('Trigger deterministic timing-failure scenario', () =>
      fetch(`${baseUrl}/api/users/user-001?auditScenario=timing-failure`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-correlation-id': 'allure-failure' },
        body: JSON.stringify({ credit_limit: 3000 }),
      }),
    );
    const responseBody = await response.json();
    await allure.attachment(
      'Safe failure response',
      JSON.stringify(responseBody),
      ContentType.JSON,
    );
    await allure.attachment(
      'Partial mutation summary',
      JSON.stringify({
        userCreditLimit: state.users.findById('user-001')?.credit_limit,
        auditVisibleBeforeFlush:
          state.auditService.findById('audit-operation-user-001-1') !== undefined,
      }),
      ContentType.JSON,
    );
    expect(response.status).toBe(500);
    expect(responseBody.error.code).toBe('AUDIT_NOT_READY');
    expect(state.users.findById('user-001')?.credit_limit).toBe(3000);
  });
});
