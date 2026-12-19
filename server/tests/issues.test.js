const request = require('supertest');
const { createApp } = require('../src/app');
const Comment = require('../src/models/Comment');
const Activity = require('../src/models/Activity');
const { createUserWithToken } = require('./helpers');

const app = createApp();

describe('Issues API & RBAC', () => {
  it('creates issues with sequential BT keys and logs activity', async () => {
    const { token } = await createUserWithToken({ role: 'reporter' });

    const first = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'API timeout on report generation',
        description: 'Generating annual PDF report exceeds 30s timeout threshold.',
        type: 'bug',
        priority: 'high',
        labels: ['Reports', 'API', 'api']
      });

    expect(first.status).toBe(201);
    expect(first.body.data.key).toBe('BT-1');
    expect(first.body.data.labels).toEqual(['reports', 'api']);

    const second = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Database replica lag alert',
        description: 'Secondary node fell 12 seconds behind primary during backfill.',
        type: 'incident',
        priority: 'critical',
        severity: 'sev1'
      });

    expect(second.status).toBe(201);
    expect(second.body.data.key).toBe('BT-2');

    const activitiesRes = await request(app)
      .get(`/api/issues/${first.body.data.key}/activities`)
      .set('Authorization', `Bearer ${token}`);
    expect(activitiesRes.status).toBe(200);
    expect(activitiesRes.body.data[0].action).toBe('issue_created');
  });

  it('supports search, filtering, priority sorting, and pagination', async () => {
    const { token } = await createUserWithToken({ role: 'manager' });

    const payloadList = [
      { title: 'Low CSS spacing issue', description: 'Footer padding off by 4px on mobile.', priority: 'low', type: 'bug' },
      { title: 'Critical payment outage', description: 'Stripe webhook returns HTTP 500.', priority: 'critical', type: 'incident' },
      { title: 'High latency checkout', description: 'Cart calculation takes over 3 seconds.', priority: 'high', type: 'incident' }
    ];

    for (const item of payloadList) {
      await request(app).post('/api/issues').set('Authorization', `Bearer ${token}`).send(item);
    }

    const filtered = await request(app)
      .get('/api/issues?type=incident&sortBy=priority&sortOrder=desc&page=1&limit=1')
      .set('Authorization', `Bearer ${token}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].priority).toBe('critical');
    expect(filtered.body.pagination.total).toBe(2);
    expect(filtered.body.pagination.totalPages).toBe(2);

    const searched = await request(app)
      .get('/api/issues?search=Stripe')
      .set('Authorization', `Bearer ${token}`);
    expect(searched.status).toBe(200);
    expect(searched.body.data).toHaveLength(1);
    expect(searched.body.data[0].title).toContain('payment outage');
  });

  it('enforces RBAC for status changes, assignment, and deletion', async () => {
    const reporter = await createUserWithToken({ role: 'reporter', email: 'rep@bugtrack.test' });
    const dev = await createUserWithToken({ role: 'developer', email: 'dev@bugtrack.test' });
    const manager = await createUserWithToken({ role: 'manager', email: 'mgr@bugtrack.test' });

    const created = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${reporter.token}`)
      .send({
        title: 'Login redirect loop on Chrome',
        description: 'Expired refresh token causes infinite redirect back to /login.'
      });

    const issueId = created.body.data._id;

    // Reporter cannot change status
    const repStatus = await request(app)
      .patch(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${reporter.token}`)
      .send({ status: 'in_progress' });
    expect(repStatus.status).toBe(403);

    // Reporter cannot delete
    const repDelete = await request(app)
      .delete(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${reporter.token}`);
    expect(repDelete.status).toBe(403);

    // Developer can self-assign unassigned issue
    const devAssign = await request(app)
      .patch(`/api/issues/${issueId}/assign`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ assigneeId: dev.user._id.toString() });
    expect(devAssign.status).toBe(200);
    expect(devAssign.body.data.assignee._id).toBe(dev.user._id.toString());

    // Assigned developer can move status to resolved (sets resolvedAt)
    const devResolve = await request(app)
      .patch(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'resolved' });
    expect(devResolve.status).toBe(200);
    expect(devResolve.body.data.resolvedAt).toBeTruthy();

    // Add a comment then verify manager delete cascades comments & issue-scoped activities
    await request(app)
      .post(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ body: 'Root cause fixed in auth interceptor.' });

    const deleteRes = await request(app)
      .delete(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${manager.token}`);
    expect(deleteRes.status).toBe(200);

    expect(await Comment.countDocuments({ issue: issueId })).toBe(0);
    expect(await Activity.countDocuments({ issue: issueId })).toBe(0);
  });

  it('returns 422 for invalid issue ID parameter format', async () => {
    const { token } = await createUserWithToken({ role: 'reporter' });
    const res = await request(app)
      .get('/api/issues/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });
});
