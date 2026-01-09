import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Movie, UserMovie } from '../../types';
import { formatRuntime, formatReleaseDate } from '../../services/tmdb';
import { formatRelativeDate } from '../../utils/formatting';

interface MovieDetailsBottomSheetProps {
  movie: Movie;
  userMovie: UserMovie;
  onViewDetails: () => void;
  onDelete?: () => void;
}

export default function MovieDetailsBottomSheet({
  movie,
  userMovie,
  onViewDetails,
  onDelete,
}: MovieDetailsBottomSheetProps) {
  const { status, rating, watched_date, created_at } = userMovie;

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      {/* Movie Title */}
      <Text className="text-text font-bodyBold text-xl mb-3">
        {movie.title}
      </Text>

      {/* Quick Info Row */}
      <View className="flex-row items-center mb-4 flex-wrap">
        <Text className="text-textSecondary text-sm">
          {formatReleaseDate(movie.release_date)}
        </Text>
        {movie.runtime > 0 && (
          <>
            <Text className="text-textTertiary mx-2">•</Text>
            <Text className="text-textSecondary text-sm">
              {formatRuntime(movie.runtime)}
            </Text>
          </>
        )}
        {movie.rating > 0 && (
          <>
            <Text className="text-textTertiary mx-2">•</Text>
            <View className="flex-row items-center">
              <Ionicons name="star" size={14} color="#fbbf24" />
              <Text className="text-yellow text-sm ml-1">
                {movie.rating.toFixed(1)}
              </Text>
            </View>
          </>
        )}
      </View>

      {/* Genres */}
      {movie.genres && movie.genres.length > 0 && (
        <View className="mb-4">
          <Text className="text-textSecondary text-xs font-bodyMedium mb-2">
            GENRES
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {movie.genres.map((genre, index) => (
              <View
                key={index}
                className="bg-background px-3 py-1.5 rounded-full"
              >
                <Text className="text-textSecondary text-xs">{genre}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Status-specific Info */}
      {status === 'watched' && (
        <View className="mb-4">
          <Text className="text-textSecondary text-xs font-bodyMedium mb-2">
            YOUR INFO
          </Text>
          <View className="bg-background rounded-lg p-3">
            {rating && (
              <View className="flex-row items-center mb-2">
                <Ionicons name="star" size={16} color="#fbbf24" />
                <Text className="text-primary text-base ml-2 font-bodyMedium">
                  Your rating: {rating}
                </Text>
              </View>
            )}
            {watched_date && (
              <View className="flex-row items-center">
                <Ionicons name="calendar-outline" size={16} color="#a3a3a3" />
                <Text className="text-textSecondary text-sm ml-2">
                  Watched {formatRelativeDate(watched_date)}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {status === 'bookmarked' && (
        <View className="mb-4">
          <View className="bg-background rounded-lg p-3">
            <View className="flex-row items-center">
              <Ionicons name="bookmark" size={16} color="#fbbf24" />
              <Text className="text-textSecondary text-sm ml-2">
                Added to bookmarks
              </Text>
            </View>
          </View>
        </View>
      )}

      {status === 'avoided' && created_at && (
        <View className="mb-4">
          <View className="bg-background rounded-lg p-3">
            <View className="flex-row items-center">
              <Ionicons name="close-circle" size={16} color="#ef4444" />
              <Text className="text-textSecondary text-sm ml-2">
                Avoided {formatRelativeDate(created_at)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View className="gap-3 mt-2">
        <TouchableOpacity
          onPress={onViewDetails}
          className="bg-primary rounded-lg py-3 flex-row items-center justify-center"
          activeOpacity={0.8}
        >
          <Ionicons name="information-circle-outline" size={20} color="#1a1a1a" />
          <Text className="text-background font-bodyBold text-base ml-2">
            View Full Details
          </Text>
        </TouchableOpacity>

        {onDelete && (
          <TouchableOpacity
            onPress={onDelete}
            className="bg-background rounded-lg py-3 flex-row items-center justify-center border border-red/30"
            activeOpacity={0.8}
          >
            <Ionicons name="trash-outline" size={20} color="#ef4444" />
            <Text className="text-red font-bodyMedium text-base ml-2">
              Remove from List
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}
