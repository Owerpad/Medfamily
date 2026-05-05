import api from './api';

export const authService = {
  register: async (login, password, role = 'user', pinCode = null, profile = {}) => {
    const data = { login, password, role };
    if (role === 'admin' && pinCode) {
      data.pin_code = pinCode;
    }
    // Add profile fields
    if (profile.age) data.age = profile.age;
    if (profile.gender) data.gender = profile.gender;
    if (profile.height) data.height = profile.height;
    if (profile.weight) data.weight = profile.weight;
    return api.post('/api/auth/register', data);
  },

  login: async (login, password) => {
    const formData = new URLSearchParams();
    formData.append('username', login);
    formData.append('password', password);
    return api.post('/api/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },

  refreshToken: async (refreshToken) => {
    return api.post('/api/auth/refresh', { refresh_token: refreshToken });
  },

  logout: async (refreshToken) => {
    try {
      return await api.post('/api/auth/logout', { refresh_token: refreshToken });
    } catch (error) {
      // Ignore errors during logout
      console.error('Logout error:', error);
    }
  },

  logoutAll: async (refreshToken) => {
    try {
      return await api.post('/api/auth/logout/all', { refresh_token: refreshToken });
    } catch (error) {
      console.error('Logout all error:', error);
    }
  },

  getCurrentUser: async () => {
    return api.get('/api/auth/me');
  },

  // Admin services
  getAllUsers: () => api.get('/api/admin/users'),
  updateUserRole: (userId, role) => api.put(`/api/admin/users/${userId}/role`, { role }),
  deleteUser: (userId) => api.delete(`/api/admin/users/${userId}`),
};

export const profileService = {
  getAll: () => api.get('/api/profiles'),
  create: (data) => api.post('/api/profiles', data),
  update: (id, data) => api.put(`/api/profiles/${id}`, data),
  delete: (id) => api.delete(`/api/profiles/${id}`),
};

export const medicationService = {
  getAll: () => api.get('/api/medications'),
  create: (data) => api.post('/api/medications', data),
  delete: (id) => api.delete(`/api/medications/${id}`),
};

export const reminderService = {
  getAll: (profileId) => api.get('/api/reminders', { params: { profile_id: profileId } }),
  create: (data) => api.post('/api/reminders', data),
  update: (id, data) => api.put(`/api/reminders/${id}`, data),
  delete: (id) => api.delete(`/api/reminders/${id}`),
};

export const dailyLogService = {
  getDailyLog: (profileId, date) =>
    api.get('/api/daily-log', { params: { profile_id: profileId, date_str: date } }),
  check: (data) => api.post('/api/daily-log/check', data),
};
