/**
 * Authentication API calls
 */

import apiClient from './client';
import { LoginRequest, LoginResponse } from '../../types/api';

/**
 * Authenticate with Google ID token
 */
export const loginWithGoogle = async (idToken: string): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>('/auth/google', {
    id_token: idToken,
  } as LoginRequest);

  return response.data;
};
