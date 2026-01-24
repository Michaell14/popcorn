import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import {
  searchUsers,
  getFriendshipStatus,
  sendFriendRequest,
  acceptFriendRequest,
  removeFriend,
  getFriends,
  getPendingRequests,
  blockUser,
  toggleLike,
  addComment,
  getPostComments,
  deleteComment,
  followUser,
  unfollowUser,
  isFollowing,
  getFollowersCount,
  getFollowingCount,
  getFollowers,
  getFollowing,
} from '../services/social';
import { getActivityFeed, getFollowedUsersFeed } from '../services/activityFeed';
import type { FriendshipStatus, ActivityFeedItem, PostComment } from '../types';
import { logger } from '../utils/logger';

/**
 * Hook to search for users with explicit search trigger
 * Now returns all users matching search, keeping existing useQuery for compatibility
 * @param query - Search query (only searches when query changes)
 * @param currentUserId - Current user ID
 */
export function useUserSearch(query: string, currentUserId: string) {
  return useQuery({
    queryKey: ['user-search', query, currentUserId],
    queryFn: async () => {
      if (!query || query.trim().length === 0) {
        return [];
      }
      const result = await searchUsers(query, currentUserId);
      return result.users;
    },
    enabled: query.trim().length >= 2, // Only search if query is at least 2 characters
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to search for users using mutation (for explicit search button/Enter trigger)
 * @returns Mutation object with mutate function that takes { query, currentUserId }
 */
export function useUserSearchMutation() {
  return useMutation({
    mutationFn: async ({ query, currentUserId }: { query: string; currentUserId: string }) => {
      if (!query || query.trim().length < 2) {
        throw new Error('Search query must be at least 2 characters');
      }
      const result = await searchUsers(query, currentUserId);
      if (result.error) {
        throw new Error(result.error);
      }
      return result.users;
    },
  });
}

/**
 * Hook to get friendship status with a user
 * @param currentUserId - Current user ID
 * @param targetUserId - Target user ID
 */
export function useFriendshipStatus(currentUserId: string | undefined, targetUserId: string | undefined) {
  return useQuery({
    queryKey: ['friendship-status', currentUserId, targetUserId],
    queryFn: async () => {
      if (!currentUserId || !targetUserId) {
        return { status: 'none' as FriendshipStatus, error: null };
      }
      return await getFriendshipStatus(currentUserId, targetUserId);
    },
    enabled: !!currentUserId && !!targetUserId && currentUserId !== targetUserId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

/**
 * Hook to send a friend request
 * @param currentUserId - Current user ID
 */
export function useSendFriendRequest(currentUserId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: string) => {
      return await sendFriendRequest(currentUserId, targetUserId);
    },
    onMutate: async (targetUserId) => {
      // Optimistic update
      const queryKey = ['friendship-status', currentUserId, targetUserId];
      await queryClient.cancelQueries({ queryKey });

      const previousStatus = queryClient.getQueryData(queryKey);

      queryClient.setQueryData(queryKey, {
        status: 'pending_sent' as FriendshipStatus,
        error: null,
      });

      return { previousStatus, targetUserId };
    },
    onError: (_err, targetUserId, context) => {
      // Revert optimistic update on error
      if (context?.previousStatus) {
        queryClient.setQueryData(
          ['friendship-status', currentUserId, targetUserId],
          context.previousStatus
        );
      }
    },
    onSuccess: (_data, targetUserId) => {
      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: ['friendship-status', currentUserId, targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['friends', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
    },
  });
}

/**
 * Hook to accept a friend request
 * @param currentUserId - Current user ID
 */
export function useAcceptFriendRequest(currentUserId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: string) => {
      return await acceptFriendRequest(currentUserId, targetUserId);
    },
    onMutate: async (targetUserId) => {
      // Optimistic update
      const queryKey = ['friendship-status', currentUserId, targetUserId];
      await queryClient.cancelQueries({ queryKey });

      const previousStatus = queryClient.getQueryData(queryKey);

      queryClient.setQueryData(queryKey, {
        status: 'friends' as FriendshipStatus,
        error: null,
      });

      return { previousStatus, targetUserId };
    },
    onError: (_err, targetUserId, context) => {
      // Revert optimistic update on error
      if (context?.previousStatus) {
        queryClient.setQueryData(
          ['friendship-status', currentUserId, targetUserId],
          context.previousStatus
        );
      }
    },
    onSuccess: (_data, targetUserId) => {
      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: ['friendship-status', currentUserId, targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['friends', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['pending-requests', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
    },
  });
}

/**
 * Hook to remove a friend or cancel a friend request
 * @param currentUserId - Current user ID
 */
export function useRemoveFriend(currentUserId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: string) => {
      return await removeFriend(currentUserId, targetUserId);
    },
    onMutate: async (targetUserId) => {
      // Optimistic update
      const queryKey = ['friendship-status', currentUserId, targetUserId];
      await queryClient.cancelQueries({ queryKey });

      const previousStatus = queryClient.getQueryData(queryKey);

      queryClient.setQueryData(queryKey, {
        status: 'none' as FriendshipStatus,
        error: null,
      });

      return { previousStatus, targetUserId };
    },
    onError: (_err, targetUserId, context) => {
      // Revert optimistic update on error
      if (context?.previousStatus) {
        queryClient.setQueryData(
          ['friendship-status', currentUserId, targetUserId],
          context.previousStatus
        );
      }
    },
    onSuccess: (_data, targetUserId) => {
      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: ['friendship-status', currentUserId, targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['friends', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
    },
  });
}

/**
 * Hook to get user's friends
 * @param userId - User ID
 */
export function useFriends(userId: string | undefined) {
  return useQuery({
    queryKey: ['friends', userId],
    queryFn: async () => {
      if (!userId) {
        return [];
      }
      const result = await getFriends(userId);
      return result.friends;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to get pending friend requests
 * @param userId - Current user ID
 */
export function usePendingRequests(userId: string | undefined) {
  return useQuery({
    queryKey: ['pending-requests', userId],
    queryFn: async () => {
      if (!userId) {
        return [];
      }
      const result = await getPendingRequests(userId);
      return result.requests;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchInterval: 1000 * 60, // Refetch every minute
  });
}

/**
 * Hook to block a user
 * @param currentUserId - Current user ID
 */
export function useBlockUser(currentUserId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: string) => {
      return await blockUser(currentUserId, targetUserId);
    },
    onMutate: async (targetUserId) => {
      // Optimistic update
      const queryKey = ['friendship-status', currentUserId, targetUserId];
      await queryClient.cancelQueries({ queryKey });

      const previousStatus = queryClient.getQueryData(queryKey);

      queryClient.setQueryData(queryKey, {
        status: 'blocked' as FriendshipStatus,
        error: null,
      });

      return { previousStatus, targetUserId };
    },
    onError: (_err, targetUserId, context) => {
      // Revert optimistic update on error
      if (context?.previousStatus) {
        queryClient.setQueryData(
          ['friendship-status', currentUserId, targetUserId],
          context.previousStatus
        );
      }
    },
    onSuccess: (_data, targetUserId) => {
      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: ['friendship-status', currentUserId, targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['friends', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
    },
  });
}

/**
 * Hook to fetch the activity feed with social counts
 * @param limit - Number of activities to fetch (default: 20)
 * @param userId - Current user ID to check if they've liked posts (optional)
 */
export function useActivityFeed(limit: number = 20, userId?: string) {
  return useQuery({
    queryKey: ['activity-feed', limit, userId],
    queryFn: async () => {
      const result = await getActivityFeed(limit, userId);
      return result.activities;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchInterval: 1000 * 60 * 5, // Refetch every 5 minutes
  });
}

/**
 * Hook to toggle like on a post with optimistic updates
 * @param activityId - Activity post ID
 * @param userId - Current user ID
 */
export function useToggleLike(activityId: string, userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      return await toggleLike(activityId, userId);
    },
    onMutate: async () => {
      // Cancel ALL outgoing refetches for activity-feed and followed-users-feed queries
      await queryClient.cancelQueries({ queryKey: ['activity-feed'] });
      await queryClient.cancelQueries({ queryKey: ['followed-users-feed'] });

      // Get all matching query cache entries (there could be multiple with different limit/userId)
      const queryCache = queryClient.getQueryCache();
      const activityFeedQueries = queryCache.findAll({ queryKey: ['activity-feed'] });
      const followedUsersFeedQueries = queryCache.findAll({ queryKey: ['followed-users-feed'] });

      // Store previous data for all matching queries
      const previousData: any[] = [];

      // Helper function to update activity items
      const updateActivityItem = (item: ActivityFeedItem) => {
        if (item.id === activityId) {
          const isCurrentlyLiked = item.is_liked || false;
          return {
            ...item,
            is_liked: !isCurrentlyLiked,
            likes_count: isCurrentlyLiked
              ? Math.max(0, (item.likes_count || 1) - 1)
              : (item.likes_count || 0) + 1,
          };
        }
        return item;
      };

      // Optimistically update ALL matching activity-feed queries
      activityFeedQueries.forEach((query) => {
        const queryKey = query.queryKey;
        const oldData = queryClient.getQueryData(queryKey);

        if (oldData) {
          // Store for potential rollback
          previousData.push({ queryKey, data: oldData });

          // Optimistically update this query
          queryClient.setQueryData(queryKey, (old: any) => {
            if (!old || !Array.isArray(old)) return old;
            return old.map(updateActivityItem);
          });
        }
      });

      // Optimistically update ALL matching followed-users-feed queries
      followedUsersFeedQueries.forEach((query) => {
        const queryKey = query.queryKey;
        const oldData = queryClient.getQueryData(queryKey);

        if (oldData) {
          // Store for potential rollback
          previousData.push({ queryKey, data: oldData });

          // Optimistically update this query
          queryClient.setQueryData(queryKey, (old: any) => {
            if (!old || !Array.isArray(old)) return old;
            return old.map(updateActivityItem);
          });
        }
      });

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      // Revert ALL optimistic updates on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }

      // Show error toast (optional)
      logger.error('[useToggleLike] Failed to toggle like:', _err);
    },
    onSettled: () => {
      // Invalidate ALL activity-feed and followed-users-feed queries to ensure eventual consistency
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
    },
  });
}

/**
 * Hook to fetch comments for a post
 * @param activityId - Activity post ID
 */
export function usePostComments(activityId: string) {
  return useQuery({
    queryKey: ['post-comments', activityId],
    queryFn: async () => {
      const result = await getPostComments(activityId);
      return result.comments;
    },
    staleTime: 1000 * 60, // 1 minute
  });
}

/**
 * Hook to add a comment with optimistic updates
 * @param activityId - Activity post ID
 * @param userId - Current user ID
 */
export function useAddComment(activityId: string, userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (text: string) => {
      return await addComment(activityId, userId, text);
    },
    onMutate: async (text) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['post-comments', activityId] });
      await queryClient.cancelQueries({ queryKey: ['activity-feed'] });

      // Snapshot the previous value
      const previousComments = queryClient.getQueryData(['post-comments', activityId]);

      // Create optimistic comment
      const optimisticComment: PostComment = {
        id: 'temp-' + Date.now(),
        activity_id: activityId,
        user_id: userId,
        text,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Optimistically update comments list
      queryClient.setQueryData(['post-comments', activityId], (old: any) => {
        return [...(old || []), optimisticComment];
      });

      // Get all matching activity-feed queries and update comment count
      const queryCache = queryClient.getQueryCache();
      const activityFeedQueries = queryCache.findAll({ queryKey: ['activity-feed'] });
      const previousFeedData: any[] = [];

      activityFeedQueries.forEach((query) => {
        const queryKey = query.queryKey;
        const oldData = queryClient.getQueryData(queryKey);

        if (oldData) {
          previousFeedData.push({ queryKey, data: oldData });

          queryClient.setQueryData(queryKey, (old: any) => {
            if (!old || !Array.isArray(old)) return old;
            return old.map((item: ActivityFeedItem) => {
              if (item.id === activityId) {
                return {
                  ...item,
                  comments_count: (item.comments_count || 0) + 1,
                };
              }
              return item;
            });
          });
        }
      });

      return { previousComments, previousFeedData };
    },
    onError: (_err, _text, context) => {
      // Revert optimistic comment addition
      if (context?.previousComments) {
        queryClient.setQueryData(['post-comments', activityId], context.previousComments);
      }

      // Revert ALL feed updates
      if (context?.previousFeedData) {
        context.previousFeedData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }

      logger.error('[useAddComment] Failed to add comment:', _err);
    },
    onSettled: () => {
      // Invalidate to ensure eventual consistency
      queryClient.invalidateQueries({ queryKey: ['post-comments', activityId] });
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
    },
  });
}

/**
 * Hook to delete a comment
 * @param activityId - Activity post ID
 * @param userId - Current user ID
 */
export function useDeleteComment(activityId: string, userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (commentId: string) => {
      return await deleteComment(commentId, userId);
    },
    onSuccess: () => {
      // Invalidate to refresh the list
      queryClient.invalidateQueries({ queryKey: ['post-comments', activityId] });
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
    },
  });
}

