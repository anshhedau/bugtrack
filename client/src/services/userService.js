import api from './api';

export async function fetchUsers(params = {}) {
  const cleaned = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const { data } = await api.get('/users', { params: cleaned });
  return data;
}

export async function fetchAssignableUsers() {
  const { data } = await api.get('/users/assignable');
  return data.data;
}

export async function updateUserRole(userId, role) {
  const { data } = await api.patch(`/users/${userId}/role`, { role });
  return data.data.user;
}

export async function updateUserStatus(userId, isActive) {
  const { data } = await api.patch(`/users/${userId}/status`, { isActive });
  return data.data.user;
}
