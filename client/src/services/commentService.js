import api from './api';

export async function fetchComments(issueIdOrKey, params = {}) {
  const { data } = await api.get(`/issues/${issueIdOrKey}/comments`, { params });
  return data;
}

export async function addComment(issueIdOrKey, body) {
  const { data } = await api.post(`/issues/${issueIdOrKey}/comments`, { body });
  return data.data;
}

export async function updateComment(commentId, body) {
  const { data } = await api.patch(`/comments/${commentId}`, { body });
  return data.data;
}

export async function deleteComment(commentId) {
  const { data } = await api.delete(`/comments/${commentId}`);
  return data.data;
}
