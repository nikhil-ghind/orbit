/**
 * Authentication context provider
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  signInWithGoogle,
  signOut as authSignOut,
  getCurrentUser,
  isAuthenticated as checkAuth,
  initializeGoogleSignIn,
} from '../services/auth/AuthService';
import { User } from '../types/entities';
import { initDatabase, clearDatabase } from '../services/db/init';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Initialize on mount
    const initialize = async () => {
      try {
        // Initialize Google Sign-In
        initializeGoogleSignIn();

        // Initialize database
        initDatabase();

        // Check if user is authenticated
        const authenticated = await checkAuth();

        if (authenticated) {
          const currentUser = await getCurrentUser();
          setUser(currentUser);
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error('[AuthContext] Initialization failed:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initialize();
  }, []);

  const signIn = async () => {
    try {
      setIsLoading(true);

      const { user: signedInUser } = await signInWithGoogle();

      setUser(signedInUser);
      setIsAuthenticated(true);

      console.log('[AuthContext] User signed in:', signedInUser.email);
    } catch (error) {
      console.error('[AuthContext] Sign in failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setIsLoading(true);

      await authSignOut();

      // Clear local database
      clearDatabase();

      setUser(null);
      setIsAuthenticated(false);

      console.log('[AuthContext] User signed out');
    } catch (error) {
      console.error('[AuthContext] Sign out failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