// ============================================================
// FOLLOW SYSTEM HOOKS
// ============================================================

/**
 * Hook to follow a user with optimistic updates
 * @param currentUserId - Current user ID (follower)
 */
export function useFollowUser(currentUserId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: string) => {
      return await followUser(currentUserId, targetUserId);
    },
    onMutate: async (targetUserId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['is-following', currentUserId, targetUserId] });
      await queryClient.cancelQueries({ queryKey: ['followers-count', targetUserId] });
      await queryClient.cancelQueries({ queryKey: ['following-count', currentUserId] });

      // Snapshot previous values
      const previousIsFollowing = queryClient.getQueryData(['is-following', currentUserId, targetUserId]);
      const previousFollowersCount = queryClient.getQueryData(['followers-count', targetUserId]);
      const previousFollowingCount = queryClient.getQueryData(['following-count', currentUserId]);

      // Optimistically update
      queryClient.setQueryData(['is-following', currentUserId, targetUserId], {
        isFollowing: true,
        error: null,
      });

      queryClient.setQueryData(['followers-count', targetUserId], (old: any) => ({
        count: (old?.count || 0) + 1,
        error: null,
      }));

      queryClient.setQueryData(['following-count', currentUserId], (old: any) => ({
        count: (old?.count || 0) + 1,
        error: null,
      }));

      return { previousIsFollowing, previousFollowersCount, previousFollowingCount, targetUserId };
    },
    onError: (_err, targetUserId, context) => {
      // Revert optimistic updates
      if (context?.previousIsFollowing !== undefined) {
        queryClient.setQueryData(
          ['is-following', currentUserId, targetUserId],
          context.previousIsFollowing
        );
      }
      if (context?.previousFollowersCount !== undefined) {
        queryClient.setQueryData(
          ['followers-count', targetUserId],
          context.previousFollowersCount
        );
      }
      if (context?.previousFollowingCount !== undefined) {
        queryClient.setQueryData(
          ['following-count', currentUserId],
          context.previousFollowingCount
        );
      }
      logger.error('[useFollowUser] Failed to follow user:', _err);
    },
    onSuccess: (_data, targetUserId) => {
      // Invalidate queries to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['is-following', currentUserId, targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['followers-count', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['following-count', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['followers', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['following', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
    },
  });
}

