import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../src/app.js';
import { closePool, query } from '../src/config/db.js';

let server;
let baseUrl;
const createdEmails = [];

const requestJson = async (path, { method = 'GET', token = null, body = null } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json();
  return { status: response.status, payload };
};

describe('Phase 2 API: Auth, Study Plans, Subjects, Topics & Ownership', () => {
  let userAToken;
  let userBToken;
  let planId;
  let subjectId;
  let topicId;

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

  it('registers two distinct users, prevents duplicates, and verifies login', async () => {
    const suffix = Date.now();
    const emailA = `phase2_a_${suffix}@revisem.test`;
    const emailB = `phase2_b_${suffix}@revisem.test`;
    createdEmails.push(emailA, emailB);

    const regA = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        name: 'Alice Learner',
        email: emailA,
        password: 'Password123!',
        defaultDailyCapacityMinutes: 90,
      },
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.payload.success, true);
    assert.ok(regA.payload.data.token);
    assert.equal(regA.payload.data.user.password_hash, undefined);
    userAToken = regA.payload.data.token;

    const dupA = await requestJson('/auth/register', {
      method: 'POST',
      body: { name: 'Alice Duplicate', email: emailA, password: 'Password123!' },
    });
    assert.equal(dupA.status, 409);

    const badLogin = await requestJson('/auth/login', {
      method: 'POST',
      body: { email: emailA, password: 'WrongPassword' },
    });
    assert.equal(badLogin.status, 401);

    const regB = await requestJson('/auth/register', {
      method: 'POST',
      body: { name: 'Bob Learner', email: emailB, password: 'Password123!' },
    });
    assert.equal(regB.status, 201);
    userBToken = regB.payload.data.token;

    const unauth = await requestJson('/auth/me');
    assert.equal(unauth.status, 401);

    const meRes = await requestJson('/auth/me', { token: userAToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.payload.data.user.email, emailA);
  });

  it('supports Study Plan CRUD and enforces ownership', async () => {
    const createRes = await requestJson('/plans', {
      method: 'POST',
      token: userAToken,
      body: {
        title: 'System Design Prep',
        description: 'Distributed systems and databases',
        targetDate: '2027-03-01',
        dailyCapacityMinutes: 120,
      },
    });
    assert.equal(createRes.status, 201);
    planId = createRes.payload.data.plan.id;

    const listRes = await requestJson('/plans', { token: userAToken });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.payload.data.plans.length, 1);

    // User B cannot view or modify User A's plan
    const forbiddenGet = await requestJson(`/plans/${planId}`, { token: userBToken });
    assert.equal(forbiddenGet.status, 404);

    const updateRes = await requestJson(`/plans/${planId}`, {
      method: 'PATCH',
      token: userAToken,
      body: { dailyCapacityMinutes: 150, isArchived: true },
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.payload.data.plan.daily_capacity_minutes, 150);
    assert.equal(updateRes.payload.data.plan.is_archived, true);

    const badUuid = await requestJson('/plans/not-a-uuid', { token: userAToken });
    assert.equal(badUuid.status, 400);
  });

  it('supports Subject and Topic CRUD and isolates cross-user access', async () => {
    const subjRes = await requestJson(`/plans/${planId}/subjects`, {
      method: 'POST',
      token: userAToken,
      body: { name: 'Databases', description: 'Indexing & Replication', color: '#0ea5e9' },
    });
    assert.equal(subjRes.status, 201);
    subjectId = subjRes.payload.data.subject.id;

    // User B cannot create a subject inside User A's plan
    const forbiddenSubj = await requestJson(`/plans/${planId}/subjects`, {
      method: 'POST',
      token: userBToken,
      body: { name: 'Intrusion' },
    });
    assert.equal(forbiddenSubj.status, 404);

    const topicRes = await requestJson(`/subjects/${subjectId}/topics`, {
      method: 'POST',
      token: userAToken,
      body: {
        name: 'B-Tree Indexes',
        description: 'Page splits and range scans',
        difficulty: 'HARD',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
    });
    assert.equal(topicRes.status, 201);
    topicId = topicRes.payload.data.topic.id;
    assert.equal(topicRes.payload.data.topic.difficulty, 'HARD');

    // User B cannot update User A's topic
    const forbiddenTopicPatch = await requestJson(`/topics/${topicId}`, {
      method: 'PATCH',
      token: userBToken,
      body: { isCompleted: true },
    });
    assert.equal(forbiddenTopicPatch.status, 404);

    const patchTopic = await requestJson(`/topics/${topicId}`, {
      method: 'PATCH',
      token: userAToken,
      body: { isCompleted: true, estimatedMinutes: 50 },
    });
    assert.equal(patchTopic.status, 200);
    assert.equal(patchTopic.payload.data.topic.is_completed, true);
    assert.ok(patchTopic.payload.data.topic.completed_at);

    const deleteTopic = await requestJson(`/topics/${topicId}`, {
      method: 'DELETE',
      token: userAToken,
    });
    assert.equal(deleteTopic.status, 200);

    const deleteSubject = await requestJson(`/subjects/${subjectId}`, {
      method: 'DELETE',
      token: userAToken,
    });
    assert.equal(deleteSubject.status, 200);

    const deletePlan = await requestJson(`/plans/${planId}`, {
      method: 'DELETE',
      token: userAToken,
    });
    assert.equal(deletePlan.status, 200);
  });
});
