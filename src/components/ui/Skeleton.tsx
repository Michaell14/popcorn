import React, { useEffect, useRef } from 'react';
import { View, ViewStyle, StyleSheet, Animated, DimensionValue } from 'react-native';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
  testID?: string;
}

export function Skeleton({
  width = '100%',
  height = 20,
  borderRadius = 8,
  style,
  testID,
}: SkeletonProps) {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <View
      testID={testID}
      style={[
        { overflow: 'hidden' },
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#2a2a2a',
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          {
            backgroundColor: '#404040',
            opacity,
          },
        ]}
      />
    </View>
  );
}

// Movie Card Skeleton
export function MovieCardSkeleton() {
  return (
    <View className="mr-3">
      <Skeleton width={150} height={225} borderRadius={12} />
      <Skeleton width={150} height={16} borderRadius={8} style={{ marginTop: 8 }} />
      <Skeleton width={100} height={14} borderRadius={8} style={{ marginTop: 4 }} />
    </View>
  );
}

// Movie Detail Skeleton
export function MovieDetailSkeleton() {
  return (
    <View className="flex-1 bg-background">
      {/* Backdrop Skeleton */}
      <Skeleton width="100%" height={250} borderRadius={0} />

      {/* Content Skeleton */}
      <View className="px-4 py-6">
        {/* Title */}
        <Skeleton width="80%" height={32} borderRadius={8} />
        <Skeleton width="60%" height={20} borderRadius={8} style={{ marginTop: 8 }} />

        {/* Rating and Info */}
        <View className="flex-row mt-4">
          <Skeleton width={60} height={24} borderRadius={12} />
          <Skeleton width={80} height={24} borderRadius={12} style={{ marginLeft: 12 }} />
          <Skeleton width={70} height={24} borderRadius={12} style={{ marginLeft: 12 }} />
        </View>

        {/* Overview */}
        <Skeleton width="100%" height={16} borderRadius={8} style={{ marginTop: 24 }} />
        <Skeleton width="100%" height={16} borderRadius={8} style={{ marginTop: 8 }} />
        <Skeleton width="90%" height={16} borderRadius={8} style={{ marginTop: 8 }} />

        {/* Cast/Crew Section */}
        <View className="flex-row mt-4">
          <Skeleton width={80} height={120} borderRadius={8} />
          <View className="flex-1 ml-3">
            <Skeleton width="60%" height={16} borderRadius={8} />
            <Skeleton width="40%" height={14} borderRadius={8} style={{ marginTop: 8 }} />
          </View>
        </View>
      </View>
    </View>
  );
}

// Activity Feed Item Skeleton
export function ActivityFeedSkeleton() {
  return (
    <View className="border-b border-border/30 pb-4 mb-4">
      <View className="flex-row">
        {/* Avatar */}
        <Skeleton width={40} height={40} borderRadius={20} style={{ marginRight: 12 }} />

        {/* Content */}
        <View className="flex-1">
          {/* User info row */}
          <View className="flex-row justify-between mb-2">
            <Skeleton width="70%" height={15} borderRadius={8} />
            <Skeleton width={48} height={48} borderRadius={24} />
          </View>

          {/* Review text */}
          <Skeleton width="100%" height={15} borderRadius={8} style={{ marginBottom: 8 }} />
          <Skeleton width="85%" height={15} borderRadius={8} style={{ marginBottom: 8 }} />

          {/* Action buttons */}
          <View className="flex-row items-center gap-5 mb-1">
            <Skeleton width={50} height={20} borderRadius={8} />
            <Skeleton width={50} height={20} borderRadius={8} />
            <Skeleton width={24} height={20} borderRadius={8} />
          </View>

          {/* Timestamp */}
          <Skeleton width={80} height={12} borderRadius={8} />
        </View>
      </View>
    </View>
  );
}

// Activity Feed Skeleton List
export function ActivityFeedSkeletonList({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <ActivityFeedSkeleton key={index} />
      ))}
    </>
  );
}

export function MovieCardSkeletonList({ count = 5 }: { count?: number }) {
  return (
    <View className="flex-row">
      {Array.from({ length: count }).map((_, index) => (
        <MovieCardSkeleton key={index} />
      ))}
    </View>
  );
}
