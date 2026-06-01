import axios from 'axios';
import store from '../store';
import { logout } from '../store/userSlice';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    timeout: 10000,
    headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
    const token = store.getState().user.token;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Handle 401 globally
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            store.dispatch(logout());
        }
        return Promise.reject(err);
    }
);

export default api;

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    getMe: () => api.get('/auth/me'),
};

// ── Classrooms ────────────────────────────────────────────────────────────────
export const classroomAPI = {
    list: () => api.get('/classrooms'),
    get: (id) => api.get(`/classrooms/${id}`),
    create: (data) => api.post('/classrooms', data),
    join: (code) => api.post('/classrooms/join', { code }),
    start: (id) => api.patch(`/classrooms/${id}/start`),
    end: (id) => api.patch(`/classrooms/${id}/end`),
};

// ── Questions ─────────────────────────────────────────────────────────────────
export const questionAPI = {
    create: (data) => api.post('/questions', data),
    activate: (id) => api.patch(`/questions/${id}/activate`),
    respond: (id, data) => api.post(`/questions/${id}/respond`, data),
    results: (id) => api.get(`/questions/${id}/results`),
};

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsAPI = {
    get: (classId) => api.get(`/analytics/${classId}`),
    leaderboard: (classId) => api.get(`/analytics/${classId}/leaderboard`),
};
