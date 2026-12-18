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

describe('Phase 4 API: Revision Scheduling, Overdue, Capacity & Adaptive Engine', () => {
  let userAToken;
  let userBToken;
  let planId;
  let subjectId;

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

  it('auto-schedules initial revision on topic creation and flags overload without dropping schedules', async () => {
    const suffix = Date.now();
    const emailA = `phase4_a_${suffix}@revisem.test`;
    const emailB = `phase4_b_${suffix}@revisem.test`;
    createdEmails.push(emailA, emailB);

    const regA = await requestJson('/auth/register', {
      method: 'POST',
      body: {
        name: 'Adaptive User',
        email: emailA,
        password: 'Password123!',
        defaultDailyCapacityMinutes: 60,
      },
    });
    assert.equal(regA.status, 201);
    userAToken = regA.payload.data.token;

    const regB = await requestJson('/auth/register', {
      method: 'POST',
      body: { name: 'Other User', email: emailB, password: 'Password123!' },
    });
    assert.equal(regB.status, 201);
    userBToken = regB.payload.data.token;

    const planRes = await requestJson('/plans', {
      method: 'POST',
      token: userAToken,
      body: { title: 'Algorithms', dailyCapacityMinutes: 60 },
    });
    planId = planRes.payload.data.plan.id;

    const subjRes = await requestJson(`/plans/${planId}/subjects`, {
      method: 'POST',
      token: userAToken,
      body: { name: 'Graph Theory' },
    });
    subjectId = subjRes.payload.data.subject.id;

    const todayIso = getTodayDateString();
    const tomorrowIso = addDaysToIsoDate(todayIso, 1);

    const topic1Res = await requestJson(`/subjects/${subjectId}/topics`, {
      method: 'POST',
      token: userAToken,
      body: {
        name: 'Dijkstra Algorithm',
        difficulty: 'MEDIUM',
        priority: 'HIGH',
        estimatedMinutes: 40,
        today: todayIso,
      },
    });
    assert.equal(topic1Res.status, 201);
    assert.ok(topic1Res.payload.data.scheduledRevision);
    assert.equal(
      topic1Res.payload.data.scheduledRevision.scheduled_date.slice(0, 10),
      tomorrowIso
    );
    assert.equal(topic1Res.payload.data.overloadWarning, null);

    // Second topic pushes tomorrow to 85 min (> 60 min capacity) -> preserved + overloadWarning returned
    const topic2Res = await requestJson(`/subjects/${subjectId}/topics`, {
      method: 'POST',
      token: userAToken,
      body: {
        name: 'Bellman-Ford',
        difficulty: 'HARD',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
        today: todayIso,
      },
    });
    assert.equal(topic2Res.status, 201);
    assert.ok(topic2Res.payload.data.scheduledRevision);
    assert.equal(topic2Res.payload.data.overloadWarning.isOverloaded, true);
    assert.equal(topic2Res.payload.data.overloadWarning.excessMinutes, 25);
  });

  it('handles overdue persistence, start/complete adaptive interval, skip, reschedule, and ownership', async () => {
    const todayIso = getTodayDateString();
    const yesterdayIso = addDaysToIsoDate(todayIso, -1);

    const listRes = await requestJson(`/revisions?today=${todayIso}`, { token: userAToken });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.payload.data.groups.upcoming.length, 2);

    const [firstRev, secondRev] = listRes.payload.data.groups.upcoming;

    // Cross-user isolation check
    const forbiddenStart = await requestJson(`/revisions/${firstRev.id}/start`, {
      method: 'POST',
      token: userBToken,
    });
    assert.equal(forbiddenStart.status, 404);

    // Reschedule first revision to yesterday so it becomes overdue
    const reschedRes = await requestJson(`/revisions/${firstRev.id}/reschedule`, {
      method: 'PATCH',
      token: userAToken,
      body: { scheduledDate: yesterdayIso },
    });
    assert.equal(reschedRes.status, 200);

    const overdueCheck = await requestJson(`/revisions?today=${todayIso}`, { token: userAToken });
    assert.equal(overdueCheck.payload.data.groups.overdue.length, 1);
    assert.equal(overdueCheck.payload.data.groups.overdue[0].id, firstRev.id);

    // Start then complete first revision with EXCELLENT recall
    const startRes = await requestJson(`/revisions/${firstRev.id}/start`, {
      method: 'POST',
      token: userAToken,
    });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.payload.data.revision.status, 'IN_PROGRESS');

    const completeRes = await requestJson(`/revisions/${firstRev.id}/complete`, {
      method: 'POST',
      token: userAToken,
      body: {
        recallRating: 'EXCELLENT',
        notes: 'Solved shortest path edge cases cleanly.',
        today: todayIso,
      },
    });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.payload.data.completedRevision.status, 'COMPLETED');
    assert.ok(completeRes.payload.data.nextRevision);
    assert.ok(completeRes.payload.data.adaptiveSummary.nextIntervalDays >= 4);

    // Skip second revision
    const skipRes = await requestJson(`/revisions/${secondRev.id}/skip`, {
      method: 'POST',
      token: userAToken,
    });
    assert.equal(skipRes.status, 200);
    assert.equal(skipRes.payload.data.revision.status, 'SKIPPED');
  });
});
