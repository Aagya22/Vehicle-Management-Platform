
export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: 'customer' | 'owner' | 'admin';
  profilePictureUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileResponse {
  message: string;
  user: UserProfile;
}

export interface UpdateProfileData {
  fullName: string;
}
