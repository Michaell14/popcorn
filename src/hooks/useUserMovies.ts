import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getUserMovies,
  addToUserMovies,
  removeFromUserMovies,
  toggleWatchedStatus,
} from '../services/movies';
import { TMDBMovieDetails } from '../types/movie';
import { logger } from '../utils/logger';

export const useUserMoviesList = (
  status: 'watched' | 'bookmarked' | 'avoided',
  userId?: string,
  enabled: boolean = true
) => {
  return useQuery({
    queryKey: ['user-movies', status, userId || 'current'],
    queryFn: async () => {
      const { movies, error } = await getUserMovies(status, userId);
      if (error) throw new Error(error);
      return movies;
    },
    enabled: enabled,
    staleTime: 1 * 60 * 1000, // 1 minute
    refetchOnWindowFocus: true,
  });
};

interface AddToUserMoviesParams {
  movieId: number;
  status: 'watched' | 'bookmarked' | 'avoided';
  rating?: number;
  review?: string;
  movieDetails?: TMDBMovieDetails;
}

export const useAddToUserMovies = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ movieId, status, rating, review, movieDetails }: AddToUserMoviesParams) => {
      const result = await addToUserMovies(movieId, status, rating, review, movieDetails);
      if (!result.success) {
        throw new Error(result.error || 'Failed to add movie');
      }
      return result;
    },
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['user-movies'] });

      // Get all matching queries
      const queryCache = queryClient.getQueryCache();
      const userMoviesQueries = queryCache.findAll({ queryKey: ['user-movies'] });
      const previousData: any[] = [];

      // Optimistically add the movie to all cached queries for this status
      userMoviesQueries.forEach((query) => {
        const queryKey = query.queryKey;

        // Only update queries matching the status
        if (queryKey[1] === variables.status) {
          const oldData = queryClient.getQueryData(queryKey);

          if (oldData) {
            previousData.push({ queryKey, data: oldData });

            queryClient.setQueryData(queryKey, (old: any) => {
              if (!old || !Array.isArray(old)) return old;

              // Add new movie entry at the beginning
              const newEntry = {
                user_id: '', // Will be set by server
                movie_id: variables.movieId,
                status: variables.status,
                rating: variables.rating || null,
                review: variables.review || null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                movies: variables.movieDetails || null,
              };

              return [newEntry, ...old];
            });
          }
        }
      });

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      logger.error('[useAddToUserMovies] Error:', _err);

      // Revert on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSettled: (_data, _error, variables) => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['user-movies', variables.status] });
      // Also invalidate activity feed since adding movies creates feed items
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
    },
  });
};

interface RemoveFromUserMoviesParams {
  movieId: number;
  status: 'watched' | 'bookmarked' | 'avoided';
}

export const useRemoveFromUserMovies = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ movieId, status }: RemoveFromUserMoviesParams) => {
      const result = await removeFromUserMovies(movieId, status);
      if (!result.success) {
        throw new Error(result.error || 'Failed to remove movie');
      }
      return result;
    },
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['user-movies'] });
      await queryClient.cancelQueries({ queryKey: ['activity-feed'] });
      await queryClient.cancelQueries({ queryKey: ['followed-users-feed'] });
      await queryClient.cancelQueries({ queryKey: ['movie-reviews'] });

      // Get all matching queries
      const queryCache = queryClient.getQueryCache();
      const userMoviesQueries = queryCache.findAll({ queryKey: ['user-movies'] });
      const activityQueries = queryCache.findAll({ queryKey: ['activity-feed'] });
      const followedQueries = queryCache.findAll({ queryKey: ['followed-users-feed'] });
      const reviewQueries = queryCache.findAll({ queryKey: ['movie-reviews'] });
      const previousData: any[] = [];

      // Optimistically remove the movie from all cached queries for this status
      userMoviesQueries.forEach((query) => {
        const queryKey = query.queryKey;

        // Only update queries matching the status
        if (queryKey[1] === variables.status) {
          const oldData = queryClient.getQueryData(queryKey);

          if (oldData) {
            previousData.push({ queryKey, data: oldData });

            queryClient.setQueryData(queryKey, (old: any) => {
              if (!old || !Array.isArray(old)) return old;

              // Remove the movie with matching movie_id
              return old.filter((item: any) => item.movie_id !== variables.movieId);
            });
          }
        }
      });

      // If removing from watched list, also optimistically remove from activity feeds
      // Reviews are tied to watched movies - removing from watched means deleting the review
      if (variables.status === 'watched') {
        [...activityQueries, ...followedQueries, ...reviewQueries].forEach((query) => {
          const queryKey = query.queryKey;
          const oldData = queryClient.getQueryData(queryKey);

          if (oldData) {
            previousData.push({ queryKey, data: oldData });

            queryClient.setQueryData(queryKey, (old: any) => {
              if (!old || !Array.isArray(old)) return old;
              // Remove activities for this movie
              return old.filter((item: any) => item.movie_id !== variables.movieId);
            });
          }
        });
      }

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      logger.error('[useRemoveFromUserMovies] Error:', _err);

      // Revert on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSettled: (_data, _error, variables) => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['user-movies', variables.status] });
      // Also invalidate activity feed since removing movies may affect feed
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
      queryClient.invalidateQueries({ queryKey: ['movie-reviews'] });
    },
  });
};

interface ToggleWatchedStatusParams {
  movieId: number;
  isCurrentlyWatched: boolean;
  rating?: number;
  review?: string;
  movieDetails?: TMDBMovieDetails;
}

export const useToggleWatched = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      movieId,
      isCurrentlyWatched,
      rating,
      review,
      movieDetails
    }: ToggleWatchedStatusParams) => {
      const result = await toggleWatchedStatus(
        movieId,
        isCurrentlyWatched,
        rating,
        review,
        movieDetails
      );
      if (!result.success) {
        throw new Error(result.error || 'Failed to toggle watched status');
      }
      return result;
    },
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['user-movies'] });

      // Get all matching queries
      const queryCache = queryClient.getQueryCache();
      const userMoviesQueries = queryCache.findAll({ queryKey: ['user-movies'] });
      const previousData: any[] = [];

      // Optimistically update the watched list
      userMoviesQueries.forEach((query) => {
        const queryKey = query.queryKey;

        // Only update watched queries
        if (queryKey[1] === 'watched') {
          const oldData = queryClient.getQueryData(queryKey);

          if (oldData) {
            previousData.push({ queryKey, data: oldData });

            queryClient.setQueryData(queryKey, (old: any) => {
              if (!old || !Array.isArray(old)) return old;

              if (variables.isCurrentlyWatched) {
                // Remove from watched list
                return old.filter((item: any) => item.movie_id !== variables.movieId);
              } else {
                // Add to watched list
                const newEntry = {
                  user_id: '', // Will be set by server
                  movie_id: variables.movieId,
                  status: 'watched',
                  rating: variables.rating || null,
                  review: variables.review || null,
                  watched_date: new Date().toISOString(),
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                  movies: variables.movieDetails || null,
                };

                return [newEntry, ...old];
              }
            });
          }
        }
      });

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      logger.error('[useToggleWatched] Error:', _err);

      // Revert on error
      if (context?.previousData) {
        context.previousData.forEach(({ queryKey, data }) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['user-movies', 'watched'] });
      // Also invalidate activity feed since watching movies creates feed items
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
      // Invalidate movie reviews since this may add a review
      queryClient.invalidateQueries({ queryKey: ['movie-reviews'] });
    },
  });
};
