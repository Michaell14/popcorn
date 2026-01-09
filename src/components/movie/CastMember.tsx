import React, { useState } from 'react';
import { View, Text, Image } from 'react-native';

const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

interface CastMemberProps {
  name: string;
  character: string;
  profilePath: string | null;
}

export default function CastMember({ name, character, profilePath }: CastMemberProps) {
  const [imageError, setImageError] = useState(false);

  const getInitials = (fullName: string) => {
    const parts = fullName.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return fullName.substring(0, 2).toUpperCase();
  };

  const profileUrl = profilePath
    ? `${TMDB_IMAGE_BASE_URL}/w185${profilePath}`
    : null;

  return (
    <View className="w-20 items-center">
      {/* Avatar */}
      <View className="w-16 h-16 rounded-full bg-card items-center justify-center overflow-hidden mb-2">
        {profileUrl && !imageError ? (
          <Image
            source={{ uri: profileUrl }}
            className="w-full h-full"
            onError={() => setImageError(true)}
          />
        ) : (
          <Text className="text-text font-bodyBold text-lg">
            {getInitials(name)}
          </Text>
        )}
      </View>

      {/* Name */}
      <Text className="text-text text-xs font-bodyMedium text-center" numberOfLines={2}>
        {name}
      </Text>

      {/* Character */}
      <Text className="text-textSecondary text-xs text-center mt-0.5" numberOfLines={1}>
        {character}
      </Text>
    </View>
  );
}
