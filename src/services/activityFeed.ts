import { supabase } from './supabase';
import type { ActivityFeedItem } from '../types';
import { logger } from '../utils/logger';

/**
 * Fetches the activity feed showing recent user activity with social counts
 * @param limit - Number of activities to fetch (default: 20)
 * @param userId - Current user ID to check if they've liked posts (optional)
 * @returns Object with activities array and error if any
 */
export async function getActivityFeed(limit: number = 20, userId?: string) {
  try {
    // First, fetch activities with counts
    const { data: activities, error } = await supabase
      .from('activity_feed')
      .select(`
        *,
        users (
          id,
          username,
          display_name,
          avatar_url
        ),
        movies (
          id,
          title,
          poster_path,
          rating,
          release_date
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    if (!activities || activities.length === 0) {
      return { activities: [], error: null };
    }

    // Get like counts for all activities
    const activityIds = activities.map(a => a.id);
    const { data: likeCounts } = await supabase
      .from('post_likes')
      .select('activity_id')
      .in('activity_id', activityIds);

    // Get comment counts for all activities
    const { data: commentCounts } = await supabase
      .from('post_comments')
      .select('activity_id')
      .in('activity_id', activityIds);

    // Get current user's likes if userId provided
    let userLikes: string[] = [];
    if (userId) {
      const { data: likes } = await supabase
        .from('post_likes')
        .select('activity_id')
        .eq('user_id', userId)
        .in('activity_id', activityIds);
      userLikes = likes?.map(l => l.activity_id) || [];
    }

    // Count likes and comments per activity
    const likesMap = new Map<string, number>();
    likeCounts?.forEach(like => {
      likesMap.set(like.activity_id, (likesMap.get(like.activity_id) || 0) + 1);
    });

    const commentsMap = new Map<string, number>();
    commentCounts?.forEach(comment => {
      commentsMap.set(comment.activity_id, (commentsMap.get(comment.activity_id) || 0) + 1);
    });

    // Merge counts with activities
    const activitiesWithCounts = activities.map(activity => ({
      ...activity,
      likes_count: likesMap.get(activity.id) || 0,
      comments_count: commentsMap.get(activity.id) || 0,
      is_liked: userLikes.includes(activity.id),
    }));

    return { activities: activitiesWithCounts as ActivityFeedItem[] || [], error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to fetch activity feed:', error);
    return { activities: [], error: error.message };
  }
}

/**
 * Fetches activity feed for a specific user's friends
 * @param userId - User ID to fetch friend activity for
 * @param limit - Number of activities to fetch (default: 20)
 * @returns Object with activities array and error if any
 */
export async function getFriendsActivityFeed(userId: string, limit: number = 20) {
  try {
    // First, get the user's friends
    const { data: friendships, error: friendshipError } = await supabase
      .from('friendships')
      .select('friend_id')
      .eq('user_id', userId)
      .eq('status', 'accepted');

    if (friendshipError) throw friendshipError;

    const friendIds = friendships?.map(f => f.friend_id) || [];

    // If no friends, return empty array
    if (friendIds.length === 0) {
      return { activities: [], error: null };
    }

    // Fetch activity from friends
    const { data, error } = await supabase
      .from('activity_feed')
      .select(`
        *,
        users (
          id,
          username,
          display_name,
          avatar_url
        ),
        movies (
          id,
          title,
          poster_path,
          rating,
          release_date
        )
      `)
      .in('user_id', friendIds)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    return { activities: data as ActivityFeedItem[] || [], error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to fetch friends activity:', error);
    return { activities: [], error: error.message };
  }
}

/**
 * Fetches paginated activity feed
 * @param page - Page number (0-indexed)
 * @param pageSize - Number of items per page
 * @returns Object with activities array, hasMore flag, and error if any
 */
export async function getPaginatedActivityFeed(page: number = 0, pageSize: number = 20) {
  try {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await supabase
      .from('activity_feed')
      .select(`
        *,
        users (
          id,
          username,
          display_name,
          avatar_url
        ),
        movies (
          id,
          title,
          poster_path,
          rating,
          release_date
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;

    const hasMore = count ? (from + pageSize) < count : false;

    return {
      activities: data as ActivityFeedItem[] || [],
      hasMore,
      error: null
    };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to fetch paginated feed:', error);
    return { activities: [], hasMore: false, error: error.message };
  }
}

/**
 * Fetches activity feed from users that the current user follows AND the current user's own activity
 * @param currentUserId - The current user ID
 * @param limit - Number of activities to fetch (default: 20)
 * @returns Object with activities array and error if any
 */
export async function getFollowedUsersFeed(currentUserId: string, limit: number = 20) {
  try {
    // First, get the list of users the current user follows
    const { data: follows, error: followsError } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', currentUserId);

    if (followsError) throw followsError;

    const followingIds = follows?.map(f => f.following_id) || [];

    // Include the current user's own ID in the list
    // This way the feed shows both their own activity and followed users' activity
    const userIdsToShow = [...followingIds, currentUserId];

    // Fetch activity from followed users AND current user
    const { data: activities, error } = await supabase
      .from('activity_feed')
      .select(`
        *,
        users (
          id,
          username,
          display_name,
          avatar_url
        ),
        movies (
          id,
          title,
          poster_path,
          rating,
          release_date
        )
      `)
      .in('user_id', userIdsToShow)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    if (!activities || activities.length === 0) {
      return { activities: [], error: null };
    }

    // Get like counts for all activities
    const activityIds = activities.map(a => a.id);
    const { data: likeCounts } = await supabase
      .from('post_likes')
      .select('activity_id')
      .in('activity_id', activityIds);

    // Get comment counts for all activities
    const { data: commentCounts } = await supabase
      .from('post_comments')
      .select('activity_id')
      .in('activity_id', activityIds);

    // Get current user's likes
    const { data: likes } = await supabase
      .from('post_likes')
      .select('activity_id')
      .eq('user_id', currentUserId)
      .in('activity_id', activityIds);

    const userLikes = likes?.map(l => l.activity_id) || [];

    // Count likes and comments per activity
    const likesMap = new Map<string, number>();
    likeCounts?.forEach(like => {
      likesMap.set(like.activity_id, (likesMap.get(like.activity_id) || 0) + 1);
    });

    const commentsMap = new Map<string, number>();
    commentCounts?.forEach(comment => {
      commentsMap.set(comment.activity_id, (commentsMap.get(comment.activity_id) || 0) + 1);
    });

    // Merge counts with activities
    const activitiesWithCounts = activities.map(activity => ({
      ...activity,
      likes_count: likesMap.get(activity.id) || 0,
      comments_count: commentsMap.get(activity.id) || 0,
      is_liked: userLikes.includes(activity.id),
    }));

    return { activities: activitiesWithCounts as ActivityFeedItem[] || [], error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to fetch followed users feed:', error);
    return { activities: [], error: error.message };
  }
}

/**
 * Fetches reviews for a specific movie, including the current user's review
 * @param movieId - The TMDB movie ID
 * @param currentUserId - The current user's ID
 * @param limit - Number of reviews to fetch (default: 10)
 * @returns Object with reviews array and error if any
 */
export async function getMovieReviews(movieId: number, currentUserId?: string, limit: number = 10) {
  try {
    console.log('════════════════════════════════════');
    console.log('🎬 [getMovieReviews] Starting...');
    console.log('   Movie ID:', movieId);
    console.log('   Current User ID:', currentUserId);
    console.log('   Limit:', limit);

    // Get list of users the current user follows (if logged in)
    let followingIds: string[] = [];
    if (currentUserId) {
      const { data: followingData, error: followError } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', currentUserId);

      console.log('   Follows query result:', followingData);
      console.log('   Follows query error:', followError);

      followingIds = followingData?.map(f => f.following_id) || [];
      console.log('   Following IDs:', followingIds);
    }

    // Include current user + followed users
    const userIds = currentUserId ? [currentUserId, ...followingIds] : [];
    console.log('   User IDs to query:', userIds);
    console.log('   Will filter by users:', userIds.length > 0);

    // Build query - filter by followed users if logged in
    let query = supabase
      .from('activity_feed')
      .select(`
        *,
        users (
          id,
          username,
          display_name,
          avatar_url
        ),
        movies (
          id,
          title,
          poster_path,
          rating,
          release_date
        )
      `)
      .eq('movie_id', movieId)
      .in('action_type', ['watched', 'reviewed'])
      .order('created_at', { ascending: false })
      .limit(limit);

    // Filter by followed users if logged in
    if (currentUserId && userIds.length > 0) {
      console.log('   Applying user filter with:', userIds.length, 'users');
      query = query.in('user_id', userIds);
    } else {
      console.log('   ⚠️ NOT applying user filter (no userId or empty userIds)');
    }

    const { data: reviews, error } = await query;

    console.log('   Query result - Reviews:', reviews?.length || 0);
    console.log('   Query error:', error);
    if (reviews && reviews.length > 0) {
      console.log('   First review:', JSON.stringify(reviews[0], null, 2));
    }
    console.log('════════════════════════════════════');

    if (error) throw error;
    if (!reviews || reviews.length === 0) {
      return { reviews: [], error: null };
    }

    // Get like counts for all reviews
    const reviewIds = reviews.map(r => r.id);
    const { data: likeCounts } = await supabase
      .from('post_likes')
      .select('activity_id')
      .in('activity_id', reviewIds);

    // Get comment counts for all reviews
    const { data: commentCounts } = await supabase
      .from('post_comments')
      .select('activity_id')
      .in('activity_id', reviewIds);

    // Get current user's likes if userId provided
    let userLikes: string[] = [];
    if (currentUserId) {
      const { data: likes } = await supabase
        .from('post_likes')
        .select('activity_id')
        .eq('user_id', currentUserId)
        .in('activity_id', reviewIds);
      userLikes = likes?.map(l => l.activity_id) || [];
    }

    // Count likes and comments per review
    const likesMap = new Map<string, number>();
    likeCounts?.forEach(like => {
      likesMap.set(like.activity_id, (likesMap.get(like.activity_id) || 0) + 1);
    });

    const commentsMap = new Map<string, number>();
    commentCounts?.forEach(comment => {
      commentsMap.set(comment.activity_id, (commentsMap.get(comment.activity_id) || 0) + 1);
    });

    // Merge counts with reviews
    const reviewsWithCounts = reviews.map(review => ({
      ...review,
      likes_count: likesMap.get(review.id) || 0,
      comments_count: commentsMap.get(review.id) || 0,
      is_liked: userLikes.includes(review.id),
    }));

    // Sort reviews: current user's review first, then by created_at
    const sortedReviews = reviewsWithCounts.sort((a, b) => {
      if (currentUserId) {
        if (a.user_id === currentUserId && b.user_id !== currentUserId) return -1;
        if (b.user_id === currentUserId && a.user_id !== currentUserId) return 1;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return { reviews: sortedReviews as ActivityFeedItem[] || [], error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to fetch movie reviews:', error);
    return { reviews: [], error: error.message };
  }
}

/**
 * Updates an activity's rating and review text
 * Updates both activity_feed table and user_movies table to keep them in sync
 * @param activityId - Activity ID to update
 * @param userId - User ID (must be the owner)
 * @param rating - New rating (1-10)
 * @param review - New review text
 * @returns Object with success flag and error if any
 */
export async function updateActivityReview(
  activityId: string,
  userId: string,
  rating: number,
  review: string
) {
  try {
    // First, get the activity to find the movie_id and verify ownership
    const { data: activity, error: fetchError } = await supabase
      .from('activity_feed')
      .select('id, user_id, movie_id')
      .eq('id', activityId)
      .single();

    if (fetchError) {
      logger.error('[ActivityFeed] Error fetching activity for update:', fetchError);
      return { success: false, error: 'Activity not found' };
    }

    if (!activity) {
      return { success: false, error: 'Activity not found' };
    }

    if (activity.user_id !== userId) {
      return { success: false, error: 'You do not have permission to edit this review' };
    }

    // Update the activity_feed table directly
    const { error: activityError } = await supabase
      .from('activity_feed')
      .update({
        rating,
        review,
      })
      .eq('id', activityId)
      .eq('user_id', userId);

    if (activityError) {
      logger.error('[ActivityFeed] Error updating activity_feed:', activityError);
      throw activityError;
    }

    // Also update user_movies to keep them in sync
    const { error: userMoviesError } = await supabase
      .from('user_movies')
      .update({
        rating,
        review,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('movie_id', activity.movie_id)
      .eq('status', 'watched');

    if (userMoviesError) {
      logger.warn('[ActivityFeed] Error updating user_movies (non-critical):', userMoviesError);
    }

    logger.debug('[ActivityFeed] Review updated successfully for activity:', activityId);
    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to update activity review:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Updates a review by movie ID (used from Lists screen where we don't have activity ID)
 * Updates both activity_feed table and user_movies table to keep them in sync
 * @param movieId - The movie ID
 * @param userId - User ID (must be the owner)
 * @param rating - New rating (1-10)
 * @param review - New review text
 * @returns Object with success flag and error if any
 */
export async function updateReviewByMovieId(
  movieId: number,
  userId: string,
  rating: number,
  review: string
) {
  try {
    logger.debug('[ActivityFeed] Updating review by movie ID:', { movieId, userId });

    // Update user_movies table
    const { error: userMoviesError } = await supabase
      .from('user_movies')
      .update({
        rating,
        review,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('movie_id', movieId)
      .eq('status', 'watched');

    if (userMoviesError) {
      logger.error('[ActivityFeed] Error updating user_movies:', userMoviesError);
      throw userMoviesError;
    }

    // Also update activity_feed table to keep them in sync
    const { error: activityError } = await supabase
      .from('activity_feed')
      .update({
        rating,
        review,
      })
      .eq('user_id', userId)
      .eq('movie_id', movieId);

    if (activityError) {
      logger.warn('[ActivityFeed] Error updating activity_feed (non-critical):', activityError);
    }

    logger.debug('[ActivityFeed] Review updated successfully for movie:', movieId);
    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to update review by movie ID:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Deletes an activity (review) from the activity_feed table
 * Also removes the movie from the watched list (user_movies) since reviews are tied to watched movies
 * @param activityId - Activity ID from activity_feed table
 * @param userId - User ID (must be the owner)
 * @returns Object with success flag and error if any
 */
export async function deleteActivity(activityId: string, userId: string) {
  try {
    logger.debug('[ActivityFeed] Attempting to delete activity:', { activityId, userId });

    // First, verify the activity exists and belongs to this user
    const { data: existing, error: fetchError } = await supabase
      .from('activity_feed')
      .select('id, user_id, movie_id, action_type')
      .eq('id', activityId)
      .single();

    if (fetchError) {
      logger.error('[ActivityFeed] Error fetching activity:', fetchError);
      return { success: false, error: 'Activity not found' };
    }

    if (!existing) {
      logger.warn('[ActivityFeed] Activity not found:', activityId);
      return { success: false, error: 'Activity not found' };
    }

    if (existing.user_id !== userId) {
      logger.warn('[ActivityFeed] User does not own this activity:', { activityId, ownerId: existing.user_id, requesterId: userId });
      return { success: false, error: 'You do not have permission to delete this activity' };
    }

    logger.debug('[ActivityFeed] Activity found, proceeding with delete:', existing);

    // Delete associated likes
    const { error: likesError } = await supabase
      .from('post_likes')
      .delete()
      .eq('activity_id', activityId);
    
    if (likesError) {
      logger.warn('[ActivityFeed] Error deleting likes:', likesError);
    }

    // Delete associated comments
    const { error: commentsError } = await supabase
      .from('post_comments')
      .delete()
      .eq('activity_id', activityId);
    
    if (commentsError) {
      logger.warn('[ActivityFeed] Error deleting comments:', commentsError);
    }

    // Delete the activity from activity_feed table
    const { error } = await supabase
      .from('activity_feed')
      .delete()
      .eq('id', activityId)
      .eq('user_id', userId);

    if (error) {
      logger.error('[ActivityFeed] Delete error:', error);
      // Check if it's an RLS error
      if (error.code === '42501' || error.message?.includes('policy')) {
        return { success: false, error: 'Permission denied. Please contact support.' };
      }
      throw error;
    }

    logger.debug('[ActivityFeed] Activity deleted successfully');

    // Also remove from user_movies if this was a watched movie
    // Reviews are tied to the watched list - deleting a review means removing from watched
    if (existing.movie_id && (existing.action_type === 'watched' || existing.action_type === 'reviewed')) {
      logger.debug('[ActivityFeed] Removing movie from watched list:', existing.movie_id);
      
      const { error: deleteMovieError } = await supabase
        .from('user_movies')
        .delete()
        .eq('user_id', userId)
        .eq('movie_id', existing.movie_id)
        .eq('status', 'watched');

      if (deleteMovieError) {
        logger.warn('[ActivityFeed] Error removing from user_movies:', deleteMovieError);
      } else {
        logger.debug('[ActivityFeed] Movie removed from watched list');
      }
    }

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to delete activity:', error);
    return { success: false, error: error.message };
  }
}
