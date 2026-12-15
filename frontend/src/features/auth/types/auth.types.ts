
export type UserRole = 'customer' | 'owner' | 'admin';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  fullName: string;
  email: string;
  password: string;
  role: 'customer' | 'owner';
}

export interface AuthResponse {
  message: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  accessToken: string;
  refreshToken: string;
}

export interface CurrentUserResponse {
  message: string;
  user: {
    sub: string;
    email: string;
    role: UserRole;
  };
}

export interface TokenResponse {
  message: string;
  accessToken: string;
  refreshToken: string;
}

export interface ApiMessageResponse {
  message: string;
}
