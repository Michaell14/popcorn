import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTrendingMovies } from '../../hooks/useMovies';
import { getPosterUrl } from '../../services/tmdb';
import { TMDBMovie } from '../../types/movie';

type NavigationProp = NativeStackNavigationProp<any>;

/**
 * Placeholder shown when poster is missing or fails to load
 */
function PosterPlaceholder() {
  return (
    <View className="w-full h-full items-center justify-center bg-gray-800">
      <Ionicons name="film-outline" size={32} color="#6b7280" />
    </View>
  );
}

/**
 * Individual featured movie card with poster error handling
 */
function FeaturedMovieCard({ movie, onPress }: { movie: TMDBMovie; onPress: (id: number) => void }) {
  const [imageError, setImageError] = useState(false);
  const hasPoster = movie.poster_path && !imageError;

  return (
    <TouchableOpacity
      onPress={() => onPress(movie.id)}
      activeOpacity={0.8}
      className="mr-3"
      style={{ width: 140 }}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`Featured movie: ${movie.title}`}
      accessibilityHint="View movie details"
    >
      <View className="w-full h-52 rounded-xl overflow-hidden bg-card relative">
        {hasPoster ? (
          <Image
            source={{ uri: getPosterUrl(movie.poster_path, 'medium') }}
            className="w-full h-full"
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <PosterPlaceholder />
        )}

        {/* Gradient overlay at bottom */}
        <LinearGradient
          colors={['transparent', 'transparent', 'rgba(0, 0, 0, 0.9)']}
          locations={[0, 0.5, 1]}
          className="absolute bottom-0 left-0 right-0"
          style={{ height: '60%', justifyContent: 'flex-end', padding: 8 }}
        >
          <Text className="text-white text-sm font-bodyBold" numberOfLines={2}>
            {movie.title}
          </Text>
        </LinearGradient>
      </View>
    </TouchableOpacity>
  );
}

export function FeaturedMovies() {
  const navigation = useNavigation<NavigationProp>();
  const { data: trendingMovies = [], isLoading } = useTrendingMovies('week');

  const handleMoviePress = (movieId: number) => {
    navigation.navigate('MovieDetail', { movieId });
  };

  if (isLoading) {
    return (
      <View className="py-4">
        {/* Title inherits parent padding, no extra px needed */}
        <Text className="text-text text-lg font-bodyBold mb-3">
          Featured Movies
        </Text>
        <View className="h-60 items-center justify-center">
          <ActivityIndicator size="large" color="#ffffff" />
        </View>
      </View>
    );
  }

  if (!trendingMovies || trendingMovies.length === 0) {
    return null;
  }

  return (
    <View className="py-4">
      {/* Title inherits parent padding, no extra px needed */}
      <Text className="text-text text-lg font-bodyBold mb-3">
        Featured Movies
      </Text>
      {/* ScrollView uses negative margin to escape parent padding, then adds its own */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -16 }}
        contentContainerStyle={{ paddingHorizontal: 16 }}
      >
        {trendingMovies.slice(0, 8).map((movie) => (
          <FeaturedMovieCard
            key={movie.id}
            movie={movie}
            onPress={handleMoviePress}
          />
        ))}
      </ScrollView>
    </View>
  );
}
