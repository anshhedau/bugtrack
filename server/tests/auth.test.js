const request = require('supertest');
const { createApp } = require('../src/app');
const { createUserWithToken } = require('./helpers');

const app = createApp();

describe('Authentication API', () => {
  it('registers a new user and enforces least-privilege reporter role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Engineer',
      email: 'alice@bugtrack.test',
      password: 'Password123',
      role: 'admin' // Attempted privilege escalation must be ignored
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('alice@bugtrack.test');
    expect(res.body.data.user.role).toBe('reporter');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(typeof res.body.data.token).toBe('string');
  });

  it('rejects duplicate email registration with 409', async () => {
    await createUserWithToken({ email: 'dup@bugtrack.test' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'dup@bugtrack.test',
      password: 'Password123'
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('rejects weak passwords with 422 validation error', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Weak Pass',
      email: 'weak@bugtrack.test',
      password: 'short'
    });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it('logs in valid user and rejects wrong password', async () => {
    await createUserWithToken({ email: 'login@bugtrack.test', passwordHash: 'ValidPass1' });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'login@bugtrack.test',
      password: 'ValidPass1'
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeDefined();

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'login@bugtrack.test',
      password: 'WrongPassword1'
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('blocks deactivated accounts from logging in or using existing JWT', async () => {
    const { token } = await createUserWithToken({
      email: 'inactive@bugtrack.test',
      passwordHash: 'ValidPass1',
      isActive: false
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'inactive@bugtrack.test',
      password: 'ValidPass1'
    });
    expect(loginRes.status).toBe(403);
    expect(loginRes.body.error.code).toBe('ACCOUNT_INACTIVE');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(403);
  });

  it('rejects missing or invalid JWT tokens on protected routes', async () => {
    const missingRes = await request(app).get('/api/auth/me');
    expect(missingRes.status).toBe(401);

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.real.token');
    expect(invalidRes.status).toBe(401);
  });

  it('updates own profile without allowing role changes and updates password', async () => {
    const { token } = await createUserWithToken({
      email: 'profile@bugtrack.test',
      passwordHash: 'OldPass123',
      role: 'reporter'
    });

    const patchRes = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Name', jobTitle: 'QA Engineer', role: 'admin' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.user.name).toBe('Updated Name');
    expect(patchRes.body.data.user.role).toBe('reporter');

    const pwRes = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'OldPass123', newPassword: 'NewPass456' });
    expect(pwRes.status).toBe(200);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'profile@bugtrack.test',
      password: 'NewPass456'
    });
    expect(loginRes.status).toBe(200);
  });
});