/**
 * Hook to unfollow a user with optimistic updates
 * @param currentUserId - Current user ID (follower)
 */
export function useUnfollowUser(currentUserId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: string) => {
      return await unfollowUser(currentUserId, targetUserId);
    },
    onMutate: async (targetUserId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['is-following', currentUserId, targetUserId] });
      await queryClient.cancelQueries({ queryKey: ['followers-count', targetUserId] });
      await queryClient.cancelQueries({ queryKey: ['following-count', currentUserId] });

      // Snapshot previous values
      const previousIsFollowing = queryClient.getQueryData(['is-following', currentUserId, targetUserId]);
      const previousFollowersCount = queryClient.getQueryData(['followers-count', targetUserId]);
      const previousFollowingCount = queryClient.getQueryData(['following-count', currentUserId]);

      // Optimistically update
      queryClient.setQueryData(['is-following', currentUserId, targetUserId], {
        isFollowing: false,
        error: null,
      });

      queryClient.setQueryData(['followers-count', targetUserId], (old: any) => ({
        count: Math.max(0, (old?.count || 1) - 1),
        error: null,
      }));

      queryClient.setQueryData(['following-count', currentUserId], (old: any) => ({
        count: Math.max(0, (old?.count || 1) - 1),
        error: null,
      }));

      return { previousIsFollowing, previousFollowersCount, previousFollowingCount, targetUserId };
    },
    onError: (_err, targetUserId, context) => {
      // Revert optimistic updates
      if (context?.previousIsFollowing !== undefined) {
        queryClient.setQueryData(
          ['is-following', currentUserId, targetUserId],
          context.previousIsFollowing
        );
      }
      if (context?.previousFollowersCount !== undefined) {
        queryClient.setQueryData(
          ['followers-count', targetUserId],
          context.previousFollowersCount
        );
      }
      if (context?.previousFollowingCount !== undefined) {
        queryClient.setQueryData(
          ['following-count', currentUserId],
          context.previousFollowingCount
        );
      }
      logger.error('[useUnfollowUser] Failed to unfollow user:', _err);
    },
    onSuccess: (_data, targetUserId) => {
      // Invalidate queries to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['is-following', currentUserId, targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['followers-count', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['following-count', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['followers', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['following', currentUserId] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
    },
  });
}

