
import {
  loginApi,
  registerApi,
  getCurrentUserApi,
  logoutApi,
  forgotPasswordApi,
  resetPasswordApi,
  changePasswordApi,
  deleteAccountApi,
} from '../api/auth.api';

import { tokenStorage } from '../../../shared/api/token';

import type {
  AuthUser,
  LoginCredentials,
  RegisterData,
} from '../types/auth.types';

async function completeAuthentication(
  response: {
    user: {
      id: string;
      fullName: string;
      email: string;
    };
    accessToken: string;
    refreshToken: string;
  },
): Promise<AuthUser> {
  tokenStorage.setTokens(
    response.accessToken,
    response.refreshToken,
  );

  tokenStorage.setUser(response.user);

  try {
    const currentUserResponse = await getCurrentUserApi();
    const currentUser = currentUserResponse.user;

    const user: AuthUser = {
      id: currentUser.sub,
      fullName: response.user.fullName,
      email: currentUser.email,
      role: currentUser.role,
    };

    tokenStorage.setUser(user);

    return user;
  } catch (error) {
    tokenStorage.clear();
    throw error;
  }
}

export const authService = {
  login: async (credentials: LoginCredentials) => {
    const response = await loginApi(credentials);
    return completeAuthentication(response);
  },

  register: async (data: RegisterData) => {
    const response = await registerApi(data);
    return completeAuthentication(response);
  },

 
restoreSession: async (): Promise<AuthUser> => {
  const cachedUser = tokenStorage.getUser<AuthUser>();

  if (!tokenStorage.getAccessToken() || !cachedUser) {
    tokenStorage.clear();
    throw new Error('No active session');
  }

  const response = await getCurrentUserApi();

  const user: AuthUser = {
    id: response.user.sub,
    fullName: cachedUser.fullName,
    email: response.user.email,
    role: response.user.role,
  };

  tokenStorage.setUser(user);

  return user;
},

  logout: async () => {
    const refreshToken = tokenStorage.getRefreshToken();

    try {
      if (refreshToken) {
        await logoutApi(refreshToken);
      }
    } finally {
      tokenStorage.clear();
    }
  },

  forgotPassword: forgotPasswordApi,
  resetPassword: resetPasswordApi,
  changePassword: changePasswordApi,
  deleteAccount: deleteAccountApi,
};
