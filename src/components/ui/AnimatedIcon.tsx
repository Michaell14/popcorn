import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface AnimatedIconProps {
  name: IoniconsName;
  activeName?: IoniconsName;
  size?: number;
  color?: string;
  activeColor?: string;
  active?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  testID?: string;
}

export function AnimatedIcon({
  name,
  activeName,
  size = 24,
  color = '#ffffff',
  activeColor,
  active = false,
  onPress,
  disabled = false,
  testID,
}: AnimatedIconProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Trigger bounce animation when active state changes to true
  useEffect(() => {
    if (active) {
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1.3,
          friction: 3,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        useNativeDriver: true,
      }).start();
    }
  }, [active, scaleAnim]);

  const handlePress = () => {
    if (!disabled && onPress) {
      // Trigger immediate visual feedback
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 0.85,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1.3,
          friction: 3,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
      onPress();
    }
  };

  const iconName = active && activeName ? activeName : name;
  const iconColor = active && activeColor ? activeColor : color;

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled}
      activeOpacity={0.7}
      testID={testID}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Ionicons name={iconName} size={size} color={iconColor} />
      </Animated.View>
    </TouchableOpacity>
  );
}

// Specific Animated Icons for common use cases

interface AnimatedHeartProps {
  active: boolean;
  onPress: () => void;
  size?: number;
  disabled?: boolean;
}

export function AnimatedHeart({ active, onPress, size = 28, disabled = false }: AnimatedHeartProps) {
  return (
    <AnimatedIcon
      name="heart-outline"
      activeName="heart"
      size={size}
      color="#ffffff"
      activeColor="#ef4444"
      active={active}
      onPress={onPress}
      disabled={disabled}
      testID="animated-heart"
    />
  );
}

interface AnimatedBookmarkProps {
  active: boolean;
  onPress: () => void;
  size?: number;
  disabled?: boolean;
}

export function AnimatedBookmark({
  active,
  onPress,
  size = 28,
  disabled = false,
}: AnimatedBookmarkProps) {
  return (
    <AnimatedIcon
      name="bookmark-outline"
      activeName="bookmark"
      size={size}
      color="#ffffff"
      activeColor="#ffffff"
      active={active}
      onPress={onPress}
      disabled={disabled}
      testID="animated-bookmark"
    />
  );
}

interface AnimatedCheckProps {
  active: boolean;
  onPress: () => void;
  size?: number;
  disabled?: boolean;
}

export function AnimatedCheck({ active, onPress, size = 28, disabled = false }: AnimatedCheckProps) {
  return (
    <AnimatedIcon
      name="checkmark-circle-outline"
      activeName="checkmark-circle"
      size={size}
      color="#ffffff"
      activeColor="#ffffff"
      active={active}
      onPress={onPress}
      disabled={disabled}
      testID="animated-check"
    />
  );
}
