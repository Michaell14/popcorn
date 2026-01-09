import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useUserMoviesList, useRemoveFromUserMovies, useAddToUserMovies } from '../hooks/useUserMovies';
import MovieListItem from '../components/movie/MovieListItem';
import MovieListItemCompact from '../components/movie/MovieListItemCompact';
import SegmentedControl from '../components/ui/SegmentedControl';
import EmptyState from '../components/ui/EmptyState';
import { UserMovie } from '../types';
import type { ListsStackParamList, TabNavigatorParamList } from '../types/navigation';
import { logger } from '../utils/logger';
import { SPACING } from '../constants/spacing';

type ViewMode = 'detailed' | 'compact';

type ListsScreenNavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<ListsStackParamList, 'ListsMain'>,
  BottomTabNavigationProp<TabNavigatorParamList>
>;

interface ListsScreenProps {
  navigation: ListsScreenNavigationProp;
}

export default function ListsScreen({ navigation }: ListsScreenProps) {
  const [selectedTab, setSelectedTab] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('detailed');

  // Fetch data for all tabs
  const {
    data: watchedMovies,
    isLoading: watchedLoading,
    refetch: refetchWatched,
  } = useUserMoviesList('watched');

  const {
    data: bookmarkedMovies,
    isLoading: bookmarkedLoading,
    refetch: refetchBookmarked,
  } = useUserMoviesList('bookmarked');

  const {
    data: avoidedMovies,
    isLoading: avoidedLoading,
    refetch: refetchAvoided,
  } = useUserMoviesList('avoided');

  const { mutate: removeMovie } = useRemoveFromUserMovies();
  const { mutate: addMovie } = useAddToUserMovies();

  // Get current tab data
  const getCurrentData = () => {
    if (selectedTab === 0) return watchedMovies || [];
    if (selectedTab === 1) return bookmarkedMovies || [];
    return avoidedMovies || [];
  };

  const getCurrentStatus = (): 'watched' | 'bookmarked' | 'avoided' => {
    if (selectedTab === 0) return 'watched';
    if (selectedTab === 1) return 'bookmarked';
    return 'avoided';
  };

  const isLoading = () => {
    if (selectedTab === 0) return watchedLoading;
    if (selectedTab === 1) return bookmarkedLoading;
    return avoidedLoading;
  };

  const handleRefresh = () => {
    if (selectedTab === 0) refetchWatched();
    else if (selectedTab === 1) refetchBookmarked();
    else refetchAvoided();
  };

  const handleDelete = (userMovie: UserMovie) => {
    const status = getCurrentStatus();

    removeMovie(
      { movieId: userMovie.movie_id, status },
      {
        onSuccess: () => {
          logger.debug('[Lists] Movie removed successfully');
        },
        onError: (error: unknown) => {
          Alert.alert('Error', 'Failed to remove movie');
          logger.error('[Lists] Remove error:', error);
        },
      }
    );
  };

  const handleMoviePress = (userMovie: UserMovie) => {
    logger.debug('[Lists] Navigate to movie detail:', userMovie.movies?.title);
    navigation.navigate('MovieDetail', { movieId: userMovie.movie_id });
  };

  const toggleViewMode = () => {
    setViewMode(viewMode === 'detailed' ? 'compact' : 'detailed');
  };

  const handleUpdateRating = (userMovie: UserMovie, newRating: number) => {
    logger.debug('[Lists] Updating rating:', userMovie.movies?.title, newRating);

    addMovie(
      {
        movieId: userMovie.movie_id,
        status: 'watched',
        rating: newRating,
        watchedDate: userMovie.watched_date,
        movieDetails: {
          id: userMovie.movies!.id,
          title: userMovie.movies!.title,
          poster_path: userMovie.movies!.poster_path || '',
          backdrop_path: null,
          overview: '',
          release_date: userMovie.movies!.release_date || '',
          runtime: userMovie.movies!.runtime || 0,
          vote_average: 0,
          vote_count: 0,
          genres: userMovie.movies!.genres || [],
          credits: {
            cast: [],
            crew: [],
          },
        },
      },
      {
        onSuccess: () => {
          logger.debug('[Lists] Rating updated successfully');
          Alert.alert('Success', 'Rating updated');
        },
        onError: (error: unknown) => {
          Alert.alert('Error', 'Failed to update rating');
          logger.error('[Lists] Update rating error:', error);
        },
      }
    );
  };

  const handleMoveToList = (
    userMovie: UserMovie,
    targetList: 'watched' | 'bookmarked' | 'avoided'
  ) => {
    const currentStatus = getCurrentStatus();
    const movieTitle = userMovie.movies?.title || 'this movie';

    logger.debug('[Lists] Moving movie:', movieTitle, 'from', currentStatus, 'to', targetList);

    // First remove from current list
    removeMovie(
      { movieId: userMovie.movie_id, status: currentStatus },
      {
        onSuccess: () => {
          // Then add to new list
          addMovie(
            {
              movieId: userMovie.movie_id,
              status: targetList,
              rating: targetList === 'watched' ? userMovie.rating : undefined,
              watchedDate: targetList === 'watched' ? new Date().toISOString() : undefined,
              movieDetails: {
                id: userMovie.movies!.id,
                title: userMovie.movies!.title,
                poster_path: userMovie.movies!.poster_path || '',
                backdrop_path: null,
                overview: '',
                release_date: userMovie.movies!.release_date || '',
                runtime: userMovie.movies!.runtime || 0,
                vote_average: 0,
                vote_count: 0,
                genres: userMovie.movies!.genres || [],
                credits: {
                  cast: [],
                  crew: [],
                },
              },
            },
            {
              onSuccess: () => {
                logger.debug('[Lists] Movie moved successfully');
              },
              onError: (error: unknown) => {
                Alert.alert('Error', `Failed to move to ${targetList}`);
                logger.error('[Lists] Move to list error:', error);
              },
            }
          );
        },
        onError: (error: unknown) => {
          Alert.alert('Error', 'Failed to move movie');
          logger.error('[Lists] Remove from current list error:', error);
        },
      }
    );
  };

  const renderEmpty = () => {
    const status = getCurrentStatus();

    if (status === 'watched') {
      return (
        <EmptyState
          icon="🎬"
          title="No Movies Watched"
          message="Start exploring and mark movies as watched!"
          actionText="Discover Movies"
          onActionPress={() => navigation.navigate('Discover', { screen: 'DiscoverMain' })}
        />
      );
    } else if (status === 'bookmarked') {
      return (
        <EmptyState
          icon="📌"
          title="No Bookmarks Yet"
          message="Save movies to watch later from your recommendations."
          actionText="Get Recommendations"
          onActionPress={() => navigation.navigate('MoodMeter', { screen: 'MoodMeterMain' })}
        />
      );
    } else {
      return (
        <EmptyState
          icon="🚫"
          title="No Avoided Movies"
          message="Movies you dismiss will appear here."
        />
      );
    }
  };

  const currentData = getCurrentData();

  const renderListHeader = () => (
    <>
      {/* Header with View Toggle */}
      <View className="px-4 py-4 flex-row items-center justify-between">
        <Text className="text-text text-3xl font-headingBold">My Lists</Text>

        {/* View Mode Toggle */}
        <TouchableOpacity
          onPress={toggleViewMode}
          className="bg-card rounded-lg px-3 py-2 flex-row items-center"
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Switch to ${viewMode === 'detailed' ? 'compact' : 'detailed'} view`}
        >
          <Ionicons
            name={viewMode === 'detailed' ? 'list' : 'grid'}
            size={18}
            color="#ffffff"
          />
          <Text className="text-text text-sm ml-2 font-bodyMedium">
            {viewMode === 'detailed' ? 'Compact' : 'Detailed'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Segmented Control */}
      <View className="px-4 mb-4">
        <SegmentedControl
          options={['Watched', 'Bookmarked', 'Avoided']}
          selectedIndex={selectedTab}
          onChange={setSelectedTab}
          counts={[
            watchedMovies?.length || 0,
            bookmarkedMovies?.length || 0,
            avoidedMovies?.length || 0,
          ]}
        />
      </View>
    </>
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      {isLoading() && currentData.length === 0 ? (
        <View className="flex-1">
          {renderListHeader()}
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#ffffff" />
            <Text className="text-textSecondary mt-4">Loading movies...</Text>
          </View>
        </View>
      ) : (
        <>
          <FlatList
            data={currentData}
            renderItem={({ item }) => {
              // item is UserMovie with joined movies data
              const movie = item.movies;
              if (!movie) return null;

              if (viewMode === 'compact') {
                return (
                  <MovieListItemCompact
                    movie={movie}
                    userMovie={item}
                    listType={getCurrentStatus()}
                    onPress={() => handleMoviePress(item)}
                    onRemove={() => handleDelete(item)}
                    onUpdateRating={(rating) => handleUpdateRating(item, rating)}
                    onMoveToList={(targetList) => handleMoveToList(item, targetList)}
                  />
                );
              }

              return (
                <MovieListItem
                  movie={movie}
                  userMovie={item}
                  listType={getCurrentStatus()}
                  onPress={() => handleMoviePress(item)}
                  onRemove={() => handleDelete(item)}
                  onUpdateRating={(rating) => handleUpdateRating(item, rating)}
                  onMoveToList={(targetList) => handleMoveToList(item, targetList)}
                />
              );
            }}
            keyExtractor={(item) => `${item.id || item.movie_id}-${item.status}`}
            ListHeaderComponent={renderListHeader}
            contentContainerStyle={{
              paddingBottom: 20,
              flexGrow: 1,
            }}
            ListEmptyComponent={renderEmpty}
            refreshControl={
              <RefreshControl
                refreshing={false}
                onRefresh={handleRefresh}
                tintColor="#ffffff"
              />
            }
            showsVerticalScrollIndicator={false}
            windowSize={10}
            maxToRenderPerBatch={10}
          />
        </>
      )}
    </SafeAreaView>
  );
}
