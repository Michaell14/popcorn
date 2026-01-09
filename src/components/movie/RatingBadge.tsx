import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface RatingBadgeProps {
  rating: number;
  type: 'tmdb' | 'match';
  size?: 'small' | 'medium';
}

export default function RatingBadge({ rating, type, size = 'medium' }: RatingBadgeProps) {
  const isSmall = size === 'small';

  const backgroundColor = type === 'tmdb' ? '#fbbf24' : '#ffffff';
  const displayText = type === 'tmdb'
    ? rating.toFixed(1)
    : `${Math.round(rating)}% Match`;

  return (
    <View
      style={{ backgroundColor }}
      className={`flex-row items-center ${isSmall ? 'px-2 py-1' : 'px-3 py-1.5'} rounded-full`}
    >
      {type === 'tmdb' && (
        <Ionicons
          name="star"
          size={isSmall ? 12 : 14}
          color="#1a1a1a"
          style={{ marginRight: 4 }}
        />
      )}
      <Text className={`text-background font-bodyBold ${isSmall ? 'text-xs' : 'text-sm'}`}>
        {displayText}
      </Text>
    </View>
  );
}
