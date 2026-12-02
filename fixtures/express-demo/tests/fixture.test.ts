import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { createApp, createFixtureState } from '../src/app.js';

describe('synthetic Express fixture', () => {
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

  it('returns deterministic health', async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', service: 'devatlas-express-demo' });
  });

  it('updates a user and makes the audit available before responding', async () => {
    const response = await fetch(`${baseUrl}/api/users/user-001`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'test-success' },
      body: JSON.stringify({ credit_limit: 2500 }),
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.user.credit_limit).toBe(2500);
    expect(body.audit.id).toBe('audit-operation-user-001-1');
    expect(body.audit.operationId).toBe('operation-user-001-1');
    expect(response.headers.get('x-correlation-id')).toBe('test-success');
  });

  it('rejects invalid patches and unknown users', async () => {
    const invalid = await fetch(`${baseUrl}/api/users/user-001`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'nope' }),
    });
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error.code).toBe('VALIDATION_ERROR');

    const missing = await fetch(`${baseUrl}/api/users/unknown`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ credit_limit: 10 }),
    });
    expect(missing.status).toBe(404);
    expect((await missing.json()).error.code).toBe('USER_NOT_FOUND');
  });

  it('reproduces the intentional audit timing failure and partial write', async () => {
    const response = await fetch(`${baseUrl}/api/users/user-001?auditScenario=timing-failure`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'test-failure' },
      body: JSON.stringify({ credit_limit: 3000 }),
    });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: { code: 'AUDIT_NOT_READY', message: 'The audit record was not ready for lookup' },
      correlationId: 'test-failure',
    });
    expect(state.users.findById('user-001')?.credit_limit).toBe(3000);
    expect(state.auditService.findById('audit-operation-user-001-1')).toBeUndefined();
    await state.auditService.flushPending();
    expect(state.auditService.findById('audit-operation-user-001-1')?.creditLimit).toBe(3000);
  });

  it('does not let a historical audit satisfy a later timing-failure lookup', async () => {
    const first = await fetch(`${baseUrl}/api/users/user-001`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'history-a' },
      body: JSON.stringify({ credit_limit: 2500 }),
    });
    const firstBody = await first.json();
    const second = await fetch(`${baseUrl}/api/users/user-001?auditScenario=timing-failure`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'history-b' },
      body: JSON.stringify({ credit_limit: 3000 }),
    });
    expect(second.status).toBe(500);
    expect((await second.json()).error.code).toBe('AUDIT_NOT_READY');
    expect(state.auditService.findById(firstBody.audit.id)).toEqual(firstBody.audit);
    expect(state.auditService.findById('audit-operation-user-001-2')).toBeUndefined();
    expect(state.users.findById('user-001')?.credit_limit).toBe(3000);
    await state.auditService.flushPending();
    expect(state.auditService.findById('audit-operation-user-001-2')?.correlationId).toBe(
      'history-b',
    );
  });

  it('assigns distinct event identities and correlations to multiple successful updates', async () => {
    const first = await fetch(`${baseUrl}/api/users/user-001`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'multi-a' },
      body: JSON.stringify({ credit_limit: 2500 }),
    });
    const firstBody = await first.json();
    const second = await fetch(`${baseUrl}/api/users/user-001`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'multi-b' },
      body: JSON.stringify({ credit_limit: 3000 }),
    });
    const secondBody = await second.json();
    expect(firstBody.audit.id).not.toBe(secondBody.audit.id);
    expect(firstBody.audit.operationId).not.toBe(secondBody.audit.operationId);
    expect(firstBody.audit.correlationId).toBe('multi-a');
    expect(secondBody.audit.correlationId).toBe('multi-b');
    expect(state.auditService.findById(firstBody.audit.id)).toEqual(firstBody.audit);
    expect(state.auditService.findById(secondBody.audit.id)).toEqual(secondBody.audit);
  });

  it('returns AUDIT_NOT_READY with no history and recovers on a later success', async () => {
    const failed = await fetch(`${baseUrl}/api/users/user-001?auditScenario=timing-failure`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'recover-a' },
      body: JSON.stringify({ credit_limit: 2500 }),
    });
    expect(failed.status).toBe(500);
    expect((await failed.json()).error.code).toBe('AUDIT_NOT_READY');
    expect(state.auditService.findById('audit-operation-user-001-1')).toBeUndefined();
    expect(state.users.findById('user-001')?.credit_limit).toBe(2500);

    const recovered = await fetch(`${baseUrl}/api/users/user-001`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'recover-b' },
      body: JSON.stringify({ credit_limit: 3000 }),
    });
    expect(recovered.status).toBe(200);
    const recoveredBody = await recovered.json();
    expect(recoveredBody.audit.operationId).toBe('operation-user-001-2');
    expect(recoveredBody.audit.correlationId).toBe('recover-b');
    expect(state.auditService.findById('audit-operation-user-001-1')).toBeUndefined();
    await state.auditService.flushPending();
    expect(state.auditService.findById('audit-operation-user-001-1')?.correlationId).toBe(
      'recover-a',
    );
  });

  it('fails when the historical and current credit limits are equal', async () => {
    const first = await fetch(`${baseUrl}/api/users/user-001`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'equal-a' },
      body: JSON.stringify({ credit_limit: 2500 }),
    });
    const firstBody = await first.json();
    const failed = await fetch(`${baseUrl}/api/users/user-001?auditScenario=timing-failure`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'equal-b' },
      body: JSON.stringify({ credit_limit: 2500 }),
    });
    expect(failed.status).toBe(500);
    expect((await failed.json()).error.code).toBe('AUDIT_NOT_READY');
    expect(state.auditService.findById(firstBody.audit.id)).toEqual(firstBody.audit);
    expect(state.auditService.findById('audit-operation-user-001-2')).toBeUndefined();
  });

  it('keeps the mounted prefix and dynamic route behavior explicit', async () => {
    const wrongPrefix = await fetch(`${baseUrl}/users/user-001`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ credit_limit: 1 }),
    });
    expect(wrongPrefix.status).toBe(404);
    const dynamic = await fetch(`${baseUrl}/api/dynamic-reports/report-1`);
    expect(await dynamic.json()).toEqual({
      route: 'dynamic-report',
      id: 'report-1',
      runtime: true,
    });
  });

  it('resets isolated state between test fixtures', () => {
    state.users.update('user-001', { credit_limit: 9999 });
    state.reset();
    expect(state.users.findById('user-001')?.credit_limit).toBe(1000);
  });
});
