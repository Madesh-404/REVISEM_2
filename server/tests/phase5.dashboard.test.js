import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import app from '../src/app.js';
import { closePool, query } from '../src/config/db.js';
import { addDaysToIsoDate, getTodayDateString } from '../src/services/revisionEngine.js';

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

describe('Phase 5 API: Dashboard Live Analytics & Workload Summary', () => {
  let token;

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

  it('requires authentication and returns accurate live metrics from PostgreSQL', async () => {
    const unauth = await requestJson('/dashboard');
    assert.equal(unauth.status, 401);

    const email = `phase5_${Date.now()}@revisem.test`;
    createdEmails.push(email);

    const reg = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        name: 'Dashboard Tester',
        email,
        password: 'Password123!',
        defaultDailyCapacityMinutes: 60,
      },
    });
    token = reg.payload.data.token;

    const todayIso = getTodayDateString();
    const tomorrowIso = addDaysToIsoDate(todayIso, 1);

    // Empty dashboard check
    const emptyDash = await requestJson(`/dashboard?today=${todayIso}`, { token });
    assert.equal(emptyDash.status, 200);
    assert.equal(emptyDash.payload.data.overview.totalPlans, 0);
    assert.equal(emptyDash.payload.data.workload7Days.length, 7);

    // Populate plan -> subject -> 2 topics (one completed, one poor recall revision)
    const planRes = await requestJson('/plans', {
      method: 'POST',
      token,
      body: { title: 'ML Prep', dailyCapacityMinutes: 60 },
    });
    const planId = planRes.payload.data.plan.id;

    const subjRes = await requestJson(`/plans/${planId}/subjects`, {
      method: 'POST',
      token,
      body: { name: 'Linear Algebra', color: '#0ea5e9' },
    });
    const subjectId = subjRes.payload.data.subject.id;

    const topic1Res = await requestJson(`/subjects/${subjectId}/topics`, {
      method: 'POST',
      token,
      body: {
        name: 'Eigenvalues',
        difficulty: 'HARD',
        priority: 'HIGH',
        estimatedMinutes: 45,
        today: todayIso,
      },
    });
    const revId = topic1Res.payload.data.scheduledRevision.id;

    // Complete first revision with POOR recall -> schedules next revision for tomorrow + flags attention
    await requestJson(`/revisions/${revId}/complete`, {
      method: 'POST',
      token,
      body: { recallRating: 'POOR', notes: 'Need more practice', today: todayIso },
    });

    // Second topic (already completed)
    await requestJson(`/subjects/${subjectId}/topics`, {
      method: 'POST',
      token,
      body: {
        name: 'Dot Product',
        difficulty: 'EASY',
        priority: 'LOW',
        estimatedMinutes: 20,
        isCompleted: true,
      },
    });

    const liveDash = await requestJson(`/dashboard?today=${todayIso}`, { token });
    assert.equal(liveDash.status, 200);

    const data = liveDash.payload.data;
    assert.equal(data.overview.totalPlans, 1);
    assert.equal(data.overview.totalSubjects, 1);
    assert.equal(data.overview.totalTopics, 2);
    assert.equal(data.overview.completedTopics, 1);
    assert.equal(data.overview.progressPercent, 50);

    assert.equal(data.revisionSummary.completedCount, 1);
    assert.equal(data.revisionSummary.recallBreakdown.poor, 1);
    assert.equal(data.revisionSummary.upcomingCount, 1);

    // Tomorrow slot in 7-day workload should show 45 min
    const tomorrowSlot = data.workload7Days.find((d) => d.date === tomorrowIso);
    assert.ok(tomorrowSlot);
    assert.equal(tomorrowSlot.scheduledMinutes, 45);
    assert.equal(tomorrowSlot.taskCount, 1);

    // Attention topics should surface Eigenvalues due to POOR recall
    assert.equal(data.attentionTopics.length, 1);
    assert.equal(data.attentionTopics[0].topic_name, 'Eigenvalues');
    assert.equal(data.attentionTopics[0].poor_count, 1);

    // Recent activity should include the revision records
    assert.ok(data.recentActivity.length >= 2);
  });
});
