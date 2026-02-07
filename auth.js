// auth.js - نسخه اصلاح شده
import api from './api';

export const login = async (username, password) => {
  try {
    // استفاده از api.js که از axios استفاده می‌کند
    const response = await api.post('/auth/login', {
      username: username,
      password: password
    });
    return response;  // axios خودش response.data را برمی‌گرداند
  } catch (error) {
    throw error;
  }
};

export const logout = () => {
  localStorage.removeItem('token');
};

export const getCurrentUser = async (token) => {
  try {
    // استفاده از api instance که توکن را اضافه می‌کند
    const response = await api.get('/auth/me');
    return response;
  } catch (error) {
    throw error;
  }
};