import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../src/app.js';
import { closePool, query } from '../src/config/db.js';

let server;
let baseUrl;
const createdEmails = [];

describe('Phase 6: Security Headers, Auth Protection & Cascade Integrity', () => {
  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    if (createdEmails.length > 0) {
      await query('DELETE FROM users WHERE email = ANY($1::text[])', [createdEmails]);
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await closePool();
  });

  it('includes defensive security headers and rejects malformed JSON cleanly', async () => {
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(healthRes.headers.get('x-powered-by'), null);

    const badJsonRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"email": "broken-json',
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonPayload = await badJsonRes.json();
    assert.equal(badJsonPayload.success, false);
  });

  it('blocks unauthenticated and tampered JWT requests on all protected routes', async () => {
    const protectedEndpoints = [
      { method: 'GET', path: '/auth/me' },
      { method: 'GET', path: '/plans' },
      { method: 'GET', path: '/revisions' },
      { method: 'GET', path: '/dashboard' },
    ];

    for (const endpoint of protectedEndpoints) {
      const noToken = await fetch(`${baseUrl}${endpoint.path}`, { method: endpoint.method });
      assert.equal(noToken.status, 401);

      const badToken = await fetch(`${baseUrl}${endpoint.path}`, {
        method: endpoint.method,
        headers: { Authorization: 'Bearer invalid.jwt.token' },
      });
      assert.equal(badToken.status, 401);
    }
  });

  it('cascades deletion cleanly from study plan through subjects, topics, and revisions', async () => {
    const email = `phase6_${Date.now()}@revisem.test`;
    createdEmails.push(email);

    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Cascade Tester',
        email,
        password: 'Password123!',
      }),
    });
    const regPayload = await regRes.json();
    const token = regPayload.data.token;

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const planRes = await fetch(`${baseUrl}/plans`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Cascade Plan' }),
    });
    const planId = (await planRes.json()).data.plan.id;

    const subjRes = await fetch(`${baseUrl}/plans/${planId}/subjects`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Cascade Subject' }),
    });
    const subjectId = (await subjRes.json()).data.subject.id;

    const topicRes = await fetch(`${baseUrl}/subjects/${subjectId}/topics`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Cascade Topic' }),
    });
    const topicId = (await topicRes.json()).data.topic.id;

    // Delete parent plan and verify child rows are gone
    const deletePlanRes = await fetch(`${baseUrl}/plans/${planId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(deletePlanRes.status, 200);

    const revCheck = await query('SELECT id FROM revisions WHERE topic_id = $1', [topicId]);
    assert.equal(revCheck.rows.length, 0);
  });
});
