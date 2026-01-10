import React, { useState, useMemo } from 'react';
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
import { updateReviewByMovieId } from '../services/activityFeed';
import MovieListItem from '../components/movie/MovieListItem';
import MovieListItemCompact from '../components/movie/MovieListItemCompact';
import SegmentedControl from '../components/ui/SegmentedControl';
import EmptyState from '../components/ui/EmptyState';
import SortSelector from '../components/ui/SortSelector';
import RatingModal from '../components/movie/RatingModal';
import { UserMovie } from '../types';
import type { ListsStackParamList, TabNavigatorParamList } from '../types/navigation';
import { logger } from '../utils/logger';
import { SPACING } from '../constants/spacing';
import { getSortOptions, sortMovies } from '../utils/sorting';
import { useSortPreference } from '../hooks/useSortPreference';
import { useAuth } from '../contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';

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
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [movieToRate, setMovieToRate] = useState<UserMovie | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  
  const { userProfile } = useAuth();
  const queryClient = useQueryClient();

  // Helper to convert genres string array to proper format
  const convertGenres = (genres?: string[]): { id: number; name: string }[] => {
    if (!genres || genres.length === 0) return [];
    return genres.map((name, index) => ({
      id: index, // Use index as placeholder ID
      name: name,
    }));
  };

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

  // Get current status for sort preference
  const currentStatus = getCurrentStatus();

  // Sort preference hook for current tab
  const { sortBy, setSortBy, loading: sortLoading } = useSortPreference(currentStatus);

  // Get available sort options for current tab
  const sortOptions = useMemo(() => getSortOptions(currentStatus), [currentStatus]);

  // Sort movies (memoized for performance)
  const sortedMovies = useMemo(() => {
    const currentData = getCurrentData();
    if (!currentData || currentData.length === 0) return [];
    return sortMovies(currentData, sortBy);
  }, [watchedMovies, bookmarkedMovies, avoidedMovies, selectedTab, sortBy]);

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

  const handleEditRating = (userMovie: UserMovie) => {
    logger.debug('[Lists] Opening edit modal for:', userMovie.movies?.title);
    setMovieToRate(userMovie);
    setIsEditMode(true);
    setShowRatingModal(true);
  };

  const handleEditSubmit = async (rating?: number, review?: string) => {
    if (!movieToRate || !userProfile?.id) return;

    setIsUpdating(true);

    try {
      // Update both user_movies and activity_feed via the service
      const result = await updateReviewByMovieId(
        movieToRate.movie_id,
        userProfile.id,
        rating || 0,
        review || ''
      );

      if (!result.success) {
        throw new Error(result.error || 'Failed to update review');
      }

      logger.debug('[Lists] Review updated successfully');
      
      // Invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ['user-movies'] });
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
      queryClient.invalidateQueries({ queryKey: ['followed-users-feed'] });
      
      setShowRatingModal(false);
      setMovieToRate(null);
      setIsEditMode(false);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update review');
      logger.error('[Lists] Update review error:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleMoveToList = (
    userMovie: UserMovie,
    targetList: 'watched' | 'bookmarked' | 'avoided'
  ) => {
    const currentStatus = getCurrentStatus();
    const movieTitle = userMovie.movies?.title || 'this movie';

    logger.debug('[Lists] Moving movie:', movieTitle, 'from', currentStatus, 'to', targetList);

    // If moving to watched from bookmarked or avoided, show rating modal
    if (targetList === 'watched' && (currentStatus === 'bookmarked' || currentStatus === 'avoided')) {
      setMovieToRate(userMovie);
      setShowRatingModal(true);
      return;
    }

    // For other moves, proceed directly (preserve existing rating and review)
    moveMovieToList(userMovie, targetList, userMovie.rating ?? undefined, userMovie.review ?? undefined);
  };

  const moveMovieToList = (
    userMovie: UserMovie,
    targetList: 'watched' | 'bookmarked' | 'avoided',
    rating?: number,
    review?: string
  ) => {
    const currentStatus = getCurrentStatus();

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
              rating: rating,
              review: review,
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
                genres: convertGenres(userMovie.movies!.genres),
                credits: {
                  cast: [],
                  crew: [],
                },
              },
            },
            {
              onSuccess: () => {
                logger.debug('[Lists] Movie moved successfully');
                if (targetList === 'watched' && (rating || review)) {
                  Alert.alert('Success', 'Movie marked as watched!');
                }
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

  const handleRatingSubmit = (rating?: number, review?: string) => {
    if (!movieToRate) return;

    setShowRatingModal(false);

    // Move movie to watched with rating and review
    moveMovieToList(movieToRate, 'watched', rating, review);

    // Reset state
    setMovieToRate(null);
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

  const renderListHeader = () => (
    <>
      {/* ROW 1: Header with Title + View Toggle */}
      <View className="px-4 py-4 flex-row items-center justify-between border-b border-border/10">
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

      {/* ROW 2: Tab Selector (Full Width - No Cramping!) */}
      <View className="px-4 py-3 border-b border-border/10">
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

      {/* ROW 3: Movie Count + Sort Selector */}
      <View className="px-4 py-3 flex-row items-center justify-between">
        {/* Movie Count */}
        <Text className="text-textSecondary text-sm font-bodyMedium">
          {sortedMovies.length} {sortedMovies.length === 1 ? 'movie' : 'movies'}
        </Text>

        <SortSelector
          options={sortOptions}
          currentSort={sortBy}
          onSortChange={setSortBy}
        />
      </View>
    </>
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      {(isLoading() || sortLoading) && sortedMovies.length === 0 ? (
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
            data={sortedMovies}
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
                    onUpdateRating={() => handleEditRating(item)}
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
                  onUpdateRating={() => handleEditRating(item)}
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

      {/* Rating Modal - shown when moving movie to watched list or editing rating */}
      {movieToRate && (
        <RatingModal
          visible={showRatingModal}
          movieTitle={movieToRate.movies?.title || 'Movie'}
          onClose={() => {
            setShowRatingModal(false);
            setMovieToRate(null);
            setIsEditMode(false);
          }}
          onSubmit={isEditMode ? handleEditSubmit : handleRatingSubmit}
          initialRating={isEditMode ? movieToRate.rating || undefined : undefined}
          initialReview={isEditMode ? movieToRate.review || undefined : undefined}
          isEditMode={isEditMode}
          isLoading={isUpdating}
        />
      )}
    </SafeAreaView>
  );
}
