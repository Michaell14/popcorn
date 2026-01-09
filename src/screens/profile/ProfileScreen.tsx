import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  Alert,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useUserMoviesList } from '../../hooks/useUserMovies';
import { useActivityFeed } from '../../hooks/useSocial';
import { ActivityFeedItem } from '../../components/social/ActivityFeedItem';
import { logger } from '../../utils/logger';

export default function ProfileScreen({ navigation }: any) {
  const { userProfile, profileLoading, profileError, signOut } = useAuth();

  // Fetch list counts
  const { data: watchedMovies } = useUserMoviesList('watched');
  const { data: bookmarkedMovies } = useUserMoviesList('bookmarked');
  const { data: avoidedMovies } = useUserMoviesList('avoided');

  // Fetch user's recent activity (reviews)
  const { data: activityData, isLoading: activityLoading } = useActivityFeed();

  // Filter to only show current user's activity
  const userActivity = activityData?.filter((activity) => activity.user_id === userProfile?.id) || [];

  const watchedCount = watchedMovies?.length || 0;
  const bookmarkedCount = bookmarkedMovies?.length || 0;
  const avoidedCount = avoidedMovies?.length || 0;

  // Placeholder for reviews count (could be calculated from activity or user_movies with review text)
  const reviewsCount = watchedMovies?.filter(m => m.review)?.length || 16;
  const followersCount = 60; // Placeholder
  const followingCount = 52; // Placeholder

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
            {/* Avatar */}
            <View className="w-20 h-20 rounded-full bg-card items-center justify-center mr-4 border border-border">
              {userProfile.avatar_url ? (
                <Text className="text-4xl">🎬</Text>
              ) : (
                <Text className="text-3xl">👤</Text>
              )}
            </View>

            {/* Display Name and Stats */}
            <View className="flex-1">
              {/* Display Name */}
              <Text className="text-text text-xl font-headingBold mb-2">
                {userProfile.display_name || 'User'}
              </Text>

              {/* Stats Row */}
              <View className="flex-row gap-4">
                {/* Reviews */}
                <View className="items-center">
                  <Text className="text-text text-base font-bodyBold">
                    {reviewsCount}
                  </Text>
                  <Text className="text-textSecondary text-xs">
                    reviews
                  </Text>
                </View>

                {/* Followers */}
                <View className="items-center">
                  <Text className="text-text text-base font-bodyBold">
                    {followersCount}
                  </Text>
                  <Text className="text-textSecondary text-xs">
                    followers
                  </Text>
                </View>

                {/* Following */}
                <View className="items-center">
                  <Text className="text-text text-base font-bodyBold">
                    {followingCount}
                  </Text>
                  <Text className="text-textSecondary text-xs">
                    following
                  </Text>
                </View>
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
        </View>

        {/* Your Lists Section */}
        <View className="px-4 py-4">
          <Text className="text-text text-base font-bodyBold mb-3">
            Your Lists
          </Text>

          <View className="bg-card rounded-xl overflow-hidden">
            {/* Watched */}
            <TouchableOpacity
              className="flex-row items-center px-4 py-4 border-b border-border"
              onPress={() => navigation.navigate('Lists', { initialTab: 'watched' })}
            >
              <Ionicons name="eye" size={20} color="#ffffff" />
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
              onPress={() => navigation.navigate('Lists', { initialTab: 'bookmarked' })}
            >
              <Ionicons name="bookmark" size={20} color="#60a5fa" />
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
              onPress={() => navigation.navigate('Lists', { initialTab: 'avoided' })}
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

        {/* Recent Reviews Section */}
        <View className="px-4 py-4 pb-8">
          <Text className="text-text text-base font-bodyBold mb-3">
            Recent Reviews:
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
                  isOwnProfile={true}
                />
              ))}
            </View>
          ) : (
            <View className="bg-card rounded-xl py-8 items-center">
              <Ionicons name="film-outline" size={48} color="#737373" />
              <Text className="text-textSecondary text-sm mt-3">
                No reviews yet
              </Text>
              <Text className="text-textTertiary text-xs mt-1">
                Start watching movies to share your thoughts
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
