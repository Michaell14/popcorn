import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../services/supabase';
import { useUserMoviesList, useRemoveFromUserMovies } from '../../hooks/useUserMovies';
import MovieListItem from '../../components/movie/MovieListItem';
import { useAuth } from '../../contexts/AuthContext';
import {
  useIsFollowing,
  useFollowToggle,
  useFollowerCount,
  useFollowingCount,
} from '../../hooks/useFollow';

type UserProfileScreenProps = {
  userId: string;
};

type NavigationProp = NativeStackNavigationProp<any>;

export function UserProfileScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<any>();
  const { userId } = route.params as UserProfileScreenProps;
  const [activeTab, setActiveTab] = useState<'watched' | 'bookmarked' | 'avoided'>('watched');

  // Get current user
  const { user: currentUser } = useAuth();
  const isOwnProfile = currentUser?.id === userId;

  // Follow state
  const { data: isFollowing, isLoading: followCheckLoading } = useIsFollowing(
    currentUser?.id,
    userId
  );
  const followMutation = useFollowToggle();

  // Follower/following counts
  const { data: followerCount } = useFollowerCount(userId);
  const { data: followingCount } = useFollowingCount(userId);

  // Privacy: Only show lists if own profile OR following the user
  const canViewLists = isOwnProfile || isFollowing;

  // Mutation for removing movies (only for own profile)
  const removeMovieMutation = useRemoveFromUserMovies();

  // Fetch user data
  const { data: userData, isLoading: userLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      return data;
    },
  });

  // Fetch user's movies (only if allowed to view)
  const { data: watchedMovies, isLoading: watchedLoading } = useUserMoviesList('watched', userId, canViewLists);
  const { data: bookmarkedMovies, isLoading: bookmarkedLoading } = useUserMoviesList('bookmarked', userId, canViewLists);
  // Avoided list is ALWAYS private - only fetch for own profile
  const { data: avoidedMovies, isLoading: avoidedLoading } = useUserMoviesList('avoided', userId, isOwnProfile);

  // Count reviews (watched movies with review text)
  const reviewsCount = watchedMovies?.filter(m => m.review && m.review.trim().length > 0).length || 0;

  const handleMoviePress = (movieId: number) => {
    navigation.navigate('MovieDetail', { movieId });
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleFollowToggle = () => {
    if (!currentUser?.id) {
      Alert.alert('Error', 'You must be logged in to follow users');
      return;
    }

    followMutation.mutate({
      userId: currentUser.id,
      targetUserId: userId,
    });
  };

  const handleRemoveMovie = (movieId: number, listType: 'watched' | 'bookmarked' | 'avoided') => {
    if (!isOwnProfile) {
      Alert.alert('Not Available', 'You cannot remove movies from other users\' lists');
      return;
    }

    removeMovieMutation.mutate({
      movieId,
      status: listType,
    });
  };

  if (userLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#4ade80" />
        </View>
      </SafeAreaView>
    );
  }

  if (!userData) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-4">
          <Ionicons name="person-outline" size={64} color="#737373" />
          <Text className="text-text text-lg font-bodyBold mt-4">User not found</Text>
          <Text className="text-textSecondary text-sm mt-2 text-center">
            This user may have been deleted or doesn't exist.
          </Text>
          <TouchableOpacity
            onPress={handleBack}
            className="mt-6 bg-primary px-6 py-3 rounded-lg"
            activeOpacity={0.7}
          >
            <Text className="text-background font-bodyBold text-base">Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const getUserInitials = () => {
    const name = userData.display_name || userData.username || 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const currentMovies =
    activeTab === 'watched'
      ? watchedMovies
      : activeTab === 'bookmarked'
      ? bookmarkedMovies
      : avoidedMovies;
  const isLoading =
    activeTab === 'watched'
      ? watchedLoading
      : activeTab === 'bookmarked'
      ? bookmarkedLoading
      : avoidedLoading;

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-white/10">
        <TouchableOpacity onPress={handleBack} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-text text-lg font-bodyBold">
          {userData.display_name || userData.username}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* User Info Section */}
        <View className="items-center px-4 py-6 border-b border-white/10">
          {/* Avatar */}
          {userData.avatar_url ? (
            <Image
              source={{ uri: userData.avatar_url }}
              className="w-20 h-20 rounded-full mb-4"
            />
          ) : (
            <View className="w-20 h-20 rounded-full bg-primary items-center justify-center mb-4">
              <Text className="text-background font-bold text-2xl">
                {getUserInitials()}
              </Text>
            </View>
          )}

          {/* Display Name */}
          <Text className="text-text font-headingBold text-2xl mb-1">
            {userData.display_name || userData.username}
          </Text>

          {/* Username */}
          <Text className="text-textSecondary text-base mb-4">
            @{userData.username}
          </Text>

          {/* Stats Row */}
          <View className="flex-row items-center gap-6">
            <View className="items-center">
              <Text className="text-text font-bodyBold text-lg">{reviewsCount}</Text>
              <Text className="text-textTertiary text-xs">Reviews</Text>
            </View>
            <View className="items-center">
              <Text className="text-text font-bodyBold text-lg">{followerCount || 0}</Text>
              <Text className="text-textTertiary text-xs">Followers</Text>
            </View>
            <View className="items-center">
              <Text className="text-text font-bodyBold text-lg">{followingCount || 0}</Text>
              <Text className="text-textTertiary text-xs">Following</Text>
            </View>
          </View>

          {/* Bio */}
          {userData.bio && (
            <Text className="text-textSecondary text-sm mt-4 text-center" numberOfLines={3}>
              {userData.bio}
            </Text>
          )}

          {/* Follow Button (only show if not own profile) */}
          {!isOwnProfile && (
            <TouchableOpacity
              onPress={handleFollowToggle}
              disabled={followMutation.isPending || followCheckLoading}
              className={`mt-6 px-8 py-3 rounded-full ${
                isFollowing
                  ? 'bg-card border-2 border-primary'
                  : 'bg-primary'
              }`}
              activeOpacity={0.7}
            >
              <Text
                className={`text-center font-bodyBold text-base ${
                  isFollowing ? 'text-primary' : 'text-background'
                }`}
              >
                {followMutation.isPending
                  ? 'Loading...'
                  : isFollowing
                  ? 'Following'
                  : 'Follow'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Lists Section */}
        <View className="px-4 py-6">
          <Text className="text-text text-xl font-headingBold mb-4">Lists</Text>

          {canViewLists ? (
            <>
              {/* Tabs */}
              <View className="flex-row mb-4 bg-card rounded-lg p-1">
                <TouchableOpacity
                  onPress={() => setActiveTab('watched')}
                  className={`flex-1 py-3 rounded-md ${
                    activeTab === 'watched' ? 'bg-tabActive' : 'bg-transparent'
                  }`}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-center font-bodyBold ${
                      activeTab === 'watched' ? 'text-white' : 'text-textSecondary'
                    }`}
                  >
                    Watched ({watchedMovies?.length || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setActiveTab('bookmarked')}
                  className={`flex-1 py-3 rounded-md ${
                    activeTab === 'bookmarked' ? 'bg-tabActive' : 'bg-transparent'
                  }`}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-center font-bodyBold ${
                      activeTab === 'bookmarked' ? 'text-white' : 'text-textSecondary'
                    }`}
                  >
                    Bookmarked ({bookmarkedMovies?.length || 0})
                  </Text>
                </TouchableOpacity>

                {/* Avoided tab - only show on own profile */}
                {isOwnProfile && (
                  <TouchableOpacity
                    onPress={() => setActiveTab('avoided')}
                    className={`flex-1 py-3 rounded-md ${
                      activeTab === 'avoided' ? 'bg-tabActive' : 'bg-transparent'
                    }`}
                    activeOpacity={0.7}
                  >
                    <Text
                      className={`text-center font-bodyBold ${
                        activeTab === 'avoided' ? 'text-white' : 'text-textSecondary'
                      }`}
                    >
                      Avoided ({avoidedMovies?.length || 0})
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Movie List */}
              {isLoading ? (
                <View className="py-8 items-center">
                  <ActivityIndicator size="large" color="#4ade80" />
                </View>
              ) : currentMovies && currentMovies.length > 0 ? (
                <View className="gap-3">
                  {currentMovies
                    .filter((item) => item.movies) // Only show items with movie data
                    .map((item) => (
                      <MovieListItem
                        key={item.id}
                        movie={item.movies!} // Safe to use ! here because of filter above
                        userMovie={item}
                        listType={activeTab}
                        onPress={() => handleMoviePress(item.movie_id)}
                        onRemove={() => handleRemoveMovie(item.movie_id, activeTab)}
                      />
                    ))}
                </View>
              ) : (
                <View className="py-8 items-center">
                  <Ionicons
                    name={
                      activeTab === 'watched'
                        ? 'eye-outline'
                        : activeTab === 'bookmarked'
                        ? 'bookmark-outline'
                        : 'ban-outline'
                    }
                    size={48}
                    color="#737373"
                  />
                  <Text className="text-textSecondary text-base mt-4">
                    {activeTab === 'watched'
                      ? 'No movies watched yet'
                      : activeTab === 'bookmarked'
                      ? 'No movies bookmarked yet'
                      : 'No movies avoided yet'}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <>
              {/* Watched List - Locked State */}
              <View className="mb-6">
                <View className="flex-row items-center mb-3">
                  <Ionicons name="eye" size={24} color="#4ade80" />
                  <Text className="text-text font-bodyBold text-lg ml-2">Watched</Text>
                  <Ionicons name="lock-closed" size={18} color="#737373" className="ml-2" />
                </View>
                <View className="bg-card rounded-xl p-8 items-center border-2 border-white/5">
                  <Ionicons name="lock-closed" size={56} color="#737373" />
                  <Text className="text-text font-bodyBold text-base mt-4">
                    Follow to See Watched Movies
                  </Text>
                  <Text className="text-textSecondary text-center mt-2 mb-4">
                    Follow {userData?.display_name || userData?.username} to view their watched list
                  </Text>
                  {/* Inline Follow Button */}
                  <TouchableOpacity
                    onPress={handleFollowToggle}
                    disabled={followMutation.isPending || followCheckLoading}
                    className="bg-primary px-8 py-3 rounded-full"
                    activeOpacity={0.7}
                  >
                    <Text className="text-background font-bodyBold text-base">
                      {followMutation.isPending ? 'Loading...' : 'Follow'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Bookmarked List - Locked State */}
              <View className="mb-6">
                <View className="flex-row items-center mb-3">
                  <Ionicons name="bookmark" size={24} color="#fbbf24" />
                  <Text className="text-text font-bodyBold text-lg ml-2">Bookmarked</Text>
                  <Ionicons name="lock-closed" size={18} color="#737373" className="ml-2" />
                </View>
                <View className="bg-card rounded-xl p-8 items-center border-2 border-white/5">
                  <Ionicons name="lock-closed" size={56} color="#737373" />
                  <Text className="text-text font-bodyBold text-base mt-4">
                    Follow to See Bookmarked Movies
                  </Text>
                  <Text className="text-textSecondary text-center mt-2 mb-4">
                    Follow {userData?.display_name || userData?.username} to view their bookmarks
                  </Text>
                  {/* Inline Follow Button */}
                  <TouchableOpacity
                    onPress={handleFollowToggle}
                    disabled={followMutation.isPending || followCheckLoading}
                    className="bg-primary px-8 py-3 rounded-full"
                    activeOpacity={0.7}
                  >
                    <Text className="text-background font-bodyBold text-base">
                      {followMutation.isPending ? 'Loading...' : 'Follow'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
