const request = require('supertest');
const { createApp } = require('../src/app');
const { createUserWithToken } = require('./helpers');

const app = createApp();

describe('Team Management (Users) API', () => {
  it('allows admin to update role and status with last-admin & self-deactivation guards', async () => {
    const admin = await createUserWithToken({ role: 'admin', email: 'admin@bugtrack.test' });
    const member = await createUserWithToken({ role: 'reporter', email: 'member@bugtrack.test' });

    // Non-admin cannot change roles
    const forbidRes = await request(app)
      .patch(`/api/users/${member.user._id}/role`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ role: 'admin' });
    expect(forbidRes.status).toBe(403);

    // Last admin cannot demote self
    const demoteLastAdmin = await request(app)
      .patch(`/api/users/${admin.user._id}/role`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'developer' });
    expect(demoteLastAdmin.status).toBe(400);
    expect(demoteLastAdmin.body.error.code).toBe('LAST_ADMIN_REQUIRED');

    // Admin cannot deactivate self
    const selfDeactivate = await request(app)
      .patch(`/api/users/${admin.user._id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);
    expect(selfDeactivate.body.error.code).toBe('SELF_DEACTIVATION_BLOCKED');

    // Admin can promote member and deactivate them
    const promoteRes = await request(app)
      .patch(`/api/users/${member.user._id}/role`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'developer' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.user.role).toBe('developer');

    const deactivateRes = await request(app)
      .patch(`/api/users/${member.user._id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.data.user.isActive).toBe(false);

    // List directory includes counts & pagination
    const listRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.pagination.total).toBe(2);
    expect(typeof listRes.body.data[0].openAssignedCount).toBe('number');
  });
});
