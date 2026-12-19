const request = require('supertest');
const { createApp } = require('../src/app');
const { createUserWithToken } = require('./helpers');

const app = createApp();

describe('Analytics API', () => {
  it('computes accurate KPI totals, breakdowns, workload, and 14-day trend', async () => {
    const manager = await createUserWithToken({ role: 'manager', email: 'mgr@bugtrack.test' });
    const dev = await createUserWithToken({ role: 'developer', email: 'dev@bugtrack.test' });

    await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Critical DB deadlock',
        description: 'Concurrent writes cause deadlock in orders table.',
        type: 'incident',
        priority: 'critical',
        assignee: dev.user._id.toString()
      });

    const second = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${manager.token}`)
      .send({
        title: 'Typo in onboarding tooltip',
        description: 'Minor grammar typo in step two helper tooltip.',
        type: 'bug',
        priority: 'low'
      });

    await request(app)
      .patch(`/api/issues/${second.body.data._id}`)
      .set('Authorization', `Bearer ${manager.token}`)
      .send({ status: 'resolved' });

    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${manager.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totals.total).toBe(2);
    expect(res.body.data.totals.open).toBe(1);
    expect(res.body.data.totals.resolved).toBe(1);
    expect(res.body.data.totals.criticalOpen).toBe(1);
    expect(res.body.data.trend).toHaveLength(14);
    expect(res.body.data.workload).toHaveLength(1);
    expect(res.body.data.workload[0].openCount).toBe(1);
    expect(Array.isArray(res.body.data.recentActivities)).toBe(true);
  });
});
