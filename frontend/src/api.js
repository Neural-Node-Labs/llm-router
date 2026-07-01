const BASE = '/api/admin';

function getToken() {
  return localStorage.getItem('router_admin_token');
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  login: (username, password) => request('/login', { method: 'POST', body: { username, password }, auth: false }),
  me: () => request('/me'),
  changePassword: (currentPassword, newPassword) => request('/change-password', { method: 'POST', body: { currentPassword, newPassword } }),

  stats: () => request('/stats'),

  listLlms: () => request('/llms'),
  createLlm: (payload) => request('/llms', { method: 'POST', body: payload }),
  updateLlm: (id, payload) => request(`/llms/${id}`, { method: 'PUT', body: payload }),
  deleteLlm: (id) => request(`/llms/${id}`, { method: 'DELETE' }),
  reorderLlms: (order) => request('/llms/reorder', { method: 'POST', body: { order } }),
  healthCheck: (id) => request(`/llms/${id}/health-check`, { method: 'POST' }),
  healthCheckAll: () => request('/llms/health-check-all', { method: 'POST' }),

  listApiKeys: () => request('/api-keys'),
  createApiKey: (name) => request('/api-keys', { method: 'POST', body: { name } }),
  toggleApiKey: (id) => request(`/api-keys/${id}/toggle`, { method: 'PUT' }),
  deleteApiKey: (id) => request(`/api-keys/${id}`, { method: 'DELETE' }),

  listLogs: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
    return request(`/logs?${qs.toString()}`);
  },
  getLog: (id) => request(`/logs/${id}`),

  chat: (messages, llmId) => request('/chat', { method: 'POST', body: { messages, llm_id: llmId } }),
};

export { getToken };
