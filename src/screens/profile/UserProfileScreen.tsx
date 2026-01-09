import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../services/supabase';
import { useUserMoviesList } from '../../hooks/useUserMovies';
import MovieListItem from '../../components/movie/MovieListItem';

type UserProfileScreenProps = {
  userId: string;
};

type NavigationProp = NativeStackNavigationProp<any>;

export function UserProfileScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<any>();
  const { userId } = route.params as UserProfileScreenProps;
  const [activeTab, setActiveTab] = useState<'watched' | 'bookmarked'>('watched');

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

  // Fetch user's movies
  const { data: watchedMovies, isLoading: watchedLoading } = useUserMoviesList('watched', userId);
  const { data: bookmarkedMovies, isLoading: bookmarkedLoading } = useUserMoviesList('bookmarked', userId);

  // Count reviews (watched movies with review text)
  const reviewsCount = watchedMovies?.filter(m => m.review && m.review.trim().length > 0).length || 0;

  const handleMoviePress = (movieId: number) => {
    navigation.navigate('MovieDetail', { movieId });
  };

  const handleBack = () => {
    navigation.goBack();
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

  const currentMovies = activeTab === 'watched' ? watchedMovies : bookmarkedMovies;
  const isLoading = activeTab === 'watched' ? watchedLoading : bookmarkedLoading;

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
              <Text className="text-text font-bodyBold text-lg">0</Text>
              <Text className="text-textTertiary text-xs">Followers</Text>
            </View>
            <View className="items-center">
              <Text className="text-text font-bodyBold text-lg">0</Text>
              <Text className="text-textTertiary text-xs">Following</Text>
            </View>
          </View>

          {/* Bio */}
          {userData.bio && (
            <Text className="text-textSecondary text-sm mt-4 text-center" numberOfLines={3}>
              {userData.bio}
            </Text>
          )}

          {/* Add Friend Button (Coming Soon) */}
          <TouchableOpacity
            disabled
            className="mt-6 bg-card border border-white/20 px-6 py-3 rounded-lg opacity-50"
            activeOpacity={0.7}
          >
            <Text className="text-textSecondary font-bodyBold text-base">Add Friend (Coming Soon)</Text>
          </TouchableOpacity>
        </View>

        {/* Lists Section */}
        <View className="px-4 py-6">
          <Text className="text-text text-xl font-headingBold mb-4">Lists</Text>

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
                    onPress={() => handleMoviePress(item.movie_id)}
                  />
                ))}
            </View>
          ) : (
            <View className="py-8 items-center">
              <Ionicons
                name={activeTab === 'watched' ? 'eye-outline' : 'bookmark-outline'}
                size={48}
                color="#737373"
              />
              <Text className="text-textSecondary text-base mt-4">
                {activeTab === 'watched'
                  ? 'No movies watched yet'
                  : 'No movies bookmarked yet'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
