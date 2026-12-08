
import api from '../../../shared/api/axios';
import type {
  AuthResponse,
  LoginCredentials,
  RegisterData,
} from '../types/auth.types';

export const loginApi = async (
  credentials: LoginCredentials,
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(
    '/auth/login',
    credentials,
  );

  return response.data;
};

export const registerApi = async (
  data: RegisterData,
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(
    '/auth/register',
    data,
  );

  return response.data;
};

export const logoutApi = async (): Promise<void> => {
  await api.post('/auth/logout');
};

export const getCurrentUserApi = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};
