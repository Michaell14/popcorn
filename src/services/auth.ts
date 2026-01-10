import { supabase } from './supabase';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { File } from 'expo-file-system';
import { User } from '../types';
import { logger } from '../utils/logger';

WebBrowser.maybeCompleteAuthSession();

export const authService = {
  async signUpWithEmail(email: string, password: string, username: string, displayName: string) {
    try {
      // Sign up with metadata - the trigger will create the profile automatically
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username,
            display_name: displayName,
          },
        },
      });

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error('No user returned from signup');

      return { user: authData.user, error: null };
    } catch (error: any) {
      return { user: null, error: error.message };
    }
  },

  async signInWithEmail(email: string, password: string) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return { user: data.user, error: null };
    } catch (error: any) {
      return { user: null, error: error.message };
    }
  },

  async signInWithGoogle() {
    try {
      const redirectUrl = AuthSession.makeRedirectUri();

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
        },
      });

      if (error) throw error;

      if (data.url) {
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectUrl
        );

        if (result.type === 'success') {
          const url = result.url;
          // Extract tokens from URL and set session
          // This is handled automatically by Supabase in most cases
        }
      }

      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  },

  async signInWithApple() {
    try {
      const redirectUrl = AuthSession.makeRedirectUri();

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: {
          redirectTo: redirectUrl,
        },
      });

      if (error) throw error;

      if (data.url) {
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectUrl
        );

        if (result.type === 'success') {
          const url = result.url;
          // Extract tokens from URL and set session
        }
      }

      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  },

  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  },

  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return { user, error: null };
    } catch (error: any) {
      return { user: null, error: error.message };
    }
  },

  async getUserProfile(userId: string): Promise<{ profile: User | null; error: string | null }> {
    try {
      logger.debug('[authService] Fetching profile from Supabase for user:', userId);

      // Use maybeSingle() instead of single() to handle missing profiles gracefully
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        logger.error('[authService] Supabase error fetching profile:', error);
        return { profile: null, error: error.message };
      }

      if (!data) {
        logger.warn('[authService] No profile found in database for user:', userId);
        logger.warn('[authService] Attempting to create profile from auth metadata...');

        // Try to create profile from user metadata
        const { data: { user } } = await supabase.auth.getUser();

        if (user?.user_metadata) {
          const username = user.user_metadata.username || `user_${userId.substring(0, 8)}`;
          const displayName = user.user_metadata.display_name || 'User';

          logger.debug('[authService] Creating profile with:', { username, displayName });

          const { data: newProfile, error: createError } = await supabase
            .from('users')
            .insert({
              id: userId,
              username,
              display_name: displayName,
            })
            .select()
            .maybeSingle();

          if (createError) {
            logger.error('[authService] Failed to create profile:', createError);
            return {
              profile: null,
              error: 'Profile not found. Please contact support or try creating a new account.',
            };
          }

          if (newProfile) {
            logger.debug('[authService] Profile created successfully:', newProfile);
            return { profile: newProfile as User, error: null };
          }
        }

        return {
          profile: null,
          error: 'Profile not found in database. Please try signing out and signing in again.',
        };
      }

      logger.debug('[authService] Profile data received:', {
        id: data.id,
        username: data.username,
        display_name: data.display_name,
      });

      return { profile: data as User, error: null };
    } catch (error: any) {
      logger.error('[authService] Exception in getUserProfile:', error);
      return { profile: null, error: error.message };
    }
  },

  onAuthStateChange(callback: (user: any) => void) {
    return supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user ?? null);
    });
  },

  async uploadAvatar(userId: string, uri: string, fileExtension: string = 'jpg') {
    try {
      logger.debug('[authService] Starting avatar upload for user:', userId);
      logger.debug('[authService] Image URI:', uri);
      logger.debug('[authService] File extension:', fileExtension);

      // Validate URI
      if (!uri || !uri.startsWith('file://')) {
        throw new Error('Invalid file URI');
      }

      // Create file path: userId/avatar.{ext}
      const filePath = `${userId}/avatar.${fileExtension}`;

      // Use new expo-file-system File API (non-deprecated)
      logger.debug('[authService] Reading file as base64 using new File API...');

      // Create a File instance from the URI
      const file = new File(uri);

      // Read as base64 using the new API
      const base64 = await file.base64();

      if (!base64 || base64.length === 0) {
        throw new Error('Failed to read file - empty base64 string');
      }

      logger.debug('[authService] File read as base64, length:', base64.length);

      // Convert base64 to Uint8Array for upload
      logger.debug('[authService] Converting base64 to binary...');

      // Decode base64 to binary string
      let binaryString: string;
      try {
        // Try using global atob (should be available via react-native-url-polyfill)
        binaryString = atob(base64);
      } catch (e) {
        logger.error('[authService] atob not available, using Buffer fallback');
        // Fallback to Buffer if atob is not available
        binaryString = Buffer.from(base64, 'base64').toString('binary');
      }

      // Convert binary string to Uint8Array
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      logger.debug('[authService] Binary data prepared, size:', bytes.length, 'bytes');

      // Upload to Supabase Storage
      logger.debug('[authService] Uploading to Supabase Storage...');
      const { data, error } = await supabase.storage
        .from('avatars')
        .upload(filePath, bytes, {
          contentType: `image/${fileExtension}`,
          upsert: true, // Replace existing avatar
        });

      if (error) {
        logger.error('[authService] Supabase upload error:', error);
        throw new Error(`Upload failed: ${error.message}`);
      }

      logger.debug('[authService] Upload successful, path:', data?.path);

      // Get public URL with cache-busting parameter
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // Add timestamp to bust cache
      const urlWithCacheBust = `${publicUrl}?t=${Date.now()}`;

      logger.debug('[authService] Public URL generated:', urlWithCacheBust);

      return { url: urlWithCacheBust, error: null };
    } catch (error: any) {
      logger.error('[authService] Error uploading avatar:', error);
      logger.error('[authService] Error stack:', error.stack);
      return { url: null, error: error.message || 'Failed to upload avatar' };
    }
  },

  async updateProfile(userId: string, updates: Partial<User>) {
    try {
      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;
      return { profile: data as User, error: null };
    } catch (error: any) {
      logger.error('[authService] Error updating profile:', error);
      return { profile: null, error: error.message };
    }
  },
};
