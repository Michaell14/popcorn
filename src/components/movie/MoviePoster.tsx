import React, { useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { getPosterUrl } from '../../services/tmdb';

interface MoviePosterProps {
  posterPath: string | null;
  size?: 'small' | 'medium' | 'large';
  title: string;
}

export default function MoviePoster({ posterPath, size = 'large', title }: MoviePosterProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  if (!posterPath || hasError) {
    return (
      <View className="w-full bg-card items-center justify-center" style={{ aspectRatio: 2/3 }}>
        <Ionicons name="film-outline" size={64} color="#737373" />
      </View>
    );
  }

  return (
    <View className="w-full" style={{ aspectRatio: 2/3 }}>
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

      {isLoading && (
        <View className="absolute inset-0 items-center justify-center bg-card">
          <ActivityIndicator size="large" color="#4ade80" />
        </View>
      )}
    </View>
  );
}
