import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FilterChipProps {
  label: string;
  isActive: boolean;
  onPress: () => void;
  testID?: string;
}

export function FilterChip({ label, isActive, onPress, testID }: FilterChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      testID={testID}
      className={`px-4 py-2 rounded-full flex-row items-center mr-3 ${
        isActive
          ? 'bg-primary border border-primary'
          : 'bg-transparent border border-border'
      }`}
    >
      <Text
        className={`text-sm font-bodyBold ${
          isActive ? 'text-background' : 'text-textSecondary'
        }`}
      >
        {label}
      </Text>
      <Ionicons
        name="chevron-down"
        size={16}
        color={isActive ? '#ffffff' : '#a3a3a3'}
        style={{ marginLeft: 4 }}
      />
    </TouchableOpacity>
  );
}
