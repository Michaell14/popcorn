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
    const { data: reviews, error } = await supabase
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
    const { error } = await supabase
      .from('activity_feed')
      .update({
        rating,
        review,
        updated_at: new Date().toISOString(),
      })
      .eq('id', activityId)
      .eq('user_id', userId); // Ensure user owns this activity

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to update activity review:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Deletes an activity (review)
 * @param activityId - Activity ID to delete
 * @param userId - User ID (must be the owner)
 * @returns Object with success flag and error if any
 */
export async function deleteActivity(activityId: string, userId: string) {
  try {
    // First delete associated likes and comments
    await supabase.from('post_likes').delete().eq('activity_id', activityId);
    await supabase.from('post_comments').delete().eq('activity_id', activityId);

    // Then delete the activity
    const { error } = await supabase
      .from('activity_feed')
      .delete()
      .eq('id', activityId)
      .eq('user_id', userId); // Ensure user owns this activity

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[ActivityFeed] Failed to delete activity:', error);
    return { success: false, error: error.message };
  }
}
