import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTrendingMovies } from '../../hooks/useMovies';
import { getPosterUrl } from '../../services/tmdb';

type NavigationProp = NativeStackNavigationProp<any>;

export function FeaturedMovies() {
  const navigation = useNavigation<NavigationProp>();
  const { data: trendingMovies = [], isLoading } = useTrendingMovies('week');

  const handleMoviePress = (movieId: number) => {
    navigation.navigate('MovieDetail', { movieId });
  };

  if (isLoading) {
    return (
      <View className="py-4">
        <Text className="text-text text-lg font-bodyBold mb-3 px-4">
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
      <Text className="text-text text-lg font-bodyBold mb-3 px-4">
        Featured Movies
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
      >
        {trendingMovies.slice(0, 8).map((movie) => (
          <TouchableOpacity
            key={movie.id}
            onPress={() => handleMoviePress(movie.id)}
            activeOpacity={0.8}
            className="mr-3"
            style={{ width: 140 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Featured movie: ${movie.title}`}
            accessibilityHint="View movie details"
          >
            {/* Movie Poster */}
            <View className="w-full h-52 rounded-xl overflow-hidden bg-card relative">
              {movie.poster_path ? (
                <Image
                  source={{ uri: getPosterUrl(movie.poster_path, 'medium') }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="w-full h-full items-center justify-center bg-card">
                  <Text className="text-textTertiary text-xs">No Poster</Text>
                </View>
              )}

              {/* Gradient overlay at bottom */}
              <LinearGradient
                colors={['transparent', 'transparent', 'rgba(0, 0, 0, 0.9)']}
                locations={[0, 0.5, 1]}
                className="absolute bottom-0 left-0 right-0"
                style={{ height: '60%', justifyContent: 'flex-end', padding: 8 }}
              >
                <Text
                  className="text-white text-sm font-bodyBold"
                  numberOfLines={2}
                >
                  {movie.title}
                </Text>
              </LinearGradient>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}
