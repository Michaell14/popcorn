import { supabase } from './supabase';
import type { User, Friendship, PostLike, PostComment } from '../types';
import { logger } from '../utils/logger';

export type FriendshipStatus = 'none' | 'pending_sent' | 'pending_received' | 'friends' | 'blocked';

/**
 * Search for users by username, display name, or bio
 * @param query - Search query
 * @param currentUserId - Current user ID to exclude from results
 * @returns Array of users matching the search with followers_count and is_following status
 */
export async function searchUsers(query: string, currentUserId: string) {
  try {
    if (!query || query.trim().length === 0) {
      return { users: [], error: null };
    }

    const searchQuery = query.trim().toLowerCase();

    // Fetch ALL users (RLS workaround - filter in JavaScript)
    // This avoids RLS issues with filtered queries
    const { data: allUsers, error } = await supabase
      .from('users')
      .select('id, username, display_name, avatar_url, bio')
      .limit(1000); // Reasonable limit for now

    if (error) {
      logger.error('[Social] Failed to fetch users:', error);
      throw error;
    }

    if (!allUsers || allUsers.length === 0) {
      return { users: [], error: null };
    }

    // Filter in JavaScript (case-insensitive partial match)
    const filteredUsers = allUsers.filter(user => {
      // Exclude current user
      if (user.id === currentUserId) {
        return false;
      }

      // Search in username, display_name, and bio
      const username = (user.username || '').toLowerCase();
      const displayName = (user.display_name || '').toLowerCase();
      const bio = (user.bio || '').toLowerCase();

      return (
        username.includes(searchQuery) ||
        displayName.includes(searchQuery) ||
        bio.includes(searchQuery)
      );
    });

    // Limit to 50 results
    const uniqueUsers = filteredUsers.slice(0, 50);

    if (uniqueUsers.length === 0) {
      return { users: [], error: null };
    }

    // Get followers count for each user
    const userIds = uniqueUsers.map(u => u.id);
    const { data: followersData, error: followersError } = await supabase
      .from('follows')
      .select('following_id')
      .in('following_id', userIds);

    if (followersError) throw followersError;

    // Count followers for each user
    const followersCountMap = new Map<string, number>();
    (followersData || []).forEach((follow: any) => {
      const count = followersCountMap.get(follow.following_id) || 0;
      followersCountMap.set(follow.following_id, count + 1);
    });

    // Check which users the current user is following
    const { data: followingData, error: followingError } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', currentUserId)
      .in('following_id', userIds);

    if (followingError) throw followingError;

    const followingIds = new Set((followingData || []).map((f: any) => f.following_id));

    // Combine data and sort by followers count
    const usersWithData = uniqueUsers.map(user => ({
      ...user,
      followers_count: followersCountMap.get(user.id) || 0,
      is_following: followingIds.has(user.id),
    })).sort((a, b) => b.followers_count - a.followers_count);

    return { users: usersWithData, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to search users:', error);
    return { users: [], error: error.message };
  }
}

/**
 * Get friendship status with a target user
 * @param currentUserId - Current user ID
 * @param targetUserId - Target user ID
 * @returns Friendship status
 */
export async function getFriendshipStatus(
  currentUserId: string,
  targetUserId: string
): Promise<{ status: FriendshipStatus; error: null | string }> {
  try {
    // Check both directions: (me -> them) and (them -> me)
    const { data, error } = await supabase
      .from('friendships')
      .select('*')
      .or(
        `and(user_id.eq.${currentUserId},friend_id.eq.${targetUserId}),and(user_id.eq.${targetUserId},friend_id.eq.${currentUserId})`
      )
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 is "no rows returned", which is fine
      throw error;
    }

    if (!data) {
      return { status: 'none', error: null };
    }

    const friendship = data as Friendship;

    // Check if blocked
    if (friendship.status === 'blocked') {
      return { status: 'blocked', error: null };
    }

    // Check if accepted (friends)
    if (friendship.status === 'accepted') {
      return { status: 'friends', error: null };
    }

    // Check pending direction
    if (friendship.status === 'pending') {
      if (friendship.user_id === currentUserId) {
        return { status: 'pending_sent', error: null };
      } else {
        return { status: 'pending_received', error: null };
      }
    }

    return { status: 'none', error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to get friendship status:', error);
    return { status: 'none', error: error.message };
  }
}

/**
 * Send a friend request to a user
 * @param currentUserId - Current user ID
 * @param targetUserId - Target user ID
 */
export async function sendFriendRequest(currentUserId: string, targetUserId: string) {
  try {
    const { error } = await supabase
      .from('friendships')
      .insert({
        user_id: currentUserId,
        friend_id: targetUserId,
        status: 'pending',
      });

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to send friend request:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Accept a friend request from a user
 * @param currentUserId - Current user ID
 * @param targetUserId - Target user ID who sent the request
 */
export async function acceptFriendRequest(currentUserId: string, targetUserId: string) {
  try {
    // Update the friendship where targetUser sent request to currentUser
    const { error } = await supabase
      .from('friendships')
      .update({ status: 'accepted', updated_at: new Date().toISOString() })
      .eq('user_id', targetUserId)
      .eq('friend_id', currentUserId)
      .eq('status', 'pending');

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to accept friend request:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Remove a friend or cancel/reject a friend request
 * @param currentUserId - Current user ID
 * @param targetUserId - Target user ID
 */
export async function removeFriend(currentUserId: string, targetUserId: string) {
  try {
    // Delete friendship in both directions
    const { error } = await supabase
      .from('friendships')
      .delete()
      .or(
        `and(user_id.eq.${currentUserId},friend_id.eq.${targetUserId}),and(user_id.eq.${targetUserId},friend_id.eq.${currentUserId})`
      );

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to remove friend:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all friends for a user
 * @param userId - User ID
 * @returns Array of friends
 */
export async function getFriends(userId: string) {
  try {
    // Get friendships where user is either user_id or friend_id and status is accepted
    const { data, error } = await supabase
      .from('friendships')
      .select(`
        *,
        user:users!friendships_user_id_fkey(id, username, display_name, avatar_url),
        friend:users!friendships_friend_id_fkey(id, username, display_name, avatar_url)
      `)
      .or(`user_id.eq.${userId},friend_id.eq.${userId}`)
      .eq('status', 'accepted');

    if (error) throw error;

    // Extract the friend user (the one that's not the current user)
    const friends = (data || []).map((friendship: any) => {
      if (friendship.user_id === userId) {
        return friendship.friend;
      } else {
        return friendship.user;
      }
    });

    return { friends: friends as User[], error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to get friends:', error);
    return { friends: [], error: error.message };
  }
}

/**
 * Get pending friend requests (received)
 * @param userId - Current user ID
 * @returns Array of users who sent friend requests
 */
export async function getPendingRequests(userId: string) {
  try {
    const { data, error } = await supabase
      .from('friendships')
      .select(`
        *,
        user:users!friendships_user_id_fkey(id, username, display_name, avatar_url)
      `)
      .eq('friend_id', userId)
      .eq('status', 'pending');

    if (error) throw error;

    const requests = (data || []).map((friendship: any) => friendship.user);

    return { requests: requests as User[], error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to get pending requests:', error);
    return { requests: [], error: error.message };
  }
}

/**
 * Block a user
 * @param currentUserId - Current user ID
 * @param targetUserId - User ID to block
 */
export async function blockUser(currentUserId: string, targetUserId: string) {
  try {
    // First, remove any existing friendship
    await removeFriend(currentUserId, targetUserId);

    // Then create a blocked entry
    const { error } = await supabase
      .from('friendships')
      .insert({
        user_id: currentUserId,
        friend_id: targetUserId,
        status: 'blocked',
      });

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to block user:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Toggle like on an activity post
 * @param activityId - Activity post ID
 * @param userId - User ID
 */
export async function toggleLike(activityId: string, userId: string) {
  try {
    // Check if like exists (use maybeSingle to avoid errors when not found)
    const { data: existingLike, error: checkError } = await supabase
      .from('post_likes')
      .select('id')
      .eq('activity_id', activityId)
      .eq('user_id', userId)
      .maybeSingle();

    // If there was an error checking (not just "not found"), throw it
    if (checkError) throw checkError;

    if (existingLike) {
      // Unlike: delete the like
      const { error } = await supabase
        .from('post_likes')
        .delete()
        .eq('activity_id', activityId)
        .eq('user_id', userId);

      if (error) throw error;

      return { success: true, isLiked: false, error: null };
    } else {
      // Like: insert new like
      const { error } = await supabase
        .from('post_likes')
        .insert({
          activity_id: activityId,
          user_id: userId,
        });

      if (error) throw error;

      return { success: true, isLiked: true, error: null };
    }
  } catch (error: any) {
    logger.error('[Social] Failed to toggle like:', error);
    return { success: false, isLiked: false, error: error.message };
  }
}

/**
 * Add a comment to an activity post
 * @param activityId - Activity post ID
 * @param userId - User ID
 * @param text - Comment text
 */
export async function addComment(activityId: string, userId: string, text: string) {
  try {
    const { data, error } = await supabase
      .from('post_comments')
      .insert({
        activity_id: activityId,
        user_id: userId,
        text,
      })
      .select(`
        *,
        users (
          id,
          username,
          display_name,
          avatar_url
        )
      `)
      .single();

    if (error) throw error;

    return { comment: data as PostComment, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to add comment:', error);
    return { comment: null, error: error.message };
  }
}

/**
 * Get all comments for an activity post
 * @param activityId - Activity post ID
 */
export async function getPostComments(activityId: string) {
  try {
    const { data, error } = await supabase
      .from('post_comments')
      .select(`
        *,
        users (
          id,
          username,
          display_name,
          avatar_url
        )
      `)
      .eq('activity_id', activityId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return { comments: data as PostComment[], error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to get comments:', error);
    return { comments: [], error: error.message };
  }
}

/**
 * Delete a comment
 * @param commentId - Comment ID
 * @param userId - User ID (must be the comment author)
 */
export async function deleteComment(commentId: string, userId: string) {
  try {
    const { error } = await supabase
      .from('post_comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', userId);

    if (error) throw error;

    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to delete comment:', error);
    return { success: false, error: error.message };
  }
}

// ============================================================
// FOLLOW SYSTEM
// ============================================================

/**
 * Follow a user
 * @param currentUserId - Current user ID (follower)
 * @param targetUserId - User ID to follow
 */
export async function followUser(currentUserId: string, targetUserId: string) {
  try {
    logger.debug('[Social] Following user:', { currentUserId, targetUserId });

    const { error } = await supabase
      .from('follows')
      .insert({
        follower_id: currentUserId,
        following_id: targetUserId,
      });

    if (error) throw error;

    logger.debug('[Social] Successfully followed user');
    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to follow user:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Unfollow a user
 * @param currentUserId - Current user ID (follower)
 * @param targetUserId - User ID to unfollow
 */
export async function unfollowUser(currentUserId: string, targetUserId: string) {
  try {
    logger.debug('[Social] Unfollowing user:', { currentUserId, targetUserId });

    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', currentUserId)
      .eq('following_id', targetUserId);

    if (error) throw error;

    logger.debug('[Social] Successfully unfollowed user');
    return { success: true, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to unfollow user:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Check if current user is following target user
 * @param currentUserId - Current user ID
 * @param targetUserId - Target user ID
 */
export async function isFollowing(currentUserId: string, targetUserId: string) {
  try {
    const { data, error } = await supabase
      .from('follows')
      .select('id')
      .eq('follower_id', currentUserId)
      .eq('following_id', targetUserId)
      .maybeSingle();

    if (error) throw error;

    return { isFollowing: !!data, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to check if following:', error);
    return { isFollowing: false, error: error.message };
  }
}

/**
 * Get followers count for a user
 * @param userId - User ID
 */
export async function getFollowersCount(userId: string) {
  try {
    const { count, error } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('following_id', userId);

    if (error) throw error;

    return { count: count || 0, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to get followers count:', error);
    return { count: 0, error: error.message };
  }
}

/**
 * Get following count for a user
 * @param userId - User ID
 */
export async function getFollowingCount(userId: string) {
  try {
    const { count, error } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('follower_id', userId);

    if (error) throw error;

    return { count: count || 0, error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to get following count:', error);
    return { count: 0, error: error.message };
  }
}

/**
 * Get list of followers for a user
 * @param userId - User ID
 */
export async function getFollowers(userId: string) {
  try {
    const { data, error } = await supabase
      .from('follows')
      .select(`
        follower_id,
        users!follows_follower_id_fkey (
          id,
          username,
          display_name,
          avatar_url,
          bio
        )
      `)
      .eq('following_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const followers = (data || []).map((follow: any) => follow.users);

    return { followers: followers as User[], error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to get followers:', error);
    return { followers: [], error: error.message };
  }
}

/**
 * Get list of users that a user is following
 * @param userId - User ID
 */
export async function getFollowing(userId: string) {
  try {
    const { data, error } = await supabase
      .from('follows')
      .select(`
        following_id,
        users!follows_following_id_fkey (
          id,
          username,
          display_name,
          avatar_url,
          bio
        )
      `)
      .eq('follower_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const following = (data || []).map((follow: any) => follow.users);

    return { following: following as User[], error: null };
  } catch (error: any) {
    logger.error('[Social] Failed to get following:', error);
    return { following: [], error: error.message };
  }
}
