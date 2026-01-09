import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Image } from 'expo-image';

interface UserAvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
  className?: string;
}

export default function UserAvatar({
  uri,
  name,
  size = 40,
  className = ''
}: UserAvatarProps) {
  const [hasError, setHasError] = useState(false);

  // Get initials from name
  const getInitials = () => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name[0].toUpperCase();
  };

  if (!uri || hasError) {
    // Show initials placeholder
    return (
      <View
        className={`items-center justify-center bg-primary/20 rounded-full ${className}`}
        style={{ width: size, height: size }}
      >
        <Text className="text-primary font-bodyBold" style={{ fontSize: size * 0.4 }}>
          {getInitials()}
        </Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={{ width: size, height: size }}
      className={`rounded-full ${className}`}
      contentFit="cover"
      transition={200}
      onError={() => setHasError(true)}
    />
  );
}
