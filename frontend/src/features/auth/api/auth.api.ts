
import api from '../../../shared/api/axios';

import type {
  AuthResponse,
  LoginCredentials,
  RegisterData,
  CurrentUserResponse,
  TokenResponse,
  ApiMessageResponse,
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

export const getCurrentUserApi = async () => {
  const response = await api.get<CurrentUserResponse>('/auth/me');

  return response.data;
};

export const refreshTokenApi = async (
  refreshToken: string,
) => {
  const response = await api.post<TokenResponse>(
    '/auth/refresh',
    { refreshToken },
  );

  return response.data;
};

export const logoutApi = async (
  refreshToken: string,
) => {
  const response = await api.post<ApiMessageResponse>(
    '/auth/logout',
    { refreshToken },
  );

  return response.data;
};

export const forgotPasswordApi = async (email: string) => {
  const response = await api.post<ApiMessageResponse>(
    '/auth/forgot-password',
    { email },
  );

  return response.data;
};

export const resetPasswordApi = async (
  token: string,
  newPassword: string,
) => {
  const response = await api.post<ApiMessageResponse>(
    '/auth/reset-password',
    { token, newPassword },
  );

  return response.data;
};

export const changePasswordApi = async (
  currentPassword: string,
  newPassword: string,
) => {
  const response = await api.patch<ApiMessageResponse>(
    '/auth/change-password',
    { currentPassword, newPassword },
  );

  return response.data;
};

export const deleteAccountApi = async (
  currentPassword: string,
) => {
  const response = await api.delete<ApiMessageResponse>(
    '/auth/account',
    { data: { currentPassword } },
  );

  return response.data;
};
