import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import debounce from 'lodash/debounce';
import { useMovieSearch, useTrendingMovies } from '../hooks/useMovies';
import { getPosterUrl } from '../services/tmdb';
import { TMDBMovie } from '../types/movie';
import {
  useSearchHistory,
  useAddSearchToHistory,
  useRemoveSearchFromHistory,
  useClearSearchHistory,
} from '../hooks/useSearchHistory';
import { FiltersModal, MovieFilters } from '../components/movie/FiltersModal';
import { FilterBar, FilterType } from '../components/movie/FilterBar';
import { FilterBottomSheet } from '../components/movie/FilterBottomSheet';
import { useAuth } from '../contexts/AuthContext';
import { useUserSearch } from '../hooks/useSocial';
import { User } from '../types';
import type { SearchHistoryItem } from '../services/searchHistory';
import type { GestureResponderEvent } from 'react-native';

type SearchTab = 'movies' | 'users';

export default function DiscoverScreen() {
  const [searchTab, setSearchTab] = useState<SearchTab>('movies');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeFilterType, setActiveFilterType] = useState<FilterType | null>(null);
  const [activeFilters, setActiveFilters] = useState<MovieFilters>({
    genres: [],
    minRating: 0,
    sortBy: 'popularity.desc',
  });

  const { userProfile } = useAuth();

  const searchInputRef = useRef<TextInput>(null);
  const navigation = useNavigation();

  // Create debounced search function
  const debouncedSearch = useMemo(
    () =>
      debounce((query: string) => {
        setDebouncedQuery(query);
      }, 500), // Wait 500ms after user stops typing
    []
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
    };
  }, [debouncedSearch]);

  // Search history hooks - separate for movies and users
  const { data: searchHistory = [], isLoading: historyLoading } = useSearchHistory(searchTab, 10);
  const { mutate: addToHistory } = useAddSearchToHistory();
  const { mutate: removeFromHistory } = useRemoveSearchFromHistory();
  const { mutate: clearHistory } = useClearSearchHistory();

  // Movie search with filters (using debounced query)
  const { data, isLoading, error } = useMovieSearch(
    searchTab === 'movies' ? debouncedQuery : '',
    activeFilters
  );

  // User search (using debounced query)
  const { data: userResults = [], isLoading: usersLoading } = useUserSearch(
    searchTab === 'users' ? debouncedQuery : '',
    userProfile?.id || ''
  );

  // Trending movies for featured section
  const { data: trendingMovies = [], isLoading: trendingLoading } = useTrendingMovies('week');

  const handleMoviePress = (movie: TMDBMovie) => {
    // @ts-expect-error - React Navigation types
    navigation.navigate('MovieDetail', { movieId: movie.id });
  };

  const handleUserPress = (user: User) => {
    // @ts-expect-error - React Navigation types
    navigation.navigate('UserProfile', { userId: user.id });
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    debouncedSearch(query);

    // Add to history if query is valid (3+ chars)
    if (query.trim().length >= 3) {
      addToHistory({ query: query.trim(), searchType: searchTab });
    }
  };

  const handleRecentSearchPress = (query: string) => {
    setSearchQuery(query);
    setIsSearchFocused(false);
    searchInputRef.current?.blur();

    // Update the timestamp for this search
    addToHistory({ query, searchType: searchTab });
  };

  const handleRemoveSearch = (searchId: string, e: GestureResponderEvent) => {
    e.stopPropagation();
    removeFromHistory(searchId);
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Search History',
      `Are you sure you want to clear all recent ${searchTab} searches?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => clearHistory(searchTab),
        },
      ]
    );
  };

  const handleApplyFilters = (filters: MovieFilters) => {
    setActiveFilters(filters);
  };

  const handleOpenFilter = (type: FilterType) => {
    setActiveFilterType(type);
  };

  const handleCloseFilter = () => {
    setActiveFilterType(null);
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (activeFilters.genres.length > 0) count++;
    if (activeFilters.yearFrom || activeFilters.yearTo) count++;
    if (activeFilters.minRating > 0) count++;
    if (activeFilters.sortBy !== 'popularity.desc') count++;
    return count;
  };

  const renderMovieItem = ({ item }: { item: TMDBMovie }) => (
    <TouchableOpacity
      onPress={() => handleMoviePress(item)}
      className="w-1/2 p-2"
      activeOpacity={0.7}
    >
      <View className="bg-card rounded-lg overflow-hidden border border-white/10">
        <Image
          source={{ uri: getPosterUrl(item.poster_path, 'medium') }}
          className="w-full h-64"
          resizeMode="cover"
        />
        <View className="p-3">
          <Text className="text-text font-bodyBold text-sm" numberOfLines={2}>
            {item.title}
          </Text>
          {item.vote_average > 0 && (
            <View className="flex-row items-center mt-1">
              <Ionicons name="star" size={14} color="#fbbf24" />
              <Text className="text-textSecondary text-xs ml-1">
                {item.vote_average.toFixed(1)}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderRecentSearchItem = ({ item }: { item: SearchHistoryItem }) => (
    <TouchableOpacity
      onPress={() => handleRecentSearchPress(item.query)}
      className="flex-row items-center px-4 py-3 border-b border-white/5"
      activeOpacity={0.7}
    >
      <Ionicons name="time-outline" size={20} color="#6b7280" />
      <Text className="flex-1 ml-3 text-text text-base">{item.query}</Text>
      <TouchableOpacity
        onPress={(e) => handleRemoveSearch(item.id, e)}
        activeOpacity={0.7}
        className="p-1"
      >
        <Ionicons name="close" size={18} color="#6b7280" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderUserItem = ({ item }: { item: User }) => (
    <TouchableOpacity
      onPress={() => handleUserPress(item)}
      className="flex-row items-center px-4 py-3 border-b border-white/5"
      activeOpacity={0.7}
    >
      <View className="w-12 h-12 rounded-full bg-card items-center justify-center border border-border overflow-hidden">
        {item.avatar_url ? (
          <Image
            source={{ uri: item.avatar_url }}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <Text className="text-xl">👤</Text>
        )}
      </View>
      <View className="flex-1 ml-3">
        <Text className="text-text font-bodyBold text-base">
          {item.display_name || item.username}
        </Text>
        <Text className="text-textSecondary text-sm">@{item.username}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#737373" />
    </TouchableOpacity>
  );

  // Show recent searches when focused, query is empty, and history exists
  const showRecentSearches = isSearchFocused && searchQuery.length === 0 && searchHistory.length > 0;
  const filterCount = getActiveFilterCount();

  return (
    <View className="flex-1 bg-background">
      {/* Search Bar */}
      <View className="pt-12 border-b border-white/10">
        <View className="px-4 py-3">
          <View className="bg-card rounded-lg flex-row items-center px-4 py-3 border border-white/10">
            <Ionicons name="search" size={20} color="#737373" />
            <TextInput
              ref={searchInputRef}
              className="flex-1 ml-2 text-text text-base"
              placeholder={searchTab === 'movies' ? 'Search movies, directors, actors' : 'Search users'}
              placeholderTextColor="#737373"
              value={searchQuery}
              onChangeText={handleSearch}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle" size={20} color="#737373" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Tab Switcher */}
        <View className="px-4 pb-3">
          <View className="bg-card rounded-lg flex-row p-1 border border-white/10">
            <TouchableOpacity
              onPress={() => setSearchTab('movies')}
              className={`flex-1 py-2 rounded ${searchTab === 'movies' ? 'bg-tabActive' : ''}`}
              activeOpacity={0.7}
            >
              <Text className={`text-center text-sm font-bodyMedium ${searchTab === 'movies' ? 'text-white' : 'text-textSecondary'}`}>
                Movies
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSearchTab('users')}
              className={`flex-1 py-2 rounded ${searchTab === 'users' ? 'bg-tabActive' : ''}`}
              activeOpacity={0.7}
            >
              <Text className={`text-center text-sm font-bodyMedium ${searchTab === 'users' ? 'text-white' : 'text-textSecondary'}`}>
                Users
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Filter Bar (only for movies) */}
        {searchTab === 'movies' && (
          <FilterBar
            activeFilters={activeFilters}
            onOpenFilter={handleOpenFilter}
          />
        )}
      </View>

      {/* Recent Searches (for both movies and users tabs) */}
      {showRecentSearches && (
        <View className="bg-card border-b border-white/10">
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-white/10">
            <Text className="text-text font-bodyBold text-base">Recent</Text>
            <TouchableOpacity onPress={handleClearHistory} activeOpacity={0.7}>
              <Text className="text-primary text-sm">Clear All</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={searchHistory}
            renderItem={renderRecentSearchItem}
            keyExtractor={(item) => item.id}
            style={{ maxHeight: 300 }}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}

      {/* Results */}
      <View className="flex-1">
        {/* USER SEARCH RESULTS */}
        {searchTab === 'users' && searchQuery.length === 0 && (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="people-outline" size={64} color="#404040" />
            <Text className="text-text text-lg font-bodyBold mt-4">
              Find Users
            </Text>
            <Text className="text-textSecondary text-center mt-2">
              Search for users by username or display name
            </Text>
          </View>
        )}

        {searchTab === 'users' && usersLoading && searchQuery.length > 0 && (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#ffffff" />
            <Text className="text-textSecondary mt-4">Searching users...</Text>
          </View>
        )}

        {searchTab === 'users' && !usersLoading && searchQuery.length > 0 && userResults.length === 0 && (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="people-outline" size={48} color="#404040" />
            <Text className="text-textSecondary text-center mt-4">
              No users found for "{searchQuery}"
            </Text>
          </View>
        )}

        {searchTab === 'users' && !usersLoading && userResults.length > 0 && (
          <FlatList
            data={userResults}
            renderItem={renderUserItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* MOVIE SEARCH RESULTS */}
        {/* Featured Movies - Trending This Week */}
        {searchTab === 'movies' && searchQuery.length === 0 && !showRecentSearches && trendingLoading && (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#ffffff" />
            <Text className="text-textSecondary mt-4">Loading trending movies...</Text>
          </View>
        )}

        {searchTab === 'movies' && searchQuery.length === 0 && !showRecentSearches && !trendingLoading && trendingMovies.length > 0 && (
          <FlatList
            data={trendingMovies}
            renderItem={renderMovieItem}
            keyExtractor={(item) => item.id.toString()}
            numColumns={2}
            contentContainerStyle={{ paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View className="px-4 pt-4 pb-3">
                <Text className="text-text text-xl font-bodyBold">
                  Trending This Week
                </Text>
                <Text className="text-textSecondary text-sm mt-1">
                  Popular movies everyone's watching
                </Text>
              </View>
            }
          />
        )}

        {searchTab === 'movies' && searchQuery.length === 0 && !showRecentSearches && !trendingLoading && trendingMovies.length === 0 && (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="film-outline" size={64} color="#404040" />
            <Text className="text-text text-lg font-bodyBold mt-4">
              Discover Movies
            </Text>
            <Text className="text-textSecondary text-center mt-2">
              Use the filters above or search for movies
            </Text>
          </View>
        )}

        {/* Minimum Characters Warning */}
        {searchTab === 'movies' && searchQuery.length > 0 && searchQuery.length <= 2 && (
          <View className="flex-1 items-center justify-center px-6">
            <Text className="text-textSecondary text-center">
              Type at least 3 characters to search
            </Text>
          </View>
        )}

        {/* Loading */}
        {searchTab === 'movies' && isLoading && searchQuery.length > 2 && (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#ffffff" />
            <Text className="text-textSecondary mt-4">Searching...</Text>
          </View>
        )}

        {/* Error */}
        {searchTab === 'movies' && error && (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="alert-circle" size={48} color="#ef4444" />
            <Text className="text-error text-center mt-4">
              Failed to search movies
            </Text>
            <Text className="text-textSecondary text-center mt-2">
              {error.message}
            </Text>
          </View>
        )}

        {/* No Results */}
        {searchTab === 'movies' && !isLoading && !error && data && data.results.length === 0 && searchQuery.length > 2 && (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="film-outline" size={48} color="#404040" />
            <Text className="text-textSecondary text-center mt-4">
              No movies found for "{searchQuery}"
            </Text>
            {filterCount > 0 && (
              <TouchableOpacity
                onPress={() => setActiveFilters({ genres: [], minRating: 0, sortBy: 'popularity.desc' })}
                activeOpacity={0.7}
                className="mt-3"
              >
                <Text className="text-primary text-sm">Clear Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Results Grid */}
        {searchTab === 'movies' && !isLoading && !error && data && data.results.length > 0 && (
          <FlatList
            data={data.results}
            renderItem={renderMovieItem}
            keyExtractor={(item) => item.id.toString()}
            numColumns={2}
            contentContainerStyle={{ paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Filter Bottom Sheet (only for movies) */}
      {searchTab === 'movies' && (
        <FilterBottomSheet
          isVisible={activeFilterType !== null}
          type={activeFilterType}
          currentFilters={activeFilters}
          onApply={handleApplyFilters}
          onClose={handleCloseFilter}
        />
      )}
    </View>
  );
}
