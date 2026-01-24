import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  GestureResponderEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMovieSearch, useTrendingMovies } from '../hooks/useMovies';
import { TMDBMovie } from '../types/movie';
import MovieCard from '../components/movie/MovieCard';
import {
  useSearchHistory,
  useAddSearchToHistory,
  useRemoveSearchFromHistory,
  useClearSearchHistory,
} from '../hooks/useSearchHistory';
import { MovieFilters } from '../components/movie/FiltersModal';
import { FilterBar, FilterType } from '../components/movie/FilterBar';
import { FilterBottomSheet } from '../components/movie/FilterBottomSheet';
import { useAuth } from '../contexts/AuthContext';
import { useUserSearch, useFollowUser, useUnfollowUser } from '../hooks/useSocial';
import { User } from '../types';
import type { SearchHistoryItem } from '../services/searchHistory';
import type { DiscoverStackParamList } from '../types/navigation';

type SearchTab = 'movies' | 'users';
type DiscoverScreenRouteProp = RouteProp<DiscoverStackParamList, 'DiscoverMain'>;
type DiscoverScreenNavigationProp = NativeStackNavigationProp<DiscoverStackParamList, 'DiscoverMain'>;

export default function DiscoverScreen() {
  const route = useRoute<DiscoverScreenRouteProp>();
  const discoverNavigation = useNavigation<DiscoverScreenNavigationProp>();
  const navigation = useNavigation();
  
  const [searchTab, setSearchTab] = useState<SearchTab>('movies');
  const [searchQuery, setSearchQuery] = useState(''); // What user is typing
  const [submittedQuery, setSubmittedQuery] = useState(''); // What we actually search for
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeFilterType, setActiveFilterType] = useState<FilterType | null>(null);
  const [activeFilters, setActiveFilters] = useState<MovieFilters>({
    genres: [],
    minRating: 0,
    sortBy: 'popularity.desc',
  });

  const { userProfile } = useAuth();
  const searchInputRef = useRef<TextInput>(null);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInteractingWithHistoryRef = useRef(false);

  // Follow/Unfollow mutations
  const followMutation = useFollowUser(userProfile?.id || '');
  const unfollowMutation = useUnfollowUser(userProfile?.id || '');

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
      }
    };
  }, []);

  // Auto-focus search bar when navigating from home
  useFocusEffect(
    useCallback(() => {
      if (route.params?.autoFocus) {
        const timeout = setTimeout(() => {
          setIsSearchFocused(true);
          searchInputRef.current?.focus();
          discoverNavigation.setParams({ autoFocus: undefined });
        }, 100);
        return () => clearTimeout(timeout);
      }
    }, [route.params?.autoFocus, discoverNavigation])
  );

  // Search history hooks
  const { data: searchHistory = [] } = useSearchHistory(searchTab, 10);
  const { mutate: addToHistory } = useAddSearchToHistory();
  const { mutate: removeFromHistory } = useRemoveSearchFromHistory();
  const { mutate: clearHistory } = useClearSearchHistory();

  // Movie search (only when submittedQuery has value)
  const { data, isLoading, error } = useMovieSearch(
    searchTab === 'movies' ? submittedQuery : '',
    activeFilters
  );

  // User search (only when submittedQuery has value)
  const { data: userResults = [], isLoading: usersLoading } = useUserSearch(
    searchTab === 'users' ? submittedQuery : '',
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

  // Called when user presses Enter/Search on keyboard
  const handleSearchSubmit = () => {
    const query = searchQuery.trim();
    if (query.length >= 2) {
      setSubmittedQuery(query);
      addToHistory({ query, searchType: searchTab });
      setIsSearchFocused(false);
      searchInputRef.current?.blur();
    } else if (query.length > 0 && query.length < 2) {
      Alert.alert('Invalid Search', 'Please enter at least 2 characters');
    }
  };

  // Called when user taps a recent search item
  const handleRecentSearchPress = (query: string) => {
    setSearchQuery(query);
    setSubmittedQuery(query);
    setIsSearchFocused(false);
    searchInputRef.current?.blur();
    addToHistory({ query, searchType: searchTab });
  };

  const handleRemoveSearchPressIn = (e: GestureResponderEvent) => {
    e.stopPropagation();
    isInteractingWithHistoryRef.current = true;
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
  };

  const handleRemoveSearch = (e: GestureResponderEvent, searchId: string) => {
    e.stopPropagation();
    removeFromHistory(searchId);
    setIsSearchFocused(true);
    setTimeout(() => {
      isInteractingWithHistoryRef.current = false;
    }, 100);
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
          onPress: () => {
            clearHistory(searchTab);
            setIsSearchFocused(true);
            searchInputRef.current?.focus();
          },
        },
      ]
    );
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSubmittedQuery('');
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
    <MovieCard movie={item} onPress={handleMoviePress} />
  );

  const renderRecentSearchItem = ({ item }: { item: SearchHistoryItem }) => (
    <View className="flex-row items-center px-4 py-3 border-b border-white/5">
      <TouchableOpacity
        onPress={() => handleRecentSearchPress(item.query)}
        className="flex-row items-center flex-1"
        activeOpacity={0.7}
      >
        <Ionicons name="time-outline" size={20} color="#6b7280" />
        <Text className="flex-1 ml-3 text-text text-base">{item.query}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPressIn={(e) => handleRemoveSearchPressIn(e)}
        onPress={(e) => handleRemoveSearch(e, item.id)}
        activeOpacity={0.7}
        className="p-2"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close" size={18} color="#6b7280" />
      </TouchableOpacity>
    </View>
  );

  const handleFollowToggle = (user: User) => {
    if (user.is_following) {
      unfollowMutation.mutate(user.id);
    } else {
      followMutation.mutate(user.id);
    }
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <View className="flex-row items-center px-4 py-3 border-b border-white/5">
      <TouchableOpacity
        onPress={() => handleUserPress(item)}
        className="flex-row items-center flex-1"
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
          {item.bio && (
            <Text className="text-textSecondary text-sm mt-1" numberOfLines={1}>
              {item.bio}
            </Text>
          )}
          {item.followers_count !== undefined && (
            <Text className="text-textSecondary text-xs mt-1">
              {item.followers_count} {item.followers_count === 1 ? 'follower' : 'followers'}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      {/* Follow/Following button */}
      <TouchableOpacity
        onPress={() => handleFollowToggle(item)}
        disabled={followMutation.isPending || unfollowMutation.isPending}
        className={`px-4 py-2 rounded-full ml-2 ${
          item.is_following
            ? 'bg-card border border-primary'
            : 'bg-primary'
        }`}
        activeOpacity={0.7}
      >
        <Text
          className={`font-bodyBold text-sm ${
            item.is_following ? 'text-primary' : 'text-background'
          }`}
        >
          {item.is_following ? 'Following' : 'Follow'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  // Derived states
  const showRecentSearches = isSearchFocused && searchQuery.length === 0 && searchHistory.length > 0;
  const hasSearchResults = submittedQuery.length > 0;
  const filterCount = getActiveFilterCount();

  return (
    <View className="flex-1 bg-background">
      {/* Search Bar */}
      <View className="pt-12 border-b border-white/10">
        <View className="px-4 my-3">
      
          <View className="bg-gray-200 rounded-lg flex-row items-center px-3 py-3">
            <Ionicons name="search-outline" size={20} color="#737373" />

            <TextInput
              ref={searchInputRef}
              className="flex-1 ml-2 text-sm leading-[16px]"
              placeholder={
                searchTab === 'movies'
                  ? 'Search movies, directors, actors'
                  : 'Search users'
              }
              placeholderTextColor="#4B5563"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchSubmit}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={handleClearSearch} activeOpacity={0.7}>
                <Ionicons name="close-circle" size={20} color="#737373" />
              </TouchableOpacity>
            )}
          </View>


        </View>

        {/* Tab Switcher */}
        <View className="px-4 pb-3">
          <View className="bg-card rounded-lg flex-row p-1 border border-white/10">
            <TouchableOpacity
              onPress={() => {
                setSearchTab('movies');
                setSubmittedQuery('');
                setSearchQuery('');
              }}
              className={`flex-1 py-2 rounded ${searchTab === 'movies' ? 'bg-primary' : ''}`}
              activeOpacity={0.7}
            >
              <Text className={`text-center text-sm font-bodyMedium ${searchTab === 'movies' ? 'text-background' : 'text-textSecondary'}`}>
                Movies
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setSearchTab('users');
                setSubmittedQuery('');
                setSearchQuery('');
              }}
              className={`flex-1 py-2 rounded ${searchTab === 'users' ? 'bg-[#e5e7eb]' : ''}`}
              activeOpacity={0.7}
            >
              <Text className={`text-center text-sm font-bodyMedium ${searchTab === 'users' ? 'text-background' : 'text-textSecondary'}`}>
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

      {/* Recent Searches */}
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
            keyboardShouldPersistTaps="always"
          />
        </View>
      )}

      {/* Results */}
      <View className="flex-1">
        {/* USER TAB */}
        {searchTab === 'users' && !hasSearchResults && (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="people-outline" size={64} color="#404040" />
            <Text className="text-text text-lg font-bodyBold mt-4">Find Users</Text>
            <Text className="text-textSecondary text-center mt-2">
              Search for users by username or display name
            </Text>
          </View>
        )}

        {searchTab === 'users' && hasSearchResults && usersLoading && (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#ffffff" />
            <Text className="text-textSecondary mt-4">Searching users...</Text>
          </View>
        )}

        {searchTab === 'users' && hasSearchResults && !usersLoading && userResults.length === 0 && (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="people-outline" size={48} color="#404040" />
            <Text className="text-textSecondary text-center mt-4">
              No users found for "{submittedQuery}"
            </Text>
          </View>
        )}

        {searchTab === 'users' && hasSearchResults && !usersLoading && userResults.length > 0 && (
          <FlatList
            data={userResults}
            renderItem={renderUserItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View className="px-4 pt-4 pb-3 border-b border-white/5">
                <Text className="text-textSecondary text-sm">
                  {userResults.length} {userResults.length === 1 ? 'user' : 'users'} found for "{submittedQuery}"
                </Text>
              </View>
            }
          />
        )}

        {/* MOVIE TAB - Trending (default view) */}
        {searchTab === 'movies' && !hasSearchResults && !showRecentSearches && (
          <>
            {trendingLoading ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" color="#ffffff" />
                <Text className="text-textSecondary mt-4">Loading trending movies...</Text>
              </View>
            ) : trendingMovies.length > 0 ? (
              <FlatList
                data={trendingMovies}
                renderItem={renderMovieItem}
                keyExtractor={(item) => item.id.toString()}
                numColumns={2}
                contentContainerStyle={{ paddingBottom: 20 }}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                  <View className="px-4 pt-4 pb-3">
                    <Text className="text-text text-xl font-bodyBold">Trending This Week</Text>
                    <Text className="text-textSecondary text-sm mt-1">
                      Popular movies everyone's watching
                    </Text>
                  </View>
                }
              />
            ) : (
              <View className="flex-1 items-center justify-center px-6">
                <Ionicons name="film-outline" size={64} color="#404040" />
                <Text className="text-text text-lg font-bodyBold mt-4">Discover Movies</Text>
                <Text className="text-textSecondary text-center mt-2">
                  Search for movies to get started
                </Text>
              </View>
            )}
          </>
        )}

        {/* MOVIE TAB - Search Results */}
        {searchTab === 'movies' && hasSearchResults && (
          <>
            {isLoading ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" color="#ffffff" />
                <Text className="text-textSecondary mt-4">Searching...</Text>
              </View>
            ) : error ? (
              <View className="flex-1 items-center justify-center px-6">
                <Ionicons name="alert-circle" size={48} color="#ef4444" />
                <Text className="text-error text-center mt-4">Failed to search movies</Text>
                <Text className="text-textSecondary text-center mt-2">{error.message}</Text>
              </View>
            ) : data && data.results.length === 0 ? (
              <View className="flex-1 items-center justify-center px-6">
                <Ionicons name="film-outline" size={48} color="#404040" />
                <Text className="text-textSecondary text-center mt-4">
                  No movies found for "{submittedQuery}"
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
            ) : data && data.results.length > 0 ? (
              <FlatList
                data={data.results}
                renderItem={renderMovieItem}
                keyExtractor={(item) => item.id.toString()}
                numColumns={2}
                contentContainerStyle={{ paddingBottom: 20 }}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                  <View className="px-4 pt-4 pb-3">
                    <Text className="text-text text-xl font-bodyBold">
                      Results for "{submittedQuery}"
                    </Text>
                  </View>
                }
              />
            ) : null}
          </>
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
