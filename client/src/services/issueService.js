import api from './api';

export async function fetchIssues(params = {}) {
  const cleaned = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const { data } = await api.get('/issues', { params: cleaned });
  return data;
}

export async function fetchIssueById(idOrKey) {
  const { data } = await api.get(`/issues/${idOrKey}`);
  return data.data;
}

export async function createIssue(payload) {
  const { data } = await api.post('/issues', payload);
  return data.data;
}

export async function updateIssue(idOrKey, payload) {
  const { data } = await api.patch(`/issues/${idOrKey}`, payload);
  return data.data;
}

export async function assignIssue(idOrKey, assigneeId) {
  const { data } = await api.patch(`/issues/${idOrKey}/assign`, { assigneeId });
  return data.data;
}

export async function deleteIssue(idOrKey) {
  const { data } = await api.delete(`/issues/${idOrKey}`);
  return data.data;
}
