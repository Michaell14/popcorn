import React, { useState } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { getPosterUrl } from '../../services/tmdb';

interface MoviePosterProps {
  posterPath: string | null;
  size?: 'small' | 'medium' | 'large';
  title: string;
}

/**
 * Placeholder component shown when poster is missing or fails to load
 */
function PlaceholderPoster({ title }: { title?: string }) {
  return (
    <View 
      className="w-full bg-gray-800 items-center justify-center rounded-lg"
      style={{ aspectRatio: 2/3 }}
    >
      <View className="items-center justify-center">
        <Ionicons name="film-outline" size={48} color="#6b7280" />
        {title && (
          <Text 
            className="text-gray-500 text-xs text-center mt-2 px-2" 
            numberOfLines={2}
          >
            {title}
          </Text>
        )}
      </View>
    </View>
  );
}

export default function MoviePoster({ posterPath, size = 'large', title }: MoviePosterProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Handle null/undefined poster path
  if (!posterPath || hasError) {
    return <PlaceholderPoster title={title} />;
  }

  return (
    <View className="w-full rounded-lg overflow-hidden" style={{ aspectRatio: 2/3 }}>
      <Image
        source={{ uri: getPosterUrl(posterPath, size) }}
        style={{ width: '100%', height: '100%' }}
        contentFit="cover"
        transition={200}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
        accessibilityLabel={`${title} poster`}
      />

      {/* Loading state */}
      {isLoading && (
        <View className="absolute inset-0 items-center justify-center bg-gray-800">
          <ActivityIndicator size="large" color="#4ade80" />
        </View>
      )}
    </View>
  );
}

// Export placeholder for use in other components
export { PlaceholderPoster };
