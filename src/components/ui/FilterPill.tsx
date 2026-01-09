import React from 'react';
import { Text, TouchableOpacity } from 'react-native';

interface FilterPillProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  variant?: 'default' | 'add';
}

export default function FilterPill({
  label,
  selected,
  onPress,
}: FilterPillProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`rounded-full px-4 h-9 items-center justify-center ${
        selected ? 'bg-white' : 'bg-card border border-border'
      }`}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      accessibilityHint={selected ? "Tap to deselect" : "Tap to select"}
    >
      <Text
        className={`font-bodyMedium text-sm text-center ${
          selected ? 'text-background' : 'text-textSecondary'
        }`}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}
