
import {
  loginApi,
  registerApi,
  logoutApi,
} from '../api/auth.api';

import type {
  LoginCredentials,
  RegisterData,
} from '../types/auth.types';

export const authService = {
  login: (credentials: LoginCredentials) =>
    loginApi(credentials),

  register: (data: RegisterData) =>
    registerApi(data),

  logout: () =>
    logoutApi(),
};
