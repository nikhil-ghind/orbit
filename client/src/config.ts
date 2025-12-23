/**
 * App configuration
 */

// API Configuration
export const API_URL = __DEV__
  ? 'http://10.0.2.2:8000' // Android emulator (points to host machine)
  : 'https://your-app.koyeb.app'; // Production (update after deployment)

// Google OAuth Configuration
export const GOOGLE_WEB_CLIENT_ID = '154418139016-mdk713vv3m17dt0gqd8fcflm8f4ik6ic.apps.googleusercontent.com';

// App Configuration
export const APP_NAME = 'Orbit';
export const APP_VERSION = '1.0.0';

// Storage Keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: '@orbit/access_token',
  USER: '@orbit/user',
  SYNC_CURSOR: '@orbit/sync_cursor',
} as const;

// Database Configuration
export const DB_NAME = 'orbit.db';
export const DB_VERSION = 1;
