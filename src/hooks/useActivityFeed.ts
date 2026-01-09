import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getActivityFeed, getFriendsActivityFeed, getPaginatedActivityFeed, getMovieReviews, updateActivityReview, deleteActivity } from '../services/activityFeed';
import { useAuth } from '../contexts/AuthContext';
import { logger } from '../utils/logger';

/**
 * Hook to fetch activity feed with social counts
 * @param limit - Number of activities to fetch
 */
export function useActivityFeed(limit: number = 20) {
  const { userProfile } = useAuth();
  const userId = userProfile?.id;

  return useQuery({
    queryKey: ['activity-feed', limit, userId],
    queryFn: async () => {
      const result = await getActivityFeed(limit, userId);
      if (result.error) {
        throw new Error(result.error);
      }
      return result.activities;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
  });
}

/**
 * Hook to fetch friend activity feed
 * @param userId - User ID to fetch friend activity for
 * @param limit - Number of activities to fetch
 */
export function useFriendsActivityFeed(userId: string, limit: number = 20) {
  return useQuery({
    queryKey: ['friends-activity-feed', userId, limit],
    queryFn: async () => {
      const result = await getFriendsActivityFeed(userId, limit);
      if (result.error) {
        throw new Error(result.error);
      }
      return result.activities;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
    enabled: !!userId,
  });
}

/**
 * Hook to fetch paginated activity feed with infinite scroll
 * @param pageSize - Number of items per page
 */
export function useInfiniteActivityFeed(pageSize: number = 20) {
  return useInfiniteQuery({
    queryKey: ['infinite-activity-feed', pageSize],
    queryFn: async ({ pageParam = 0 }) => {
      const result = await getPaginatedActivityFeed(pageParam, pageSize);
      if (result.error) {
        throw new Error(result.error);
      }
      return {
        activities: result.activities,
        nextPage: result.hasMore ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    staleTime: 1000 * 60 * 2, // 2 minutes
    initialPageParam: 0,
  });
}

/**
 * Hook to fetch reviews for a specific movie
 * @param movieId - The TMDB movie ID
 * @param limit - Number of reviews to fetch (default: 10)
 */
export function useMovieReviews(movieId: number, limit: number = 10) {
  const { userProfile } = useAuth();
  const userId = userProfile?.id;

  return useQuery({
    queryKey: ['movie-reviews', movieId, userId],
    queryFn: async () => {
      const result = await getMovieReviews(movieId, userId, limit);
      if (result.error) {
        throw new Error(result.error);
      }
      return result.reviews;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
    enabled: !!movieId,
  });
}

/**
 * Hook to update an activity's rating and review
 * @param activityId - The activity ID to update
 * @param userId - Current user ID
 */
export function useUpdateActivityReview(activityId: string, userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ rating, review }: { rating: number; review: string }) => {
      const result = await updateActivityReview(activityId, userId, rating, review);
      if (!result.success) {
        throw new Error(result.error || 'Failed to update review');
      }
      return result;
    },
    onSuccess: () => {
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
      queryClient.invalidateQueries({ queryKey: ['movie-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['user-movies'] });
      logger.debug('[useUpdateActivityReview] Review updated successfully');
    },
    onError: (error: any) => {
      logger.error('[useUpdateActivityReview] Failed to update review:', error);
    },
  });
}

/**
 * Hook to delete an activity (review)
 * @param userId - Current user ID
 */
export function useDeleteActivity(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (activityId: string) => {
      const result = await deleteActivity(activityId, userId);
      if (!result.success) {
        throw new Error(result.error || 'Failed to delete activity');
      }
      return result;
    },
    onMutate: async (activityId) => {
      // Cancel outgoing queries
      await queryClient.cancelQueries({ queryKey: ['activity-feed'] });
      await queryClient.cancelQueries({ queryKey: ['followed-users-feed'] });
      await queryClient.cancelQueries({ queryKey: ['movie-reviews'] });

      // Get all matching queries and store previous data
      const queryCache = queryClient.getQueryCache();
      const activityQueries = queryCache.findAll({ queryKey: ['activity-feed'] });
      const followedQueries = queryCache.findAll({ queryKey: ['followed-users-feed'] });
      const reviewQueries = queryCache.findAll({ queryKey: ['movie-reviews'] });
      const previousData: any[] = [];

      // Optimistically remove from all feeds
      [...activityQueries, ...followedQueries, ...reviewQueries].forEach((query) => {
        const queryKey = query.queryKey;
        const oldData = queryClient.getQueryData(queryKey);

        if (oldData) {
          previousData.push({ queryKey, data: oldData });

          queryClient.setQueryData(queryKey, (old: any) => {
            if (!old || !Array.isArray(old)) return old;
            return old.filter((item: any) => item.id !== activityId);
          });
        }
      });

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      logger.error('[useDeleteActivity] Failed to delete activity:', _err);
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
      queryClient.invalidateQueries({ queryKey: ['movie-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['user-movies'] });
      logger.debug('[useDeleteActivity] Activity deleted successfully');
    },
  });
}
