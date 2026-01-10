import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPosterUrl } from '../../services/tmdb';
import { TMDBMovie } from '../../types/movie';

interface MovieCardProps {
  movie: TMDBMovie;
  onPress: (movie: TMDBMovie) => void;
}

/**
 * Placeholder shown when poster is missing or fails to load
 */
function PosterPlaceholder() {
  return (
    <View className="w-full h-64 bg-gray-800 items-center justify-center">
      <Ionicons name="film-outline" size={40} color="#6b7280" />
      <Text className="text-gray-500 text-xs mt-2">No Poster</Text>
    </View>
  );
}

/**
 * MovieCard component with built-in poster fallback handling
 */
export default function MovieCard({ movie, onPress }: MovieCardProps) {
  const [imageError, setImageError] = useState(false);
  const hasPoster = movie.poster_path && !imageError;

  return (
    <TouchableOpacity
      onPress={() => onPress(movie)}
      className="w-1/2 p-2"
      activeOpacity={0.7}
    >
      <View className="bg-card rounded-lg overflow-hidden border border-white/10">
        {hasPoster ? (
          <Image
            source={{ uri: getPosterUrl(movie.poster_path, 'medium') }}
            className="w-full h-64"
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <PosterPlaceholder />
        )}
        <View className="p-3">
          <Text className="text-text font-bodyBold text-sm" numberOfLines={2}>
            {movie.title}
          </Text>
          {movie.vote_average > 0 && (
            <View className="flex-row items-center mt-1">
              <Ionicons name="star" size={14} color="#fbbf24" />
              <Text className="text-textSecondary text-xs ml-1">
                {movie.vote_average.toFixed(1)}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

