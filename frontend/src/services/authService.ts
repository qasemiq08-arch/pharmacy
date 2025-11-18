import api from './api';
import type { User } from '../types';

interface AuthResponse {
  success: boolean;
  token: string;
  data?: User;
}

export const login = async (credentials: any): Promise<AuthResponse> => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const register = async (userData: any): Promise<AuthResponse> => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

export const getMe = async (tokenOverride?: string): Promise<{ success: boolean; data: User }> => {
  const token = tokenOverride || localStorage.getItem('token');
  const response = await api.get('/auth/me', {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return response.data;
};
