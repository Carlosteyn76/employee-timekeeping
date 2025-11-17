import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://timekeeping-app-production.up.railway.app/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getMe: () => api.get('/auth/me'),
  refreshToken: () => api.post('/auth/refresh'),
};

// Users API
export const usersAPI = {
  getAll: () => api.get('/users'),
  create: (userData) => api.post('/users', userData),
  update: (id, userData) => api.put(`/users/${id}`, userData),
  delete: (id) => api.delete(`/users/${id}`),
  resetPassword: (id, newPassword) => api.post(`/users/${id}/reset-password`, { newPassword }),
};

// Activities API
export const activitiesAPI = {
  getAll: () => api.get('/activities'),
  getAllAdmin: () => api.get('/activities/all'),
  create: (activityData) => api.post('/activities', activityData),
  update: (id, activityData) => api.put(`/activities/${id}`, activityData),
  delete: (id) => api.delete(`/activities/${id}`),
};

// Time Entries API
export const timeEntriesAPI = {
  getAll: (params) => api.get('/time-entries', { params }),
  getAllAdmin: (params) => api.get('/time-entries/all', { params }),
  getRunning: () => api.get('/time-entries/running'),
  start: (data) => api.post('/time-entries/start', data),
  pause: (id, notes) => api.put(`/time-entries/${id}/pause`, { notes }),
  resume: (id) => api.put(`/time-entries/${id}/resume`),
  stop: (id, notes) => api.put(`/time-entries/${id}/stop`, { notes }),
  complete: (id, notes) => api.put(`/time-entries/${id}/complete`, { notes }),
  updateNotes: (id, notes) => api.put(`/time-entries/${id}/notes`, { notes }),
};

// Reports API
export const reportsAPI = {
  getDailySummary: (date) => api.get(`/reports/daily/${date || ''}`),
  getWeeklyTimesheet: (weekStart) => api.get(`/reports/weekly/${weekStart || ''}`),
  getRangeReport: (params) => api.get('/reports/range', { params }),
  getUsersSummary: (params) => api.get('/reports/users-summary', { params }),
  getDashboard: () => api.get('/reports/dashboard'),
};

export default api;
