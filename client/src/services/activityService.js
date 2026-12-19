import api from './api';

export async function fetchActivities(params = {}) {
  const cleaned = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const { data } = await api.get('/activities', { params: cleaned });
  return data;
}

export async function fetchIssueActivities(issueIdOrKey, params = {}) {
  const { data } = await api.get(`/issues/${issueIdOrKey}/activities`, { params });
  return data;
}
