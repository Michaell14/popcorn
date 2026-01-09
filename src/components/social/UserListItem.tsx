import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { User } from '../../types';

interface UserListItemProps {
  user: User;
}

type NavigationProp = NativeStackNavigationProp<any>;

export function UserListItem({ user }: UserListItemProps) {
  const navigation = useNavigation<NavigationProp>();

  const getUserInitials = () => {
    const name = user.display_name || user.username || 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const handlePress = () => {
    navigation.navigate('Profile', { userId: user.id });
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      className="flex-row items-center p-4 bg-card rounded-xl mb-2"
      activeOpacity={0.7}
    >
      {/* Avatar */}
      {user.avatar_url ? (
        <Image
          source={{ uri: user.avatar_url }}
          className="w-12 h-12 rounded-full"
        />
      ) : (
        <View className="w-12 h-12 rounded-full bg-primary items-center justify-center">
          <Text className="text-background font-bold text-base">
            {getUserInitials()}
          </Text>
        </View>
      )}

      {/* User Info */}
      <View className="flex-1 ml-3">
        <Text className="text-text font-semibold text-base">
          {user.display_name}
        </Text>
        <Text className="text-textSecondary text-sm">
          @{user.username}
        </Text>
        {user.bio && (
          <Text className="text-textTertiary text-xs mt-1" numberOfLines={1}>
            {user.bio}
          </Text>
        )}
      </View>

      {/* Chevron */}
      <View className="ml-2">
        <Text className="text-textSecondary text-xl">›</Text>
      </View>
    </TouchableOpacity>
  );
}
