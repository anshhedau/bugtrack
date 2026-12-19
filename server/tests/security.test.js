const request = require('supertest');
const { createApp } = require('../src/app');
const { sanitizeObjectKeys } = require('../src/utils/sanitize');

const app = createApp();

describe('Security Hardening (CodeZero audit fixes)', () => {
  it('sanitizeObjectKeys strips Mongo operators, dotted keys, and prototype-pollution keys', () => {
    const raw = JSON.parse(
      '{"name":"ok","$ne":"x","a.b":"y","__proto__":{"polluted":true},"constructor":{"bad":1},"prototype":{"bad":2},"nested":[{"$gt":1,"__proto__":{"x":1},"keep":"yes"}]}'
    );
    const cleaned = sanitizeObjectKeys(raw);

    expect(cleaned.name).toBe('ok');
    expect(cleaned.$ne).toBeUndefined();
    expect(cleaned['a.b']).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(cleaned, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(cleaned, 'constructor')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(cleaned, 'prototype')).toBe(false);
    expect(({}).polluted).toBeUndefined();
    expect(cleaned.nested[0]).toEqual({ keep: 'yes' });
  });

  it('rejects disallowed CORS origins with 403 CORS_BLOCKED', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('CORS_BLOCKED');
  });
});
