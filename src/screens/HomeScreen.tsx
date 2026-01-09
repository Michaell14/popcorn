import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useFollowedUsersFeed } from '../hooks/useSocial';
import { useAuth } from '../contexts/AuthContext';
import { ActivityFeedItem } from '../components/social/ActivityFeedItem';
import { ActivityFeedItemSkeleton } from '../components/social/ActivityFeedItemSkeleton';
import { FeaturedMovies } from '../components/movie/FeaturedMovies';
import EmptyState from '../components/ui/EmptyState';
import type { ActivityFeedItem as ActivityType } from '../types';
import type { HomeStackParamList, TabNavigatorParamList } from '../types/navigation';

type NavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList>,
  BottomTabNavigationProp<TabNavigatorParamList>
>;

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { userProfile } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch activity from followed users only
  const { data: activities = [], isLoading, error, refetch } = useFollowedUsersFeed(
    userProfile?.id,
    20
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigation.navigate('Discover', { screen: 'DiscoverMain' });
    }
  };

  const renderItem = ({ item }: { item: ActivityType }) => (
    <ActivityFeedItem activity={item} />
  );

  const renderListHeader = () => (
    <View>
      {/* Search Bar */}
      <View className="px-4 pb-4">
        <View className="flex-row items-center bg-gray-200 rounded-lg px-3 py-2">
          <Ionicons name="search-outline" size={20} color="#737373" />
          <TextInput
            className="flex-1 ml-2 text-sm"
            placeholder="Search movies, directors, actors"
            placeholderTextColor="#737373"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
        </View>
      </View>

      {/* Featured Movies Carousel */}
      <FeaturedMovies />

      {/* Your Feed Header */}
      <View className="px-4 pt-4 pb-3">
        <Text className="text-text text-lg font-bodyBold">Your Feed:</Text>
      </View>
    </View>
  );

  const renderEmptyState = () => {
    if (isLoading) {
      return null; // Skeleton loaders are shown instead
    }

    return (
      <EmptyState
        icon="🎬"
        title="No Activity Yet"
        message="Start watching movies and follow users to see activity in your feed."
        actionText="Discover Movies"
        onActionPress={() => navigation.navigate('Discover', { screen: 'DiscoverMain' })}
      />
    );
  };

  const renderErrorState = () => (
    <View className="flex-1 items-center justify-center py-20">
      <Text className="text-6xl mb-4">⚠️</Text>
      <Text className="text-text text-xl font-bold mb-2">
        Oops! Something went wrong
      </Text>
      <Text className="text-textSecondary text-center px-8 mb-6">
        {error?.message || 'Failed to load activity feed'}
      </Text>
      <TouchableOpacity
        onPress={() => refetch()}
        className="bg-primary px-6 py-3 rounded-full"
      >
        <Text className="text-background font-semibold">Try Again</Text>
      </TouchableOpacity>
    </View>
  );

  const renderSkeletonLoaders = () => (
    <View className="px-4">
      {renderListHeader()}
      <ActivityFeedItemSkeleton />
      <ActivityFeedItemSkeleton />
      <ActivityFeedItemSkeleton />
      <ActivityFeedItemSkeleton />
      <ActivityFeedItemSkeleton />
    </View>
  );

  if (error) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        {/* Custom Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
          <Text className="text-text text-2xl font-headingBold">Popcorn</Text>
          <View className="flex-row items-center gap-4">
            <TouchableOpacity onPress={() => {/* TODO: Navigate to notifications */}}>
              <Ionicons name="notifications-outline" size={24} color="#ffffff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {/* TODO: Navigate to menu/settings */}}>
              <Ionicons name="menu-outline" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="flex-1 px-4">
          {renderErrorState()}
        </View>
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        {/* Custom Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
          <Text className="text-text text-2xl font-headingBold">Popcorn</Text>
          <View className="flex-row items-center gap-4">
            <TouchableOpacity onPress={() => {/* TODO: Navigate to notifications */}}>
              <Ionicons name="notifications-outline" size={24} color="#ffffff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {/* TODO: Navigate to menu/settings */}}>
              <Ionicons name="menu-outline" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="flex-1 pt-4">
          {renderSkeletonLoaders()}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* Custom Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
        <Text className="text-text text-2xl font-headingBold">Popcorn</Text>
        <View className="flex-row items-center gap-4">
          <TouchableOpacity onPress={() => {/* TODO: Navigate to notifications */}}>
            <Ionicons name="notifications-outline" size={24} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {/* TODO: Navigate to menu/settings */}}>
            <Ionicons name="menu-outline" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Feed List */}
      <FlatList
        data={activities}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 32,
        }}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ffffff"
            colors={['#ffffff']}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
