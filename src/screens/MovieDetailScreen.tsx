import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { useMovieDetails } from '../hooks/useMovies';
import { useUserMoviesList, useAddToUserMovies, useRemoveFromUserMovies, useToggleWatched } from '../hooks/useUserMovies';
import { getPosterUrl, getBackdropUrl, formatRuntime, formatReleaseDate } from '../services/tmdb';
import { formatCurrency, formatDate } from '../utils/formatting';
import RatingModal from '../components/movie/RatingModal';
import EditReviewModal from '../components/movie/EditReviewModal';
import { useMovieReviews } from '../hooks/useActivityFeed';
import { useAuth } from '../contexts/AuthContext';
import { ActivityFeedItem } from '../components/social/ActivityFeedItem';
import type { ActivityFeedItem as ActivityType } from '../types';
import { logger } from '../utils/logger';

const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

type MovieDetailStackParamList = {
  MovieDetail: { movieId: number };
};

interface MovieDetailScreenProps {
  route: RouteProp<MovieDetailStackParamList, 'MovieDetail'>;
  navigation: NativeStackNavigationProp<any>;
}

export default function MovieDetailScreen({ route, navigation }: MovieDetailScreenProps) {
  const { movieId } = route.params;
  const [showFullOverview, setShowFullOverview] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showExtendedDetails, setShowExtendedDetails] = useState(false);
  const [showEditReviewModal, setShowEditReviewModal] = useState(false);
  const [selectedReview, setSelectedReview] = useState<ActivityType | null>(null);

  // Auth context
  const { userProfile } = useAuth();
  const currentUserId = userProfile?.id;

  // Fetch movie details
  const { data: movie, isLoading, error, refetch } = useMovieDetails(movieId);

  // Fetch user's movie lists
  const { data: watchedMovies } = useUserMoviesList('watched');
  const { data: bookmarkedMovies } = useUserMoviesList('bookmarked');

  // Fetch movie reviews
  const { data: reviews = [], isLoading: reviewsLoading } = useMovieReviews(movieId, 10);

  // Mutations
  const { mutate: addToUserMovies, isPending: isSaving } = useAddToUserMovies();
  const { mutate: removeMovie } = useRemoveFromUserMovies();
  const { mutate: toggleWatched, isPending: isTogglingWatched } = useToggleWatched();

  // Check if movie is in user's lists
  const isWatched = watchedMovies?.some((um) => um.movie_id === movieId);
  const isBookmarked = bookmarkedMovies?.some((um) => um.movie_id === movieId);

  const handleBookmark = () => {
    if (!movie) return;

    if (isBookmarked) {
      Alert.alert('Remove Bookmark', `Remove "${movie.title}" from bookmarks?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            removeMovie({ movieId, status: 'bookmarked' });
          },
        },
      ]);
    } else {
      addToUserMovies(
        {
          movieId: movie.id,
          status: 'bookmarked',
          movieDetails: movie,
        },
        {
          onSuccess: () => {
            logger.debug('[MovieDetail] Movie bookmarked successfully');
          },
          onError: (error: any) => {
            Alert.alert('Error', 'Failed to bookmark movie');
            logger.error('[MovieDetail] Bookmark error:', error);
          },
        }
      );
    }
  };

  const handleWatched = () => {
    if (!movie) return;

    if (isWatched) {
      // Toggle off - remove from watched
      Alert.alert(
        'Remove from Watched',
        `Remove "${movie.title}" from your watched list?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => {
              toggleWatched(
                {
                  movieId,
                  isCurrentlyWatched: true,
                  movieDetails: movie,
                },
                {
                  onSuccess: () => {
                    logger.debug('[MovieDetail] Movie removed from watched');
                  },
                  onError: (error: any) => {
                    Alert.alert('Error', 'Failed to remove from watched');
                    logger.error('[MovieDetail] Toggle watched error:', error);
                  },
                }
              );
            },
          },
        ]
      );
    } else {
      // Toggle on - show rating modal
      setShowRatingModal(true);
    }
  };

  const handleRatingSubmit = (rating?: number, review?: string) => {
    if (!movie) return;

    setShowRatingModal(false);

    toggleWatched(
      {
        movieId: movie.id,
        isCurrentlyWatched: false,
        rating,
        review,
        movieDetails: movie,
      },
      {
        onSuccess: () => {
          logger.debug('[MovieDetail] Movie marked as watched');
          Alert.alert('Success', 'Movie marked as watched!');
        },
        onError: (error: any) => {
          Alert.alert('Error', 'Failed to mark movie as watched');
          logger.error('[MovieDetail] Watched error:', error);
        },
      }
    );
  };

  const handleEditReview = (activity: ActivityType) => {
    setSelectedReview(activity);
    setShowEditReviewModal(true);
  };

  const handleCloseEditReview = () => {
    setShowEditReviewModal(false);
    setTimeout(() => {
      setSelectedReview(null);
    }, 300);
  };

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#ffffff" />
          <Text className="text-textSecondary mt-4">Loading movie...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (error || !movie) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          <Text className="text-text text-lg font-bodyBold mt-4">
            Failed to load movie
          </Text>
          <Text className="text-textSecondary text-center mt-2">
            {error?.message || 'An error occurred'}
          </Text>
          <TouchableOpacity
            className="bg-primary px-6 py-3 rounded-lg mt-6"
            onPress={() => refetch()}
          >
            <Text className="text-background font-bodyBold">Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }


  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Backdrop with Header */}
        <View className="relative h-64">
          {movie.backdrop_path ? (
            <Image
              source={{ uri: getBackdropUrl(movie.backdrop_path, 'large') }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : movie.poster_path ? (
            <Image
              source={{ uri: getPosterUrl(movie.poster_path, 'large') }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <View className="w-full h-full bg-card" />
          )}

          {/* Gradient Overlay - transparent to black at bottom only */}
          <LinearGradient
            colors={['transparent', 'rgba(26, 26, 26, 0.4)', 'rgba(26, 26, 26, 0.9)']}
            className="absolute bottom-0 w-full h-32"
          />

          {/* Header with Back Button */}
          <View className="absolute top-0 w-full flex-row items-center justify-between px-4 pt-2">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="w-10 h-10 rounded-full bg-black/50 items-center justify-center"
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              accessibilityHint="Return to previous screen"
            >
              <Ionicons name="arrow-back" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Movie Info Section */}
        <View className="px-4 -mt-10">
          <View className="flex-row">
            {/* Poster */}
            <View className="w-24 h-36 rounded-lg overflow-hidden bg-card mr-4 shadow-lg">
              {movie.poster_path ? (
                <Image
                  source={{ uri: getPosterUrl(movie.poster_path, 'medium') }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="w-full h-full items-center justify-center">
                  <Ionicons name="film-outline" size={32} color="#737373" />
                </View>
              )}
            </View>

            {/* Quick Info */}
            <View className="flex-1">
              {/* Title */}
              <Text className="text-text text-xl font-headingBold" numberOfLines={3}>
                {movie.title}
              </Text>

              {/* Year | Runtime | Rating */}
              <Text className="text-textSecondary text-xs mt-2">
                {formatReleaseDate(movie.release_date)}
                {movie.runtime > 0 && ` • ${formatRuntime(movie.runtime)}`}
              </Text>

              {/* Genres */}
              {movie.genres && movie.genres.length > 0 && (
                <View className="flex-row flex-wrap mt-2">
                  {movie.genres.slice(0, 3).map((genre, index) => (
                    <View
                      key={index}
                      className="bg-card rounded-full px-2 py-1 mr-1 mb-1"
                    >
                      <Text className="text-textSecondary text-xs">
                        {genre.name}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* TMDB Rating */}
              {movie.vote_average > 0 && (
                <View className="mt-2 flex-row items-center">
                  <Ionicons name="star" size={16} color="#fbbf24" />
                  <Text className="text-yellow text-base font-bodyBold ml-1">
                    {movie.vote_average.toFixed(1)}/10
                  </Text>
                  <Text className="text-textTertiary text-xs ml-2">
                    ({movie.vote_count.toLocaleString()} votes)
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Hard Spacer - forces gap between movie info and buttons */}
        <View className="h-5" />

        {/* Action Buttons */}
        <View className="px-4 flex-row gap-3">
          {/* Bookmark Button */}
          <TouchableOpacity
            onPress={handleBookmark}
            disabled={isSaving}
            className={`flex-1 py-3 rounded-xl flex-row items-center justify-center ${
              isBookmarked
                ? 'bg-bookmarked'
                : 'bg-card border border-border'
            }`}
            style={{ opacity: isSaving ? 0.5 : 1 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={isBookmarked ? "Remove bookmark" : "Bookmark movie"}
            accessibilityHint={isBookmarked ? "Remove from your bookmarked list" : "Add to your bookmarked list"}
            accessibilityState={{ disabled: isSaving }}
          >
            {isSaving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Ionicons
                  name="bookmark-outline"
                  size={20}
                  color={isBookmarked ? '#1a1a1a' : '#ffffff'}
                />
                <Text
                  className={`ml-2 font-bodyBold ${
                    isBookmarked ? 'text-background' : 'text-text'
                  }`}
                >
                  {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Watched Button */}
          <TouchableOpacity
            onPress={handleWatched}
            disabled={isSaving || isTogglingWatched}
            className={`flex-1 py-3 rounded-xl flex-row items-center justify-center ${
              isWatched
                ? 'bg-watched'
                : 'bg-card border border-border'
            }`}
            style={{ opacity: isSaving || isTogglingWatched ? 0.5 : 1 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={isWatched ? "Remove from watched" : "Mark as watched"}
            accessibilityHint={isWatched ? "Remove from your watched list" : "Add to your watched list and optionally rate"}
            accessibilityState={{ disabled: isSaving || isTogglingWatched }}
          >
            {isSaving || isTogglingWatched ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Ionicons
                  name={isWatched ? 'checkmark-circle' : 'eye-outline'}
                  size={20}
                  color={isWatched ? '#ffffff' : '#ffffff'}
                />
                <Text
                  className={`ml-2 font-bodyBold ${
                    isWatched ? 'text-background' : 'text-text'
                  }`}
                >
                  {isWatched ? 'Watched' : 'Mark as Watched'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Plot Section */}
        {movie.overview && (
          <View className="px-4 mt-8">
            <Text className="text-textSecondary text-sm mb-2 font-bodyMedium">
              Plot
            </Text>
            <Text
              className="text-text text-sm leading-6"
              numberOfLines={showFullOverview ? undefined : 3}
            >
              {movie.overview}
            </Text>
            <TouchableOpacity
              onPress={() => setShowFullOverview(!showFullOverview)}
              className="mt-2"
            >
              <Text className="text-primary text-sm font-bodyBold">
                {showFullOverview ? 'show less' : 'more'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Cast & Crew Section */}
        {movie.credits && movie.credits.cast && movie.credits.cast.length > 0 && (
          <View className="mt-6">
            <Text className="text-textSecondary text-base font-bodyBold px-4 mb-3">
              Cast & Crew
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16 }}
            >
              {movie.credits.cast.slice(0, 15).map((castMember) => (
                <View key={castMember.id} className="items-center mr-4 w-20">
                  {/* Profile Image */}
                  <View className="w-20 h-20 rounded-full overflow-hidden bg-card border-2 border-card">
                    {castMember.profile_path ? (
                      <Image
                        source={{
                          uri: `${TMDB_IMAGE_BASE_URL}/w185${castMember.profile_path}`,
                        }}
                        className="w-full h-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="w-full h-full items-center justify-center bg-background">
                        <Text className="text-primary text-lg font-bodyBold">
                          {castMember.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()
                            .slice(0, 2)}
                        </Text>
                      </View>
                    )}
                  </View>
                  {/* Name */}
                  <Text
                    className="text-text text-xs text-center mt-2"
                    numberOfLines={2}
                  >
                    {castMember.name}
                  </Text>
                  {/* Character */}
                  {castMember.character && (
                    <Text
                      className="text-textSecondary text-xs text-center"
                      numberOfLines={1}
                    >
                      {castMember.character}
                    </Text>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Details Section */}
        <View className="px-4 mt-8 mb-8">
          <Text className="text-textSecondary text-base font-bodyBold mb-3">
            Details
          </Text>

          {/* Runtime */}
          {movie.runtime > 0 && (
            <View className="flex-row mb-3">
              <Text className="text-textSecondary text-sm w-28">Runtime</Text>
              <Text className="text-text text-sm flex-1">
                {formatRuntime(movie.runtime)}
              </Text>
            </View>
          )}

          {/* Genres */}
          {movie.genres && movie.genres.length > 0 && (
            <View className="flex-row mb-3">
              <Text className="text-textSecondary text-sm w-28">Genres</Text>
              <Text className="text-text text-sm flex-1">
                {movie.genres.map((g) => g.name).join(', ')}
              </Text>
            </View>
          )}

          {/* Release Date */}
          {movie.release_date && (
            <View className="flex-row mb-3">
              <Text className="text-textSecondary text-sm w-28">
                Release Date
              </Text>
              <Text className="text-text text-sm flex-1">
                {formatDate(movie.release_date)}
              </Text>
            </View>
          )}

          {/* Extended Details (hidden by default) */}
          {showExtendedDetails && (
            <>
              {/* Language */}
              {movie.original_language && (
                <View className="flex-row mb-3">
                  <Text className="text-textSecondary text-sm w-28">Language</Text>
                  <Text className="text-text text-sm flex-1">
                    {movie.original_language.toUpperCase()}
                  </Text>
                </View>
              )}

              {/* Status */}
              {movie.status && (
                <View className="flex-row mb-3">
                  <Text className="text-textSecondary text-sm w-28">Status</Text>
                  <Text className="text-text text-sm flex-1">{movie.status}</Text>
                </View>
              )}

              {/* Budget */}
              {movie.budget && movie.budget > 0 && (
                <View className="flex-row mb-3">
                  <Text className="text-textSecondary text-sm w-28">Budget</Text>
                  <Text className="text-text text-sm flex-1">
                    {formatCurrency(movie.budget)}
                  </Text>
                </View>
              )}

              {/* Revenue */}
              {movie.revenue && movie.revenue > 0 && (
                <View className="flex-row mb-3">
                  <Text className="text-textSecondary text-sm w-28">Revenue</Text>
                  <Text className="text-text text-sm flex-1">
                    {formatCurrency(movie.revenue)}
                  </Text>
                </View>
              )}
            </>
          )}

          {/* Toggle Extended Details Button */}
          <TouchableOpacity
            onPress={() => setShowExtendedDetails(!showExtendedDetails)}
            className="mt-2"
          >
            <Text className="text-textTertiary text-sm">
              {showExtendedDetails ? 'Hide full details' : 'Show full details'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Community Reviews Section */}
        <View className="px-4 mt-8 mb-8">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-textSecondary text-base font-bodyBold">
              Community Reviews
            </Text>
            {reviews && reviews.length > 0 && (
              <Text className="text-textTertiary text-sm">
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
              </Text>
            )}
          </View>

          {reviewsLoading ? (
            <View className="bg-card rounded-lg p-6 items-center border border-white/10">
              <ActivityIndicator size="small" color="#ffffff" />
              <Text className="text-textSecondary text-sm mt-2">
                Loading reviews...
              </Text>
            </View>
          ) : reviews.length > 0 ? (
            <View>
              {reviews.map((review, index) => {
                const isCurrentUser = review.user_id === currentUserId;

                return (
                  <View key={review.id} className={index > 0 ? 'mt-6' : ''}>
                    {/* Show "You" label for current user's review */}
                    {isCurrentUser && (
                      <View className="mb-2 flex-row items-center">
                        <Text className="text-primary text-sm font-bodyBold">
                          Your Review
                        </Text>
                      </View>
                    )}
                    <ActivityFeedItem activity={review} onEditReview={handleEditReview} />
                  </View>
                );
              })}
            </View>
          ) : (
            <View className="bg-card rounded-lg p-6 items-center border border-white/10">
              <Ionicons name="chatbubbles-outline" size={48} color="#404040" />
              <Text className="text-textSecondary text-center mt-3">
                No reviews from your network
              </Text>
              <Text className="text-textTertiary text-center text-sm mt-1 px-4">
                Follow other users to see their reviews, or be the first to review this movie!
              </Text>

              {/* Review Button */}
              <TouchableOpacity
                onPress={handleWatched}
                className="mt-4 px-6 py-2 rounded-full bg-primary/20 border border-primary"
              >
                <Text className="text-primary text-sm font-bodyBold">
                  Write a Review
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Rating Modal */}
      <RatingModal
        visible={showRatingModal}
        movieTitle={movie.title}
        onClose={() => setShowRatingModal(false)}
        onSubmit={handleRatingSubmit}
      />

      {/* Edit Review Modal */}
      {selectedReview && currentUserId && (
        <EditReviewModal
          visible={showEditReviewModal}
          activityId={selectedReview.id}
          userId={currentUserId}
          movieTitle={selectedReview.movies?.title || 'Movie'}
          initialRating={selectedReview.rating || 0}
          initialReview={selectedReview.review || ''}
          onClose={handleCloseEditReview}
        />
      )}
    </SafeAreaView>
  );
}
