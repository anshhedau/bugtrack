const request = require('supertest');
const { createApp } = require('../src/app');

const app = createApp();

describe('Health Endpoint', () => {
  it('GET /api/health returns 200 with connected database status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('bugtrack-api');
    expect(res.body.data.database.status).toBe('connected');
    expect(typeof res.body.data.uptimeSeconds).toBe('number');
  });

  it('GET /api/nonexistent returns 404 with standard error envelope', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
