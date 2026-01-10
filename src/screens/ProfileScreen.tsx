import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  Alert,
  Share,
  Image,
} from 'react-native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../contexts/AuthContext';
import { useUserMoviesList } from '../hooks/useUserMovies';
import {
  useActivityFeed,
  useFollowersCount,
  useFollowingCount,
  useIsFollowing,
  useFollowUser,
  useUnfollowUser,
} from '../hooks/useSocial';
import { ActivityFeedItem } from '../components/social/ActivityFeedItem';
import EditReviewModal from '../components/movie/EditReviewModal';
import { authService } from '../services/auth';
import type { ProfileStackParamList, TabNavigatorParamList } from '../types/navigation';
import type { ActivityFeedItem as ActivityType } from '../types';
import { logger } from '../utils/logger';

type ProfileScreenNavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<ProfileStackParamList, 'ProfileMain'>,
  BottomTabNavigationProp<TabNavigatorParamList>
>;
type ProfileScreenRouteProp = RouteProp<ProfileStackParamList, 'ProfileMain'>;

interface ProfileScreenProps {
  navigation: ProfileScreenNavigationProp;
  route: ProfileScreenRouteProp;
}

export default function ProfileScreen({ navigation, route }: ProfileScreenProps) {
  const { userProfile, profileLoading, profileError, signOut, refreshProfile } = useAuth();

  // Get userId from route params (if viewing another user's profile)
  // If no userId provided, show current user's profile
  const targetUserId = route?.params?.userId;
  const isOwnProfile = !targetUserId || targetUserId === userProfile?.id;
  const displayUserId = targetUserId || userProfile?.id;

  // Avatar upload state
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [optimisticAvatarUrl, setOptimisticAvatarUrl] = useState<string | null>(null);

  // Edit review modal state
  const [editingActivity, setEditingActivity] = useState<ActivityType | null>(null);

  // Fetch list counts (for own profile)
  const { data: watchedMovies } = useUserMoviesList('watched');
  const { data: bookmarkedMovies } = useUserMoviesList('bookmarked');
  const { data: avoidedMovies } = useUserMoviesList('avoided');

  // Fetch user's recent activity (reviews)
  const { data: activityData, isLoading: activityLoading } = useActivityFeed();

  // Filter to show activity for the displayed user
  const userActivity = activityData?.filter((activity) => activity.user_id === displayUserId) || [];

  const watchedCount = watchedMovies?.length || 0;
  const bookmarkedCount = bookmarkedMovies?.length || 0;
  const avoidedCount = avoidedMovies?.length || 0;

  // Reviews count from watched movies with review text
  const reviewsCount = watchedMovies?.filter(m => m.review)?.length || 0;

  // Real follower/following counts from API
  const { data: followersData } = useFollowersCount(displayUserId);
  const { data: followingData } = useFollowingCount(displayUserId);
  const followersCount = followersData?.count || 0;
  const followingCount = followingData?.count || 0;

  // Follow status and mutations (only when viewing another user)
  const { data: followStatusData } = useIsFollowing(userProfile?.id, targetUserId);
  const isFollowing = followStatusData?.isFollowing || false;
  const followMutation = useFollowUser(userProfile?.id || '');
  const unfollowMutation = useUnfollowUser(userProfile?.id || '');

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  const handleShareProfile = async () => {
    try {
      await Share.share({
        message: `Check out ${userProfile?.display_name || 'my'}'s movie profile on Popcorn!`,
      });
    } catch (error) {
      logger.error('Share error:', error);
    }
  };

  const handleEditReview = (activity: ActivityType) => {
    logger.debug('[ProfileScreen] Opening edit modal for activity:', activity.id);
    setEditingActivity(activity);
  };

  const handleCloseEditModal = () => {
    setEditingActivity(null);
  };

  const handleFollowToggle = async () => {
    if (!targetUserId) return;

    try {
      if (isFollowing) {
        await unfollowMutation.mutateAsync(targetUserId);
      } else {
        await followMutation.mutateAsync(targetUserId);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update follow status';
      logger.error('Follow toggle error:', error);
      Alert.alert('Error', errorMessage);
    }
  };

  const handlePickImage = async () => {
    try {
      // Request permissions
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow access to your photo library to upload a profile picture.'
        );
        return;
      }

      // Pick image
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images' as any,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7, // Compress to 70% quality
      });

      if (result.canceled || !result.assets || !result.assets[0]) {
        return;
      }

      const selectedImage = result.assets[0];

      // Check if userProfile is available
      if (!userProfile) {
        Alert.alert('Error', 'User profile not loaded. Please try again.');
        return;
      }

      // Set optimistic UI
      setOptimisticAvatarUrl(selectedImage.uri);
      setIsUploadingAvatar(true);

      // Extract file extension
      const fileExtension = selectedImage.uri.split('.').pop() || 'jpg';

      // Upload to Supabase
      const uploadResult = await authService.uploadAvatar(
        userProfile.id,
        selectedImage.uri,
        fileExtension
      );

      if (uploadResult.error) {
        throw new Error(uploadResult.error);
      }

      // Update profile with new avatar URL
      const updateResult = await authService.updateProfile(userProfile.id, {
        avatar_url: uploadResult.url || undefined,
      });

      if (updateResult.error) {
        throw new Error(updateResult.error);
      }

      // Refresh profile to get updated data
      if (refreshProfile) {
        await refreshProfile();
      }

      setOptimisticAvatarUrl(null);
      Alert.alert('Success', 'Profile picture updated!');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to upload profile picture';
      logger.error('Error uploading avatar:', error);
      setOptimisticAvatarUrl(null);
      Alert.alert('Error', errorMessage);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  if (profileLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#ffffff" />
          <Text className="text-textSecondary mt-4">Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (profileError || !userProfile) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          <Text className="text-text text-lg font-bodyBold mt-4">
            Failed to load profile
          </Text>
          <Text className="text-textSecondary text-center mt-2">
            {profileError || 'An error occurred'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Custom Header Bar */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
        <Text className="text-text text-base font-bodyMedium">
          @{userProfile.username || 'user'}
        </Text>
        <View className="flex-row items-center gap-4">
          <TouchableOpacity onPress={() => {/* TODO: Navigate to notifications */}}>
            <Ionicons name="notifications-outline" size={24} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSignOut}>
            <Ionicons name="menu-outline" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Profile Identity Section */}
        <View className="px-4 py-6">
          <View className="flex-row mb-4">
            {/* Avatar with upload functionality (only for own profile) */}
            <TouchableOpacity
              onPress={isOwnProfile ? handlePickImage : undefined}
              disabled={isUploadingAvatar || !isOwnProfile}
              activeOpacity={isOwnProfile ? 0.7 : 1}
              className="relative mr-4"
            >
              <View className="w-20 h-20 rounded-full bg-card items-center justify-center border border-border overflow-hidden">
                {optimisticAvatarUrl || userProfile.avatar_url ? (
                  <Image
                    source={{ uri: optimisticAvatarUrl || userProfile.avatar_url || undefined }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-3xl">👤</Text>
                )}
              </View>

              {/* Camera icon badge (only for own profile) */}
              {isOwnProfile && (
                <View className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-accent items-center justify-center border-2 border-background">
                  {isUploadingAvatar ? (
                    <ActivityIndicator size="small" color="#1a1a1a" />
                  ) : (
                    <Ionicons name="camera" size={14} color="#1a1a1a" />
                  )}
                </View>
              )}
            </TouchableOpacity>

            {/* Display Name and Stats */}
            <View className="flex-1">
              {/* Display Name */}
              <Text className="text-text text-xl font-headingBold mb-2">
                {userProfile.display_name || 'User'}
              </Text>

              {/* Stats Row */}
              <View className="flex-row gap-4">
                {/* Reviews */}
                <TouchableOpacity className="items-center" activeOpacity={0.7}>
                  <Text className="text-text text-base font-bodyBold">
                    {reviewsCount}
                  </Text>
                  <Text className="text-textSecondary text-xs">
                    reviews
                  </Text>
                </TouchableOpacity>

                {/* Followers */}
                <TouchableOpacity
                  className="items-center"
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('FollowersScreen', {
                    userId: displayUserId,
                    username: userProfile?.username || 'user',
                    tab: 'followers',
                  })}
                >
                  <Text className="text-text text-base font-bodyBold">
                    {followersCount}
                  </Text>
                  <Text className="text-textSecondary text-xs">
                    followers
                  </Text>
                </TouchableOpacity>

                {/* Following */}
                <TouchableOpacity
                  className="items-center"
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('FollowersScreen', {
                    userId: displayUserId,
                    username: userProfile?.username || 'user',
                    tab: 'following',
                  })}
                >
                  <Text className="text-text text-base font-bodyBold">
                    {followingCount}
                  </Text>
                  <Text className="text-textSecondary text-xs">
                    following
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Bio */}
          {userProfile.bio && (
            <Text className="text-text text-sm leading-5 mb-4">
              {userProfile.bio}
            </Text>
          )}

          {/* Action Buttons */}
          {isOwnProfile ? (
            <View className="flex-row gap-2">
              <TouchableOpacity
                className="flex-1 bg-card py-2 rounded-lg"
                onPress={() => navigation.navigate('EditProfile')}
              >
                <Text className="text-text text-center text-sm font-bodyMedium">
                  edit profile
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-card py-2 rounded-lg"
                onPress={handleShareProfile}
              >
                <Text className="text-text text-center text-sm font-bodyMedium">
                  share profile
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="flex-row gap-2">
              <TouchableOpacity
                className={`flex-1 py-2 rounded-lg ${
                  isFollowing ? 'bg-card' : 'bg-primary'
                }`}
                onPress={handleFollowToggle}
                disabled={followMutation.isPending || unfollowMutation.isPending}
              >
                {followMutation.isPending || unfollowMutation.isPending ? (
                  <ActivityIndicator size="small" color={isFollowing ? '#ffffff' : '#ffffff'} />
                ) : (
                  <Text
                    className={`text-center text-sm font-bodyMedium ${
                      isFollowing ? 'text-text' : 'text-background'
                    }`}
                  >
                    {isFollowing ? 'following' : 'follow'}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-card py-2 rounded-lg"
                onPress={handleShareProfile}
              >
                <Text className="text-text text-center text-sm font-bodyMedium">
                  share profile
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Your Lists Section (only for own profile) */}
        {isOwnProfile && (
          <View className="px-4 py-4">
            <Text className="text-text text-base font-bodyBold mb-3">
              Your Lists
            </Text>

            <View className="bg-card rounded-xl overflow-hidden">
              {/* Watched */}
              <TouchableOpacity
                className="flex-row items-center px-4 py-4 border-b border-border"
                onPress={() => navigation.navigate('Lists', { screen: 'ListsMain' })}
              >
                <Ionicons name="eye" size={20} color="#4ade80" />
                <Text className="text-text text-sm font-bodyMedium ml-3 flex-1">
                  Watched
                </Text>
                <Text className="text-textSecondary text-sm mr-2">
                  {watchedCount}
                </Text>
                <Ionicons name="chevron-forward" size={20} color="#737373" />
              </TouchableOpacity>

              {/* Bookmarked */}
              <TouchableOpacity
                className="flex-row items-center px-4 py-4 border-b border-border"
                onPress={() => navigation.navigate('Lists', { screen: 'ListsMain' })}
              >
                <Ionicons name="bookmark" size={20} color="#fbbf24" />
                <Text className="text-text text-sm font-bodyMedium ml-3 flex-1">
                  Bookmarked
                </Text>
                <Text className="text-textSecondary text-sm mr-2">
                  {bookmarkedCount}
                </Text>
                <Ionicons name="chevron-forward" size={20} color="#737373" />
              </TouchableOpacity>

              {/* Avoided */}
              <TouchableOpacity
                className="flex-row items-center px-4 py-4"
                onPress={() => navigation.navigate('Lists', { screen: 'ListsMain' })}
              >
                <Ionicons name="ban" size={20} color="#ef4444" />
                <Text className="text-text text-sm font-bodyMedium ml-3 flex-1">
                  Avoided
                </Text>
                <Text className="text-textSecondary text-sm mr-2">
                  {avoidedCount}
                </Text>
                <Ionicons name="chevron-forward" size={20} color="#737373" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Recent Reviews Section */}
        <View className="px-4 py-4 pb-8">
          <Text className="text-text text-base font-bodyBold mb-3">
            {isOwnProfile ? 'Recent Reviews:' : 'Reviews:'}
          </Text>

          {activityLoading ? (
            <View className="py-8 items-center">
              <ActivityIndicator size="small" color="#ffffff" />
            </View>
          ) : userActivity.length > 0 ? (
            <View>
              {userActivity.slice(0, 5).map((activity) => (
                <ActivityFeedItem
                  key={activity.id}
                  activity={activity}
                  isOwnProfile={isOwnProfile}
                  onEditReview={isOwnProfile ? handleEditReview : undefined}
                />
              ))}
            </View>
          ) : (
            <View className="bg-card rounded-xl py-8 items-center">
              <Ionicons name="film-outline" size={48} color="#737373" />
              <Text className="text-textSecondary text-sm mt-3">
                No reviews yet
              </Text>
              {isOwnProfile && (
                <Text className="text-textTertiary text-xs mt-1">
                  Start watching movies to share your thoughts
                </Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Edit Review Modal */}
      {editingActivity && (
        <EditReviewModal
          visible={!!editingActivity}
          activityId={editingActivity.id}
          userId={userProfile?.id || ''}
          movieTitle={editingActivity.movies?.title || 'Movie'}
          initialRating={editingActivity.rating || 0}
          initialReview={editingActivity.review || ''}
          onClose={handleCloseEditModal}
        />
      )}
    </SafeAreaView>
  );
}
