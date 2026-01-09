import React, { createContext, useState, useEffect, useContext } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { authService } from '../services/auth';
import { User } from '../types';
import { logger } from '../utils/logger';

interface AuthContextType {
  user: SupabaseUser | null;
  userProfile: User | null;
  loading: boolean;
  profileLoading: boolean;
  profileError: string | null;
  signUp: (email: string, password: string, username: string, displayName: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signInWithApple: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      logger.debug('[AuthContext] Initializing auth state...');

      try {
        setLoading(true);

        // Check for existing session
        const { user, error } = await authService.getCurrentUser();
        logger.debug('[AuthContext] Current user check:', user ? `User ID: ${user.id}` : 'No user');

        if (error) {
          logger.error('[AuthContext] Error getting current user:', error);
        }

        // Only update state if component is still mounted
        if (!mounted) return;

        setUser(user);

        // Fetch profile if user exists
        if (user) {
          await fetchUserProfileSafe(user.id, mounted);
        }
      } catch (error) {
        logger.error('[AuthContext] Auth initialization error:', error);

        if (mounted) {
          setUser(null);
          setUserProfile(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    // Helper function to safely fetch profile with mounted check
    const fetchUserProfileSafe = async (userId: string, isMounted: boolean) => {
      if (!isMounted) return;

      logger.debug('[AuthContext] Fetching user profile for:', userId);
      setProfileLoading(true);
      setProfileError(null);

      try {
        const { profile, error } = await authService.getUserProfile(userId);

        if (!isMounted) return;

        if (error) {
          logger.error('[AuthContext] Error fetching profile:', error);
          setProfileError(error);
          setUserProfile(null);
        } else if (profile) {
          logger.debug('[AuthContext] Profile fetched successfully:', {
            id: profile.id,
            username: profile.username,
            display_name: profile.display_name,
          });
          setUserProfile(profile);
          setProfileError(null);
        } else {
          logger.warn('[AuthContext] No profile found for user:', userId);
          setProfileError('Profile not found');
          setUserProfile(null);
        }
      } catch (err: any) {
        logger.error('[AuthContext] Exception fetching profile:', err);
        if (isMounted) {
          setProfileError(err.message || 'Failed to fetch profile');
          setUserProfile(null);
        }
      } finally {
        if (isMounted) {
          setProfileLoading(false);
          setLoading(false);
        }
      }
    };

    // Initialize auth
    initializeAuth();

    // Listen for auth changes
    const { data: authListener } = authService.onAuthStateChange(async (user) => {
      // Only update if component is still mounted
      if (!mounted) return;

      logger.debug('[AuthContext] Auth state changed:', user ? `User ID: ${user.id}` : 'User signed out');

      setUser(user);

      if (user) {
        await fetchUserProfileSafe(user.id, mounted);
      } else {
        setUserProfile(null);
        setProfileError(null);
      }
      setLoading(false);
    });

    // Cleanup function
    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []); // Empty dependency array - only run once

  const fetchUserProfile = async (userId: string) => {
    logger.debug('[AuthContext] Fetching user profile for:', userId);
    setProfileLoading(true);
    setProfileError(null);

    try {
      const { profile, error } = await authService.getUserProfile(userId);

      if (error) {
        logger.error('[AuthContext] Error fetching profile:', error);
        setProfileError(error);
        setUserProfile(null);
      } else if (profile) {
        logger.debug('[AuthContext] Profile fetched successfully:', {
          id: profile.id,
          username: profile.username,
          display_name: profile.display_name,
        });
        setUserProfile(profile);
        setProfileError(null);
      } else {
        logger.warn('[AuthContext] No profile found for user:', userId);
        setProfileError('Profile not found');
        setUserProfile(null);
      }
    } catch (err: any) {
      logger.error('[AuthContext] Exception fetching profile:', err);
      setProfileError(err.message || 'Failed to fetch profile');
      setUserProfile(null);
    } finally {
      setProfileLoading(false);
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    logger.debug('[AuthContext] Manual profile refresh requested');
    if (user) {
      await fetchUserProfile(user.id);
    } else {
      logger.warn('[AuthContext] Cannot refresh profile - no user logged in');
    }
  };

  const signUp = async (email: string, password: string, username: string, displayName: string) => {
    const { error } = await authService.signUpWithEmail(email, password, username, displayName);
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await authService.signInWithEmail(email, password);
    return { error };
  };

  const signInWithGoogle = async () => {
    const { error } = await authService.signInWithGoogle();
    return { error };
  };

  const signInWithApple = async () => {
    const { error } = await authService.signInWithApple();
    return { error };
  };

  const signOut = async () => {
    await authService.signOut();
    setUser(null);
    setUserProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        profileLoading,
        profileError,
        signUp,
        signIn,
        signInWithGoogle,
        signInWithApple,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
