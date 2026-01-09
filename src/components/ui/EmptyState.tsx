import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

interface EmptyStateProps {
  icon: string;
  title: string;
  message: string;
  actionText?: string;
  onActionPress?: () => void;
}

export default function EmptyState({
  icon,
  title,
  message,
  actionText,
  onActionPress,
}: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-6 py-12">
      <Text className="text-6xl mb-4">{icon}</Text>
      <Text className="text-text text-xl font-headingBold text-center mb-2">
        {title}
      </Text>
      <Text className="text-textSecondary text-center mb-6">
        {message}
      </Text>
      {actionText && onActionPress && (
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-lg"
          onPress={onActionPress}
        >
          <Text className="text-background font-bodyBold">
            {actionText}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
