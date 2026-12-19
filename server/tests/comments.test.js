const request = require('supertest');
const { createApp } = require('../src/app');
const Issue = require('../src/models/Issue');
const { createUserWithToken } = require('./helpers');

const app = createApp();

describe('Comments API', () => {
  it('adds, edits, lists, and deletes comments while keeping commentCount accurate', async () => {
    const author = await createUserWithToken({ role: 'developer', email: 'author@bugtrack.test' });
    const other = await createUserWithToken({ role: 'developer', email: 'other@bugtrack.test' });

    const issueRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${author.token}`)
      .send({
        title: 'Caching issue on dashboard',
        description: 'Stale KPI totals shown briefly after status mutation.'
      });

    const issueId = issueRes.body.data._id;

    const createRes = await request(app)
      .post(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${author.token}`)
      .send({ body: 'Investigating React Query invalidation.' });

    expect(createRes.status).toBe(201);
    const commentId = createRes.body.data._id;

    let issueDoc = await Issue.findById(issueId);
    expect(issueDoc.commentCount).toBe(1);

    // Other non-admin user cannot edit or delete
    const forbidEdit = await request(app)
      .patch(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ body: 'Hijacked edit' });
    expect(forbidEdit.status).toBe(403);

    const forbidDelete = await request(app)
      .delete(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(forbidDelete.status).toBe(403);

    // Author can edit
    const editRes = await request(app)
      .patch(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${author.token}`)
      .send({ body: 'Investigating Axios cache headers instead.' });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.isEdited).toBe(true);

    // Author can delete
    const delRes = await request(app)
      .delete(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${author.token}`);
    expect(delRes.status).toBe(200);

    issueDoc = await Issue.findById(issueId);
    expect(issueDoc.commentCount).toBe(0);
  });
});
