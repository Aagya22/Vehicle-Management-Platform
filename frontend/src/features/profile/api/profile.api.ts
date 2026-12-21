
import api from '../../../shared/api/axios';

import type {
  ProfileResponse,
  UpdateProfileData,
} from '../types/profile.types';

export const getProfileApi = async (): Promise<ProfileResponse> => {
  const response = await api.get<ProfileResponse>('/users/me');

  return response.data;
};

export const updateProfileApi = async (
  data: UpdateProfileData,
): Promise<ProfileResponse> => {
  const response = await api.patch<ProfileResponse>(
    '/users/me',
    data,
  );

  return response.data;
};

export const uploadProfilePictureApi = async (
  file: File,
): Promise<ProfileResponse> => {
  const formData = new FormData();

  formData.append('profilePicture', file);

  const response = await api.post<ProfileResponse>(
    '/users/me/profile-picture',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );

  return response.data;
};

export const removeProfilePictureApi =
  async (): Promise<ProfileResponse> => {
    const response = await api.delete<ProfileResponse>(
      '/users/me/profile-picture',
    );

    return response.data;
  };
