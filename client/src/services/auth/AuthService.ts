/**
 * Authentication service
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { loginWithGoogle } from '../api/auth';
import { STORAGE_KEYS, GOOGLE_WEB_CLIENT_ID } from '../../config';
import { User } from '../../types/entities';

/**
 * Initialize Google Sign-In
 */
export const initializeGoogleSignIn = () => {
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    offlineAccess: false,
  });
};

/**
 * Sign in with Google
 */
export const signInWithGoogle = async (): Promise<{
  user: User;
  token: string;
}> => {
  try {
    // Check if Google Play services are available
    await GoogleSignin.hasPlayServices();

    // Sign in with Google
    const googleUser = await GoogleSignin.signIn();

    if (!googleUser.data?.idToken) {
      throw new Error('No ID token received from Google');
    }

    // Authenticate with backend
    const response = await loginWithGoogle(googleUser.data.idToken);

    // Store access token
    await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, response.access_token);

    // Store user info
    const user: User = {
      id: response.user.id,
      google_sub: '', // Not needed on client
      email: response.user.email,
      name: response.user.name,
      picture_url: response.user.picture_url,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));

    console.log('[Auth] Sign in successful:', user.email);

    return {
      user,
      token: response.access_token,
    };
  } catch (error) {
    console.error('[Auth] Sign in failed:', error);
    throw error;
  }
};

/**
 * Sign out
 */
export const signOut = async (): Promise<void> => {
  try {
    // Sign out from Google
    await GoogleSignin.signOut();

    // Clear local storage
    await AsyncStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    await AsyncStorage.removeItem(STORAGE_KEYS.USER);

    console.log('[Auth] Sign out successful');
  } catch (error) {
    console.error('[Auth] Sign out failed:', error);
    throw error;
  }
};

/**
 * Get current user from storage
 */
export const getCurrentUser = async (): Promise<User | null> => {
  try {
    const userJson = await AsyncStorage.getItem(STORAGE_KEYS.USER);

    if (!userJson) {
      return null;
    }

    return JSON.parse(userJson) as User;
  } catch (error) {
    console.error('[Auth] Failed to get current user:', error);
    return null;
  }
};

/**
 * Get access token from storage
 */
export const getAccessToken = async (): Promise<string | null> => {
  return await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = async (): Promise<boolean> => {
  const token = await getAccessToken();
  return token !== null;
};
