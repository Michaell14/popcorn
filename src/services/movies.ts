import { supabase } from './supabase';
import { TMDBMovieDetails } from '../types/movie';
import { logger } from '../utils/logger';

export const cacheMovieInSupabase = async (
  movie: TMDBMovieDetails
): Promise<{ success: boolean; error?: string }> => {
  try {
    logger.debug('[Movies] Caching movie in Supabase:', movie.id, movie.title);

    // Check if movie exists and when it was last synced
    const { data: existingMovie } = await supabase
      .from('movies')
      .select('id, last_synced')
      .eq('id', movie.id)
      .maybeSingle();

    const movieData = {
      id: movie.id,
      title: movie.title,
      overview: movie.overview || '',
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      release_date: movie.release_date || '',
      runtime: movie.runtime || 0,
      genres: movie.genres ? movie.genres.map((g) => g.name) : [],
      rating: movie.vote_average || 0,
      vote_count: movie.vote_count || 0,
      tmdb_data: movie,
      last_synced: new Date().toISOString(),
    };

    if (!existingMovie) {
      // Insert new movie
      const { error } = await supabase.from('movies').insert(movieData);

      if (error) {
        logger.error('[Movies] Error inserting movie:', error);
        return { success: false, error: error.message };
      }

      logger.debug('[Movies] Movie cached successfully');
      return { success: true };
    }

    // Check if movie data is stale (> 7 days)
    const lastSynced = new Date(existingMovie.last_synced);
    const daysSinceSync = (Date.now() - lastSynced.getTime()) / (1000 * 60 * 60 * 24);

    if (daysSinceSync > 7) {
      // Update stale movie data
      const { error } = await supabase
        .from('movies')
        .update(movieData)
        .eq('id', movie.id);

      if (error) {
        logger.error('[Movies] Error updating movie:', error);
        return { success: false, error: error.message };
      }

      logger.debug('[Movies] Movie data updated');
    }

    return { success: true };
  } catch (error: any) {
    logger.error('[Movies] Exception caching movie:', error);
    return { success: false, error: error.message || 'Failed to cache movie' };
  }
};

export const addToUserMovies = async (
  movieId: number,
  status: 'watched' | 'bookmarked' | 'avoided',
  rating?: number,
  review?: string,
  movieDetails?: TMDBMovieDetails
): Promise<{ success: boolean; error?: string }> => {
  try {
    logger.debug('[Movies] Adding movie to user list:', movieId, status);

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      return { success: false, error: 'User not authenticated' };
    }

    // Cache movie in Supabase if movie details provided
    if (movieDetails) {
      const cacheResult = await cacheMovieInSupabase(movieDetails);
      if (!cacheResult.success) {
        logger.warn('[Movies] Failed to cache movie, but continuing with user_movies insert');
      }
    }

    // Upsert into user_movies
    const { error } = await supabase.from('user_movies').upsert({
      user_id: user.id,
      movie_id: movieId,
      status: status,
      rating: rating || null,
      review: review || null,
      watched_date: status === 'watched' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      logger.error('[Movies] Error adding to user movies:', error);
      return { success: false, error: error.message };
    }

    // If marking as watched, create activity_feed entry
    // This allows reviews to show up in the movie detail page
    if (status === 'watched') {
      logger.debug('[Movies] Creating activity_feed entry for watched movie');

      // Determine action_type based on whether there's a review
      const actionType = review && review.trim().length > 0 ? 'reviewed' : 'watched';

      // Check if activity already exists to avoid duplicates
      const { data: existingActivity } = await supabase
        .from('activity_feed')
        .select('id')
        .eq('user_id', user.id)
        .eq('movie_id', movieId)
        .maybeSingle();

      if (existingActivity) {
        // Update existing activity
        const { error: activityError } = await supabase
          .from('activity_feed')
          .update({
            action_type: actionType,
            rating: rating || null,
            review: review || null,
          })
          .eq('id', existingActivity.id);

        if (activityError) {
          logger.error('[Movies] Error updating activity_feed:', activityError);
          // Don't fail the whole operation if activity update fails
        }
      } else {
        // Create new activity
        const { error: activityError } = await supabase
          .from('activity_feed')
          .insert({
            user_id: user.id,
            movie_id: movieId,
            action_type: actionType,
            rating: rating || null,
            review: review || null,
            created_at: new Date().toISOString(),
          });

        if (activityError) {
          logger.error('[Movies] Error creating activity_feed entry:', activityError);
          // Don't fail the whole operation if activity creation fails
        }
      }
    }

    logger.debug('[Movies] Movie added to user list successfully');
    return { success: true };
  } catch (error: any) {
    logger.error('[Movies] Exception adding to user movies:', error);
    return { success: false, error: error.message || 'Failed to add movie' };
  }
};

