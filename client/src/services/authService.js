import api from './api';

export async function loginRequest(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  return data.data;
}

export async function registerRequest(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data.data;
}

export async function fetchMeRequest() {
  const { data } = await api.get('/auth/me');
  return data.data.user;
}

export async function updateProfileRequest(payload) {
  const { data } = await api.patch('/auth/me', payload);
  return data.data.user;
}

export async function changePasswordRequest(payload) {
  const { data } = await api.patch('/auth/password', payload);
  return data.data;
}
