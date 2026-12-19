import api from './api';

export async function fetchAnalyticsSummary() {
  const { data } = await api.get('/analytics/summary');
  return data.data;
}
