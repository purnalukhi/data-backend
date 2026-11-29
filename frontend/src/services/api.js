import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api' : 'https://data-backend-rt11.onrender.com/api');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000, // 2 minutes — accounts for Render free tier cold start (up to 60s)
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response error interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.detail || error.message || 'An error occurred';
    console.error('API Error:', message);
    return Promise.reject(new Error(message));
  }
);

export const datasetsApi = {
  upload: (formData) => api.post('/datasets/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  paste: (data) => api.post('/datasets/paste', data),
  sample: (sampleId) => api.post('/datasets/sample', { sample_id: sampleId }),
  list: () => api.get('/datasets/'),
  get: (id, original = false) => api.get(`/datasets/${id}?original=${original}`),
  preview: (id, limit = 15, original = false) => api.get(`/datasets/${id}/preview?limit=${limit}&original=${original}`),
  downloadUrl: (id, format = 'csv', original = false) => `${API_BASE_URL}/datasets/${id}/download?format=${format}&original=${original}`,
  delete: (id) => api.delete(`/datasets/${id}`),
};

export const overviewApi = {
  get: (id, original = false) => api.get(`/overview/${id}?original=${original}`),
  table: (id, params) => api.get(`/overview/${id}/table`, { params }),
};

export const qualityApi = {
  get: (id, original = false) => api.get(`/quality/${id}?original=${original}`),
};

export const cleaningApi = {
  preview: (id, data) => api.post(`/cleaning/${id}/preview`, data),
  apply: (id, data) => api.post(`/cleaning/${id}/apply`, data),
  history: (id) => api.get(`/cleaning/${id}/history`),
  undo: (id) => api.post(`/cleaning/${id}/undo`),
  reset: (id) => api.post(`/cleaning/${id}/reset`),
};

export const edaApi = {
  overview: (id, original = false) => api.get(`/eda/${id}/overview?original=${original}`),
  statistics: (id, original = false) => api.get(`/eda/${id}/statistics?original=${original}`),
  univariate: (id, column, original = false) => api.get(`/eda/${id}/univariate?column=${encodeURIComponent(column)}&original=${original}`),
  bivariate: (id, x, y, original = false) => api.get(`/eda/${id}/bivariate?x=${encodeURIComponent(x)}&y=${encodeURIComponent(y)}&original=${original}`),
  multivariate: (id, original = false) => api.get(`/eda/${id}/multivariate?original=${original}`),
  correlation: (id, method = 'pearson', threshold = 0.0, original = false) =>
    api.get(`/eda/${id}/correlation?method=${method}&threshold=${threshold}&original=${original}`),
  outliers: (id, original = false) => api.get(`/eda/${id}/outliers?original=${original}`),
};

export const hypothesisApi = {
  generate: (id, goal) => api.post(`/hypothesis/generate/${id}`, { user_investigation_goal: goal }),
  test: (id, testData) => api.post(`/hypothesis/test/${id}`, testData),
  history: (id) => api.get(`/hypothesis/history/${id}`),
  correction: (pValues, method = 'benjamini_hochberg') => api.post(`/hypothesis/correction?method=${method}`, pValues),
};

export const featuresApi = {
  create: (id, data) => api.post(`/features/create/${id}`, data),
  extractDate: (id, data) => api.post(`/features/extract-date/${id}`, data),
  encode: (id, data) => api.post(`/features/encode/${id}`, data),
  columns: (id, data) => api.post(`/features/columns/${id}`, data),
  select: (id, data) => api.post(`/features/select/${id}`, data),
};

export const modelsApi = {
  detectTask: (id, targetCol) => api.post(`/models/detect-task/${id}`, { target_column: targetCol }),
  recommend: (id, targetCol) => api.post(`/models/recommend/${id}`, { target_column: targetCol }),
  train: (id, data) => api.post(`/models/train/${id}`, data),
  compare: (id) => api.get(`/models/compare/${id}`),
  predict: (id, data) => api.post(`/models/predict/${id}`, data),
  details: (modelId) => api.get(`/models/${modelId}/details`),
};

export const aiApi = {
  interpret: (data) => api.post('/ai/interpret', data),
  chat: (id, data) => api.post(`/ai/chat/${id}`, data),
};

export const reportsApi = {
  generate: (id, data) => api.post(`/reports/generate/${id}`, data),
  downloadUrl: (reportId) => `${API_BASE_URL}/reports/${reportId}/download`,
};

export const healthApi = {
  check: () => api.get('/health'),
};

export default api;
