import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface RatingBadgeProps {
  rating: number;
  size?: 'small' | 'medium' | 'large';
}

export default function RatingBadge({ rating, size = 'medium' }: RatingBadgeProps) {
  // Get color based on rating score
  // All colors use Tailwind 300-level for consistent pastel aesthetic
  const getRatingColor = (score: number) => {
    if (score >= 8) {
      // Green for great ratings (8.0 - 10.0)
      return {
        bg: '#86efac',      // green-300 (pastel green)
        text: '#1a1a1a',    // Dark text
      };
    } else if (score >= 5) {
      // Yellow for okay ratings (5.0 - 7.9)
      return {
        bg: '#fcd34d',      // yellow-300 (pastel yellow)
        text: '#1a1a1a',    // Dark text
      };
    } else {
      // Red for poor ratings (0 - 4.9)
      return {
        bg: '#fca5a5',      // red-300 (pastel red)
        text: '#1a1a1a',    // Dark text
      };
    }
  };

  // Size configurations
  const sizeConfig = {
    small: {
      width: 32,
      height: 32,
      fontSize: 12,
    },
    medium: {
      width: 38,
      height: 38,
      fontSize: 13,
    },
    large: {
      width: 38,
      height: 38,
      fontSize: 13,
    },
  };

  const colors = getRatingColor(rating);
  const config = sizeConfig[size];

  return (
    <View
      style={[
        styles.container,
        {
          width: config.width,
          height: config.height,
          backgroundColor: colors.bg,
        },
      ]}
      accessible={true}
      accessibilityLabel={`Rating: ${rating.toFixed(1)} out of 10`}
      accessibilityRole="text"
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: config.fontSize,
            color: colors.text,
          },
        ]}
      >
        {rating.toFixed(1)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 9999, // Fully round
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3, // Android
  },
  text: {
    fontFamily: 'Satoshi-Bold',
    fontWeight: '700',
  },
});