export const removeFromUserMovies = async (
  movieId: number,
  status: 'watched' | 'bookmarked' | 'avoided'
): Promise<{ success: boolean; error?: string }> => {
  try {
    logger.debug('[Movies] Removing movie from user list:', movieId, status);

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      return { success: false, error: 'User not authenticated' };
    }

    // Delete from user_movies
    const { error } = await supabase
      .from('user_movies')
      .delete()
      .eq('user_id', user.id)
      .eq('movie_id', movieId)
      .eq('status', status);

    if (error) {
      logger.error('[Movies] Error removing from user movies:', error);
      return { success: false, error: error.message };
    }

    logger.debug('[Movies] Movie removed from user list successfully');

    // If removing from watched list, also delete the associated activity/review
    // Reviews are tied to watched movies - removing from watched means deleting the review
    if (status === 'watched') {
      logger.debug('[Movies] Removing associated activity_feed entries for movie:', movieId);
      
      // First delete likes and comments for this activity
      const { data: activities } = await supabase
        .from('activity_feed')
        .select('id')
        .eq('user_id', user.id)
        .eq('movie_id', movieId);

      if (activities && activities.length > 0) {
        const activityIds = activities.map(a => a.id);
        
        // Delete associated likes
        await supabase
          .from('post_likes')
          .delete()
          .in('activity_id', activityIds);
        
        // Delete associated comments
        await supabase
          .from('post_comments')
          .delete()
          .in('activity_id', activityIds);
      }

      // Delete from activity_feed
      const { error: activityError } = await supabase
        .from('activity_feed')
        .delete()
        .eq('user_id', user.id)
        .eq('movie_id', movieId);

      if (activityError) {
        logger.warn('[Movies] Error removing from activity_feed (may not have RLS policy):', activityError);
      } else {
        logger.debug('[Movies] Associated activity/review deleted');
      }
    }

    return { success: true };
  } catch (error: any) {
    logger.error('[Movies] Exception removing from user movies:', error);
    return { success: false, error: error.message || 'Failed to remove movie' };
  }
};

export const getUserMovies = async (
  status: 'watched' | 'bookmarked' | 'avoided',
  userId?: string
): Promise<{ movies: any[] | null; error?: string }> => {
  try {
    logger.debug('[Movies] Fetching user movies with status:', status, 'for user:', userId || 'current');

    let targetUserId = userId;

    // If no userId provided, use current authenticated user
    if (!targetUserId) {
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        return { movies: null, error: 'User not authenticated' };
      }

      targetUserId = user.id;
    }

    const { data, error } = await supabase
      .from('user_movies')
      .select(`
        *,
        movies (*)
      `)
      .eq('user_id', targetUserId)
      .eq('status', status)
      .order('created_at', { ascending: false });

    if (error) {
      logger.error('[Movies] Error fetching user movies:', error);
      return { movies: null, error: error.message };
    }

    // For bookmarked movies, also fetch ratings from watched entries
    if (status === 'bookmarked' && data && data.length > 0) {
      const movieIds = data.map(item => item.movie_id);

      // Fetch ratings for all bookmarked movies in a single query
      const { data: watchedData, error: watchedError } = await supabase
        .from('user_movies')
        .select('movie_id, rating')
        .eq('user_id', targetUserId)
        .eq('status', 'watched')
        .in('movie_id', movieIds)
        .not('rating', 'is', null);

      if (!watchedError && watchedData) {
        // Create a map of movie_id -> rating
        const ratingsMap = new Map(
          watchedData.map(item => [item.movie_id, item.rating])
        );

        // Merge ratings into bookmarked movies data
        data.forEach(item => {
          const watchedRating = ratingsMap.get(item.movie_id);
          if (watchedRating !== undefined) {
            item.rating = watchedRating;
          }
        });

        logger.debug('[Movies] Merged', watchedData.length, 'ratings into bookmarked movies');
      }
    }

    logger.debug('[Movies] Fetched', data?.length || 0, 'movies');
    return { movies: data || [], error: undefined };
  } catch (error: any) {
    logger.error('[Movies] Exception fetching user movies:', error);
    return { movies: null, error: error.message || 'Failed to fetch movies' };
  }
};

export const checkIfMovieInList = async (
  movieId: number,
  status: 'watched' | 'bookmarked' | 'avoided'
): Promise<{ exists: boolean; error?: string }> => {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      return { exists: false, error: 'User not authenticated' };
    }

    const { data, error } = await supabase
      .from('user_movies')
      .select('id')
      .eq('user_id', user.id)
      .eq('movie_id', movieId)
      .eq('status', status)
      .maybeSingle();

    if (error) {
      logger.error('[Movies] Error checking movie in list:', error);
      return { exists: false, error: error.message };
    }

    return { exists: !!data, error: undefined };
  } catch (error: any) {
    logger.error('[Movies] Exception checking movie in list:', error);
    return { exists: false, error: error.message || 'Failed to check movie' };
  }
};

/**
 * Toggle the watched status of a movie
 * If currently watched, removes it from watched list
 * If not watched, adds it to watched list with optional rating and review
 */
export const toggleWatchedStatus = async (
  movieId: number,
  isCurrentlyWatched: boolean,
  rating?: number,
  review?: string,
  movieDetails?: TMDBMovieDetails
): Promise<{ success: boolean; newStatus: boolean; error?: string }> => {
  try {
    logger.debug('[Movies] Toggling watched status:', movieId, 'Currently watched:', isCurrentlyWatched);

    if (isCurrentlyWatched) {
      // Remove from watched list
      const result = await removeFromUserMovies(movieId, 'watched');
      if (!result.success) {
        return { success: false, newStatus: isCurrentlyWatched, error: result.error };
      }
      logger.debug('[Movies] Movie removed from watched list');
      return { success: true, newStatus: false };
    } else {
      // Add to watched list
      const result = await addToUserMovies(movieId, 'watched', rating, review, movieDetails);
      if (!result.success) {
        return { success: false, newStatus: isCurrentlyWatched, error: result.error };
      }
      logger.debug('[Movies] Movie added to watched list');
      return { success: true, newStatus: true };
    }
  } catch (error: any) {
    logger.error('[Movies] Exception toggling watched status:', error);
    return {
      success: false,
      newStatus: isCurrentlyWatched,
      error: error.message || 'Failed to toggle watched status',
    };
  }
};
