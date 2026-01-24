/**
 * Simplified Follow/Unfollow Hooks
 * Wrapper around useSocial hooks for easier usage
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../services/supabase';

/**
 * Check if user is following another user
 * @param userId - Current user ID (follower)
 * @param targetUserId - Target user ID (being followed)
 * @returns boolean - true if following, false if not
 */
export function useIsFollowing(userId: string | undefined, targetUserId: string | undefined) {
  return useQuery({
    queryKey: ['isFollowing', userId, targetUserId],
    queryFn: async () => {
      if (!userId || !targetUserId) {
        return false;
      }

      const { data, error } = await supabase
        .from('follows')
        .select('id, created_at')
        .eq('follower_id', userId)
        .eq('following_id', targetUserId)
        .maybeSingle();

      if (error) throw error;

      return !!data;
    },
    enabled: !!userId && !!targetUserId && userId !== targetUserId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

/**
 * Follow/unfollow toggle mutation
 * Handles both follow and unfollow in a single mutation
 */
export function useFollowToggle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      targetUserId,
    }: {
      userId: string;
      targetUserId: string;
    }) => {
      // Check if already following
      const { data: existing } = await supabase
        .from('follows')
        .select('id')
        .eq('follower_id', userId)
        .eq('following_id', targetUserId)
        .maybeSingle();

      if (existing) {
        // Unfollow - delete the follow relationship
        const { error } = await supabase
          .from('follows')
          .delete()
          .eq('follower_id', userId)
          .eq('following_id', targetUserId);

        if (error) throw error;
        return { action: 'unfollowed' as const };
      } else {
        // Follow - create new follow relationship
        const { error } = await supabase.from('follows').insert({
          follower_id: userId,
          following_id: targetUserId,
        });

        if (error) throw error;
        return { action: 'followed' as const };
      }
    },

    // Optimistic update - instant UI feedback
    onMutate: async ({ userId, targetUserId }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({
        queryKey: ['isFollowing', userId, targetUserId],
      });

      // Snapshot the previous value
      const previousValue = queryClient.getQueryData([
        'isFollowing',
        userId,
        targetUserId,
      ]);

      // Optimistically toggle the value
      queryClient.setQueryData(
        ['isFollowing', userId, targetUserId],
        (old: boolean | undefined) => !old
      );

      return { previousValue };
    },

    // Rollback on error
    onError: (error, variables, context) => {
      if (context?.previousValue !== undefined) {
        queryClient.setQueryData(
          ['isFollowing', variables.userId, variables.targetUserId],
          context.previousValue
        );
      }
    },

    // Refetch related queries after mutation settles
    onSettled: (data, error, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['isFollowing', variables.userId, variables.targetUserId],
      });
      queryClient.invalidateQueries({
        queryKey: ['followerCount', variables.targetUserId],
      });
      queryClient.invalidateQueries({
        queryKey: ['followingCount', variables.userId],
      });
      queryClient.invalidateQueries({
        queryKey: ['followers', variables.targetUserId],
      });
      queryClient.invalidateQueries({
        queryKey: ['following', variables.userId],
      });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
      queryClient.invalidateQueries({ queryKey: ['activityFeed'] });
    },
  });
}

/**
 * Get follower count for a user
 * @param userId - User ID to get follower count for
 */
export function useFollowerCount(userId: string | undefined) {
  return useQuery({
    queryKey: ['followerCount', userId],
    queryFn: async () => {
      if (!userId) return 0;

      const { count, error } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', userId);

      if (error) throw error;

      return count || 0;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Get following count for a user
 * @param userId - User ID to get following count for
 */
export function useFollowingCount(userId: string | undefined) {
  return useQuery({
    queryKey: ['followingCount', userId],
    queryFn: async () => {
      if (!userId) return 0;

      const { count, error } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', userId);

      if (error) throw error;

      return count || 0;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
