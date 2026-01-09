import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MovieRecommendation } from '../types/recommendation';
import { MoodStackParamList } from '../types/navigation';
import MoviePoster from '../components/movie/MoviePoster';
import RatingBadge from '../components/movie/RatingBadge';
import CastMember from '../components/movie/CastMember';
import EmptyState from '../components/ui/EmptyState';
import { formatRuntime, formatReleaseDate } from '../services/tmdb';
import { useAddToUserMovies } from '../hooks/useUserMovies';
import { logger } from '../utils/logger';

interface SuggestionsScreenProps {
  route: RouteProp<MoodStackParamList, 'Suggestions'>;
  navigation: NativeStackNavigationProp<MoodStackParamList, 'Suggestions'>;
}

export default function SuggestionsScreen({ route, navigation }: SuggestionsScreenProps) {
  const { recommendations } = route.params;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());
  const [bookmarked, setBookmarked] = useState<Set<number>>(new Set());
  const [showFullOverview, setShowFullOverview] = useState(false);

  const { mutate: addToUserMovies, isPending: isSaving } = useAddToUserMovies();

  // Handle empty recommendations
  if (!recommendations || recommendations.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="px-4 py-4 flex-row items-center">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4"
          >
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text className="text-primary text-xl font-headingBold">
            No Recommendations
          </Text>
        </View>
        <EmptyState
          icon="🎭"
          title="No Movies Found"
          message="We couldn't find any movies matching your mood. Try adjusting your preferences!"
          actionText="Try Again"
          onActionPress={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  const currentRecommendation = recommendations[currentIndex];
  const isLastMovie = currentIndex >= recommendations.length;

  const dismissMovie = () => {
    if (isSaving) return;

    logger.debug('[Suggestions] Dismissing movie:', currentRecommendation.movie.title);

    addToUserMovies(
      {
        movieId: currentRecommendation.movie.id,
        status: 'avoided',
        movieDetails: currentRecommendation.movie,
      },
      {
        onSuccess: () => {
          setDismissed(new Set(dismissed).add(currentIndex));
          nextMovie();
        },
        onError: (error: unknown) => {
          Alert.alert('Error', 'Failed to dismiss movie. Please try again.');
          logger.error('[Suggestions] Dismiss error:', error);
        },
      }
    );
  };

  const bookmarkMovie = () => {
    if (isSaving) return;

    logger.debug('[Suggestions] Bookmarking movie:', currentRecommendation.movie.title);

    addToUserMovies(
      {
        movieId: currentRecommendation.movie.id,
        status: 'bookmarked',
        movieDetails: currentRecommendation.movie,
      },
      {
        onSuccess: () => {
          Alert.alert(
            'Bookmarked!',
            `${currentRecommendation.movie.title} saved to your bookmarks`
          );
          setBookmarked(new Set(bookmarked).add(currentIndex));
          nextMovie();
        },
        onError: (error: unknown) => {
          Alert.alert('Error', 'Failed to bookmark movie. Please try again.');
          logger.error('[Suggestions] Bookmark error:', error);
        },
      }
    );
  };

  const nextMovie = () => {
    setShowFullOverview(false);
    if (currentIndex + 1 >= recommendations.length) {
      setCurrentIndex(recommendations.length); // Trigger completion screen
    } else {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleGoToLists = () => {
    navigation.navigate('Lists' as never);
  };

  // Completion Screen
  if (isLastMovie) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-6xl mb-6">🎉</Text>
          <Text className="text-text text-2xl font-headingBold text-center mb-2">
            All Set!
          </Text>
          <Text className="text-textSecondary text-center mb-8">
            You've reviewed all {recommendations.length} recommendations
          </Text>

          {/* Stats */}
          <View className="w-full bg-card rounded-xl p-6 mb-6">
            <View className="flex-row justify-around">
              <View className="items-center">
                <Text className="text-primary text-3xl font-headingBold">
                  {bookmarked.size}
                </Text>
                <Text className="text-textSecondary text-sm mt-1">Bookmarked</Text>
              </View>
              <View className="items-center">
                <Text className="text-error text-3xl font-headingBold">
                  {dismissed.size}
                </Text>
                <Text className="text-textSecondary text-sm mt-1">Dismissed</Text>
              </View>
            </View>
          </View>

          {/* Actions */}
          <TouchableOpacity
            className="bg-primary w-full py-4 rounded-xl mb-3"
            onPress={handleGoToLists}
          >
            <Text className="text-background text-center font-bodyBold text-lg">
              View My Lists
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="bg-card border border-border w-full py-4 rounded-xl"
            onPress={() => navigation.goBack()}
          >
            <Text className="text-text text-center font-bodyBold text-lg">
              Back to Mood Meter
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const movie = currentRecommendation.movie;
  const truncatedOverview = movie.overview.length > 200 && !showFullOverview
    ? movie.overview.substring(0, 200) + '...'
    : movie.overview;

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header with Back Button */}
      <View className="px-4 py-4 flex-row items-center">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="mr-4"
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-primary text-xl font-headingBold">
            Curated for You!
          </Text>
          <Text className="text-textSecondary text-sm mt-0.5">
            Suggestion: {currentIndex + 1}/{recommendations.length}
          </Text>
        </View>
      </View>

      {/* Movie Card */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
      >
        {/* Poster with Ratings Overlay */}
        <TouchableOpacity
          className="relative"
          onPress={() => {
            navigation.navigate('MovieDetail', { movieId: movie.id });
          }}
          activeOpacity={0.9}
        >
          <View className="rounded-t-2xl overflow-hidden">
            <MoviePoster
              posterPath={movie.poster_path}
              size="large"
              title={movie.title}
            />
          </View>

          {/* Ratings Overlay */}
          <View className="absolute bottom-4 left-4 flex-row gap-2">
            {movie.vote_average > 0 && (
              <RatingBadge rating={movie.vote_average} type="tmdb" />
            )}
            <RatingBadge rating={currentRecommendation.match_score} type="match" />
          </View>
        </TouchableOpacity>

        {/* AI Reasoning Card */}
        <View className="bg-card mx-4 mt-4 p-4 rounded-xl flex-row">
          <Text className="text-2xl mr-3">✨</Text>
          <Text className="flex-1 text-textSecondary text-sm leading-5">
            {currentRecommendation.reasoning}
          </Text>
        </View>

        {/* Details Section */}
        <View className="px-4 mt-6">
          {/* Title */}
          <Text className="text-text text-2xl font-headingBold mb-2">
            {movie.title}
          </Text>

          {/* Year | Runtime | Genres */}
          <View className="flex-row items-center mb-3">
            <Text className="text-textSecondary text-sm">
              {formatReleaseDate(movie.release_date)}
            </Text>
            {movie.runtime > 0 && (
              <>
                <Text className="text-textSecondary text-sm mx-2">|</Text>
                <Text className="text-textSecondary text-sm">
                  {formatRuntime(movie.runtime)}
                </Text>
              </>
            )}
            {movie.genres && movie.genres.length > 0 && (
              <>
                <Text className="text-textSecondary text-sm mx-2">|</Text>
                <Text className="text-textSecondary text-sm">
                  {movie.genres.slice(0, 2).map(g => g.name).join(', ')}
                </Text>
              </>
            )}
          </View>

          {/* Plot Summary */}
          <View className="mb-6">
            <Text className="text-textSecondary text-sm mb-2 font-bodyMedium">
              Plot
            </Text>
            <Text className="text-text text-sm leading-6">
              {truncatedOverview}
            </Text>
            {movie.overview.length > 200 && (
              <TouchableOpacity
                onPress={() => setShowFullOverview(!showFullOverview)}
                className="mt-2"
              >
                <Text className="text-primary text-sm font-bodyBold">
                  {showFullOverview ? 'show less' : 'show more'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Cast & Crew */}
          {movie.credits && movie.credits.cast && movie.credits.cast.length > 0 && (
            <View className="mb-6">
              <Text className="text-textSecondary text-sm mb-3 font-bodyMedium">
                Cast & Crew
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12 }}
              >
                {movie.credits.cast.slice(0, 10).map((castMember) => (
                  <CastMember
                    key={castMember.id}
                    name={castMember.name}
                    character={castMember.character}
                    profilePath={castMember.profile_path}
                  />
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Bottom padding for action buttons */}
        <View className="h-24" />
      </ScrollView>

      {/* Action Buttons - Fixed at bottom */}
      <View className="bg-background px-4 py-4 border-t border-border">
        <View className="flex-row justify-around items-center">
          {/* Dismiss Button */}
          <TouchableOpacity
            onPress={dismissMovie}
            disabled={isSaving}
            className="w-14 h-14 rounded-full bg-error items-center justify-center"
            style={{ opacity: isSaving ? 0.5 : 1 }}
          >
            {isSaving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Ionicons name="close" size={28} color="#ffffff" />
            )}
          </TouchableOpacity>

          {/* Next Button */}
          <TouchableOpacity
            onPress={nextMovie}
            disabled={isSaving}
            className="w-14 h-14 rounded-full bg-card border-2 border-border items-center justify-center"
            style={{ opacity: isSaving ? 0.5 : 1 }}
          >
            <Ionicons name="arrow-forward" size={28} color="#ffffff" />
          </TouchableOpacity>

          {/* Bookmark Button */}
          <TouchableOpacity
            onPress={bookmarkMovie}
            disabled={isSaving}
            className="w-14 h-14 rounded-full bg-primary items-center justify-center"
            style={{ opacity: isSaving ? 0.5 : 1 }}
          >
            {isSaving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Ionicons name="bookmark" size={24} color="#1a1a1a" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
