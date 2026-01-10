import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, Platform, ActionSheetIOS, Modal } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import type { ActivityFeedItem as ActivityType } from '../../types';
import { formatRelativeDate } from '../../utils/formatting';
import { useToggleLike } from '../../hooks/useSocial';
import { useAuth } from '../../contexts/AuthContext';
import { useAddToUserMovies, useRemoveFromUserMovies, useUserMoviesList } from '../../hooks/useUserMovies';
import { useDeleteActivity } from '../../hooks/useActivityFeed';
import UserAvatar from '../ui/UserAvatar';
import RatingBadge from '../ui/RatingBadge';
import { logger } from '../../utils/logger';

interface ActivityFeedItemProps {
  activity: ActivityType;
  isOwnProfile?: boolean;
  onEditReview?: (activity: ActivityType) => void;
}

type NavigationProp = NativeStackNavigationProp<any>;

export function ActivityFeedItem({ activity, isOwnProfile = false, onEditReview }: ActivityFeedItemProps) {
  const navigation = useNavigation<NavigationProp>();
  const { userProfile } = useAuth();
  const userId = userProfile?.id || '';
  const [menuVisible, setMenuVisible] = useState(false);

  // Check if this is the user's own review
  const isOwnReview = activity.user_id === userId;
  const canEdit = isOwnReview && (activity.action_type === 'watched' || activity.action_type === 'reviewed');

  // Social interactions
  const { mutate: toggleLike } = useToggleLike(activity.id, userId);
  const { mutate: addToUserMovies } = useAddToUserMovies();
  const { mutate: removeFromUserMovies } = useRemoveFromUserMovies();
  const { mutate: deleteActivity, isPending: isDeleting } = useDeleteActivity(userId);
  const { data: bookmarkedMovies } = useUserMoviesList('bookmarked');

  const isBookmarked = bookmarkedMovies?.some(m => m.movie_id === activity.movie_id);
  const isLiked = activity.is_liked || false;
  const likesCount = activity.likes_count || 0;
  const commentsCount = activity.comments_count || 0;

  const handlePress = () => {
    if (activity.movie_id) {
      navigation.navigate('MovieDetail', { movieId: activity.movie_id });
    }
  };

  const handleLike = (e?: any) => {
    e?.stopPropagation();
    if (!userId) {
      Alert.alert('Sign in required', 'Please sign in to like posts');
      return;
    }
    toggleLike();
  };

  const handleComment = (e?: any) => {
    e?.stopPropagation();
    navigation.navigate('PostDetails', { activityId: activity.id });
  };

  const handleUserPress = (e?: any) => {
    e?.stopPropagation();
    if (!activity.user_id) {
      return;
    }
    if (activity.user_id === userId) {
      // Navigate to Profile tab if it's the current user
      const parent = navigation.getParent();
      if (parent) {
        parent.navigate('Profile');
      }
      return;
    }
    // Navigate to UserProfile screen for other users
    navigation.navigate('UserProfile', { userId: activity.user_id });
  };

  const handleBookmark = (e?: any) => {
    e?.stopPropagation();
    if (!userId) {
      Alert.alert('Sign in required', 'Please sign in to bookmark movies');
      return;
    }

    if (!activity.movie_id || !activity.movies) return;

    // Toggle bookmark: remove if already bookmarked, add if not
    if (isBookmarked) {
      removeFromUserMovies(
        {
          movieId: activity.movie_id,
          status: 'bookmarked',
        },
        {
          onSuccess: () => {
            logger.debug('[ActivityFeedItem] Movie unbookmarked');
          },
          onError: (error: any) => {
            Alert.alert('Error', 'Failed to remove bookmark');
            logger.error('[ActivityFeedItem] Unbookmark error:', error);
          },
        }
      );
    } else {
      addToUserMovies(
        {
          movieId: activity.movie_id,
          status: 'bookmarked',
          movieDetails: {
            id: activity.movies.id,
            title: activity.movies.title,
            poster_path: activity.movies.poster_path || '',
            backdrop_path: null,
            overview: '',
            release_date: activity.movies.release_date || '',
            runtime: 0,
            vote_average: 0,
            vote_count: 0,
            genres: [],
            credits: {
              cast: [],
              crew: [],
            },
          },
        },
        {
          onSuccess: () => {
            logger.debug('[ActivityFeedItem] Movie bookmarked');
          },
          onError: (error: any) => {
            Alert.alert('Error', 'Failed to bookmark movie');
            logger.error('[ActivityFeedItem] Bookmark error:', error);
          },
        }
      );
    }
  };

  const getActionText = () => {
    switch (activity.action_type) {
      case 'watched':
        return 'watched';
      case 'bookmarked':
        return 'bookmarked';
      case 'reviewed':
        return 'reviewed';
      default:
        return 'added';
    }
  };

  const handleMenuPress = () => {
    if (Platform.OS === 'ios') {
      showIOSActionSheet();
    } else {
      setMenuVisible(true);
    }
  };

  const showIOSActionSheet = () => {
    const options = ['Edit Review', 'Delete Review', 'Cancel'];
    const destructiveButtonIndex = 1;
    const cancelButtonIndex = 2;

    ActionSheetIOS.showActionSheetWithOptions(
      {
        options,
        destructiveButtonIndex,
        cancelButtonIndex,
        title: activity.movies?.title || 'Review Options',
      },
      (buttonIndex) => {
        if (buttonIndex === 0) {
          handleEditReview();
        } else if (buttonIndex === 1) {
          handleDeleteConfirmation();
        }
      }
    );
  };

  const handleEditReview = () => {
    setMenuVisible(false);
    // Call parent's edit handler if provided
    if (onEditReview) {
      onEditReview(activity);
    }
  };

  const handleDeleteConfirmation = () => {
    setMenuVisible(false);
    const movieTitle = activity.movies?.title || 'this movie';

    Alert.alert(
      'Delete Review',
      `Delete your review of "${movieTitle}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            logger.debug('[ActivityFeedItem] Deleting activity:', activity.id);
            deleteActivity(activity.id, {
              onSuccess: () => {
                logger.debug('[ActivityFeedItem] Review deleted successfully');
                Alert.alert('Success', 'Review deleted');
              },
              onError: (error: any) => {
                const errorMessage = error?.message || 'Failed to delete review';
                Alert.alert('Error', errorMessage);
                logger.error('[ActivityFeedItem] Delete error:', error);
              },
            });
          },
        },
      ]
    );
  };

  const handleAndroidMenuAction = (action: string) => {
    setMenuVisible(false);
    setTimeout(() => {
      if (action === 'edit') {
        handleEditReview();
      } else if (action === 'delete') {
        handleDeleteConfirmation();
      }
    }, 300);
  };

  return (
    <View className="border-b border-border/30 pb-4 mb-4">
      <View className="flex-row">
        {/* User Avatar */}
        <TouchableOpacity
          onPress={handleUserPress}
          activeOpacity={0.7}
          className="mr-3"
          testID="avatar-button"
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`View ${activity.users?.display_name || activity.users?.username}'s profile`}
        >
          <UserAvatar
            uri={activity.users?.avatar_url}
            name={activity.users?.display_name || activity.users?.username}
            size={40}
          />
        </TouchableOpacity>

        {/* Activity Content - using flex-col with tight gaps */}
        <View className="flex-1 gap-y-2">
          {/* Header Row: User Info + Score */}
          <View className="flex-row items-start">
            {/* Left: User info and timestamp */}
            <View className="flex-1 mr-3">
              <Text className="text-[15px]">
                <Text
                  onPress={handleUserPress}
                  className="text-text font-semibold"
                  testID="username-button"
                >
                  {isOwnProfile ? 'You' : (activity.users?.display_name || activity.users?.username || 'User')}
                </Text>
                <Text className="text-textSecondary">
                  {' '}{getActionText()}{' '}
                </Text>
                <Text
                  onPress={handlePress}
                  className="text-text font-semibold"
                >
                  {activity.movies?.title || ''}
                </Text>
              </Text>
              {/* Timestamp directly below user info */}
              <Text className="text-textTertiary text-xs mt-0.5">
                {formatRelativeDate(activity.created_at)}
              </Text>
            </View>

            {/* Right: Score Badge only */}
            {activity.action_type === 'watched' && activity.rating && (
              <RatingBadge rating={activity.rating} size="large" />
            )}
          </View>

          {/* Review Text (if present) */}
          {activity.review && (
            <TouchableOpacity onPress={handleComment} activeOpacity={0.7}>
              <Text className="text-text text-[15px] leading-5" numberOfLines={3}>
                {activity.review}
              </Text>
            </TouchableOpacity>
          )}

          {/* Footer Row: Action Icons (left) + Three Dots Menu (right) */}
          <View className="flex-row items-center justify-between mt-1">
            {/* Left: Like, Comment, Bookmark */}
            <View className="flex-row items-center gap-5">
              {/* Like Button */}
              <TouchableOpacity
                onPress={handleLike}
                activeOpacity={0.7}
                className="flex-row items-center gap-1.5"
                testID="like-button"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={isLiked ? "Unlike post" : "Like post"}
                accessibilityHint={`${likesCount} likes`}
              >
                <Ionicons
                  name={isLiked ? "heart" : "heart-outline"}
                  size={20}
                  color={isLiked ? "#ef4444" : "#a3a3a3"}
                />
                {likesCount > 0 && (
                  <Text className="text-textTertiary text-xs">
                    {likesCount}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Comment Button */}
              <TouchableOpacity
                onPress={handleComment}
                activeOpacity={0.7}
                className="flex-row items-center gap-1.5"
                testID="comment-button"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="View comments"
                accessibilityHint={`${commentsCount} comments`}
              >
                <Ionicons name="chatbubble-outline" size={20} color="#a3a3a3" />
                {commentsCount > 0 && (
                  <Text className="text-textTertiary text-xs">
                    {commentsCount}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Bookmark Button */}
              <TouchableOpacity
                onPress={handleBookmark}
                activeOpacity={0.7}
                className="flex-row items-center gap-1.5"
                testID="bookmark-button"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={isBookmarked ? "Remove bookmark" : "Bookmark movie"}
                accessibilityHint="Save movie to your bookmarked list"
              >
                <Ionicons
                  name={isBookmarked ? "bookmark" : "bookmark-outline"}
                  size={20}
                  color={isBookmarked ? "#fbbf24" : "#a3a3a3"}
                />
              </TouchableOpacity>
            </View>

            {/* Right: Three-dot menu */}
            {canEdit && (
              <TouchableOpacity
                onPress={handleMenuPress}
                className="p-1"
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Review options"
                accessibilityHint="Edit or delete your review"
              >
                <Ionicons name="ellipsis-horizontal" size={18} color="#737373" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Android Action Menu Modal */}
      {Platform.OS === 'android' && canEdit && (
        <Modal
          visible={menuVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setMenuVisible(false)}
        >
          <TouchableOpacity
            className="flex-1 bg-black/50 justify-end"
            activeOpacity={1}
            onPress={() => setMenuVisible(false)}
          >
            <View className="bg-card rounded-t-3xl">
              {/* Header */}
              <View className="p-4 border-b border-border/30">
                <Text className="text-text font-bodyBold text-lg" numberOfLines={2}>
                  {activity.movies?.title || 'Review Options'}
                </Text>
              </View>

              {/* Menu Options */}
              <View className="pb-4">
                {/* Edit Review */}
                <TouchableOpacity
                  className="px-4 py-4 border-b border-border/30"
                  onPress={() => handleAndroidMenuAction('edit')}
                  activeOpacity={0.7}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="create-outline" size={20} color="#ffffff" />
                    <Text className="text-text text-base ml-3">Edit Review</Text>
                  </View>
                </TouchableOpacity>

                {/* Delete Review */}
                <TouchableOpacity
                  className="px-4 py-4 border-b border-border/30"
                  onPress={() => handleAndroidMenuAction('delete')}
                  activeOpacity={0.7}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    <Text className="text-error text-base ml-3">Delete Review</Text>
                  </View>
                </TouchableOpacity>

                {/* Cancel */}
                <TouchableOpacity
                  className="px-4 py-4"
                  onPress={() => setMenuVisible(false)}
                  activeOpacity={0.7}
                >
                  <Text className="text-textSecondary text-base text-center">Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
}