/**
 * Hook to check if current user is following target user
 * @param currentUserId - Current user ID
 * @param targetUserId - Target user ID
 */
export function useIsFollowing(currentUserId: string | undefined, targetUserId: string | undefined) {
  return useQuery({
    queryKey: ['is-following', currentUserId, targetUserId],
    queryFn: async () => {
      if (!currentUserId || !targetUserId) {
        return { isFollowing: false, error: null };
      }
      return await isFollowing(currentUserId, targetUserId);
    },
    enabled: !!currentUserId && !!targetUserId && currentUserId !== targetUserId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

/**
 * Hook to get followers count for a user
 * @param userId - User ID
 */
export function useFollowersCount(userId: string | undefined) {
  return useQuery({
    queryKey: ['followers-count', userId],
    queryFn: async () => {
      if (!userId) {
        return { count: 0, error: null };
      }
      return await getFollowersCount(userId);
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to get following count for a user
 * @param userId - User ID
 */
export function useFollowingCount(userId: string | undefined) {
  return useQuery({
    queryKey: ['following-count', userId],
    queryFn: async () => {
      if (!userId) {
        return { count: 0, error: null };
      }
      return await getFollowingCount(userId);
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to get list of followers for a user
 * @param userId - User ID
 */
export function useFollowers(userId: string | undefined) {
  return useQuery({
    queryKey: ['followers', userId],
    queryFn: async () => {
      if (!userId) {
        return [];
      }
      const result = await getFollowers(userId);
      return result.followers;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to get list of users that a user is following
 * @param userId - User ID
 */
export function useFollowing(userId: string | undefined) {
  return useQuery({
    queryKey: ['following', userId],
    queryFn: async () => {
      if (!userId) {
        return [];
      }
      const result = await getFollowing(userId);
      return result.following;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to fetch activity feed from followed users only
 * @param currentUserId - Current user ID
 * @param limit - Number of activities to fetch (default: 20)
 */
export function useFollowedUsersFeed(currentUserId: string | undefined, limit: number = 20) {
  return useQuery({
    queryKey: ['followed-users-feed', currentUserId, limit],
    queryFn: async () => {
      if (!currentUserId) {
        return [];
      }
      const result = await getFollowedUsersFeed(currentUserId, limit);
      return result.activities;
    },
    enabled: !!currentUserId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchInterval: 1000 * 60 * 5, // Refetch every 5 minutes
  });
}
