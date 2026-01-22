import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('inkpath_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('inkpath_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  verifyToken: () => api.get('/auth/verify'),
};

// User endpoints
export const userAPI = {
  getStats: () => api.get('/user/stats'),
  updateSettings: (data) => api.put('/user/settings', data),
};

// Manuscript endpoints
export const manuscriptAPI = {
  getAll: () => api.get('/manuscripts'),
  getOne: (id) => api.get(`/manuscripts/${id}`),
  create: (data) => api.post('/manuscripts', data),
  update: (id, data) => api.put(`/manuscripts/${id}`, data),
  delete: (id) => api.delete(`/manuscripts/${id}`),
  getNodes: (id) => api.get(`/manuscripts/${id}/nodes`),
};

// Editor endpoints
export const editorAPI = {
  getChapters: (manuscriptId) => api.get(`/editor/manuscripts/${manuscriptId}/chapters`),
  getChapter: (chapterId) => api.get(`/editor/chapters/${chapterId}`),
  createChapter: (manuscriptId, data) => api.post(`/editor/manuscripts/${manuscriptId}/chapters`, data),
  updateChapter: (chapterId, data) => api.put(`/editor/chapters/${chapterId}`, data),
  deleteChapter: (chapterId) => api.delete(`/editor/chapters/${chapterId}`),
};

// Streak endpoints
export const streakAPI = {
  getToday: () => api.get('/streak/today'),
  useFreeze: () => api.post('/streak/freeze'),
  getHistory: (days = 30) => api.get(`/streak/history?days=${days}`),
};

// League endpoints
export const leagueAPI = {
  getCurrent: () => api.get('/leagues/current'),
  join: () => api.post('/leagues/join'),
};

// AI endpoints
export const aiAPI = {
  getBible: (manuscriptId) => api.get(`/ai/manuscripts/${manuscriptId}/bible`),
  addBibleEntry: (manuscriptId, data) => api.post(`/ai/manuscripts/${manuscriptId}/bible`, data),
  roleplay: (manuscriptId, data) => api.post(`/ai/manuscripts/${manuscriptId}/roleplay`, data),
  checkConsistency: (manuscriptId, data) => api.post(`/ai/manuscripts/${manuscriptId}/consistency-check`, data),
};

export default api;
