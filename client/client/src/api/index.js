import api from './axios';

// Auth
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login:    (data) => api.post('/auth/login', data),
    me:       ()     => api.get('/auth/me'),
};

// Tasks
export const taskAPI = {
    getAll:   (params) => api.get('/tasks', { params }),
    getOne:   (id)     => api.get(`/tasks/${id}`),
    create:   (data)   => api.post('/tasks', data),
    update:   (id, data) => api.put(`/tasks/${id}`, data),
    complete: (id)     => api.patch(`/tasks/${id}/complete`),
    delete:   (id)     => api.delete(`/tasks/${id}`),
    updateAiAnalysis: (id, data) => api.put(`/tasks/${id}/ai-analysis`, data),
    getAiReport:      ()         => api.get('/tasks/ai-report'),
    getAiSchedule:    ()         => api.get('/tasks/ai-schedule'),
};

// Notifications
export const notificationAPI = {
    getAll: () => api.get('/notifications'),
};

// Tags
export const tagAPI = {
    getAll: () => api.get('/tags'),
    create: (data) => api.post('/tags', data),
};

// Projects
export const projectAPI = {
    getAll:  ()         => api.get('/projects'),
    create:  (data)     => api.post('/projects', data),
    update:  (id, data) => api.put(`/projects/${id}`, data),
    delete:  (id)       => api.delete(`/projects/${id}`),
};