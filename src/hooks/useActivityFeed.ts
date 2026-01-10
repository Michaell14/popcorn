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
      return { ...result, rating, review };
    },
    onMutate: async ({ rating, review }) => {
      logger.debug('[useUpdateActivityReview] Optimistic update - updating:', activityId);
      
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

      // Helper function to update activity item
      const updateActivityItem = (item: any) => {
        if (item.id === activityId) {
          return {
            ...item,
            rating,
            review,
          };
        }
        return item;
      };

      // Optimistically update all feeds
      [...activityQueries, ...followedQueries, ...reviewQueries].forEach((query) => {
        const queryKey = query.queryKey;
        const oldData = queryClient.getQueryData(queryKey);

        if (oldData) {
          previousData.push({ queryKey, data: oldData });

          queryClient.setQueryData(queryKey, (old: any) => {
            if (!old || !Array.isArray(old)) return old;
            return old.map(updateActivityItem);
          });
        }
      });

      return { previousData };
    },
    onError: (error, _variables, context) => {
      logger.error('[useUpdateActivityReview] Failed to update review:', error);
      // Rollback on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSuccess: () => {
      logger.debug('[useUpdateActivityReview] Review updated successfully');
    },
    onSettled: () => {
      // Invalidate all relevant queries to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
      queryClient.invalidateQueries({ queryKey: ['movie-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['user-movies'] });
    },
  });
}

/**
 * Hook to delete an activity (review)
 * Also removes the movie from the watched list since reviews are tied to watched movies
 * @param userId - Current user ID
 */
export function useDeleteActivity(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (activityId: string) => {
      logger.debug('[useDeleteActivity] Deleting activity:', activityId);
      const result = await deleteActivity(activityId, userId);
      if (!result.success) {
        throw new Error(result.error || 'Failed to delete activity');
      }
      logger.debug('[useDeleteActivity] Delete successful');
      return result;
    },
    onMutate: async (activityId) => {
      logger.debug('[useDeleteActivity] Optimistic update - removing:', activityId);
      
      // Cancel outgoing queries
      await queryClient.cancelQueries({ queryKey: ['activity-feed'] });
      await queryClient.cancelQueries({ queryKey: ['followed-users-feed'] });
      await queryClient.cancelQueries({ queryKey: ['movie-reviews'] });
      await queryClient.cancelQueries({ queryKey: ['user-movies'] });

      // Get all matching queries and store previous data
      const queryCache = queryClient.getQueryCache();
      const activityQueries = queryCache.findAll({ queryKey: ['activity-feed'] });
      const followedQueries = queryCache.findAll({ queryKey: ['followed-users-feed'] });
      const reviewQueries = queryCache.findAll({ queryKey: ['movie-reviews'] });
      const userMoviesQueries = queryCache.findAll({ queryKey: ['user-movies'] });
      const previousData: any[] = [];

      // Find the movie_id from the activity being deleted (for user-movies optimistic update)
      let movieIdToRemove: number | null = null;
      activityQueries.forEach((query) => {
        const data = queryClient.getQueryData(query.queryKey) as any[];
        if (data && Array.isArray(data)) {
          const activity = data.find((item: any) => item.id === activityId);
          if (activity?.movie_id) {
            movieIdToRemove = activity.movie_id;
          }
        }
      });

      // Optimistically remove from all activity feeds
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

      // Also optimistically remove from user-movies (watched list)
      if (movieIdToRemove) {
        userMoviesQueries.forEach((query) => {
          const queryKey = query.queryKey;
          // Only update watched queries
          if (queryKey[1] === 'watched') {
            const oldData = queryClient.getQueryData(queryKey);

            if (oldData) {
              previousData.push({ queryKey, data: oldData });

              queryClient.setQueryData(queryKey, (old: any) => {
                if (!old || !Array.isArray(old)) return old;
                return old.filter((item: any) => item.movie_id !== movieIdToRemove);
              });
            }
          }
        });
      }

      return { previousData, movieIdToRemove };
    },
    onError: (err, _variables, context) => {
      logger.error('[useDeleteActivity] Delete failed, rolling back:', err);
      // Rollback on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSuccess: () => {
      logger.debug('[useDeleteActivity] Activity and associated watched movie deleted successfully');
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
      queryClient.invalidateQueries({ queryKey: ['movie-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['user-movies'] });
    },
  });
}
