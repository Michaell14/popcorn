import React from 'react';
import { Text, TouchableOpacity } from 'react-native';

interface FilterPillProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  variant?: 'default' | 'add';
  selectedColor?: string; // Pastel color for selected state
}

export default function FilterPill({
  label,
  selected,
  onPress,
  selectedColor = '#ffffff', // Default to white
}: FilterPillProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`rounded-full px-4 h-9 items-center justify-center ${
        selected ? '' : 'bg-card border border-border/30'
      }`}
      style={selected ? { backgroundColor: selectedColor } : {}}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      accessibilityHint={selected ? "Tap to deselect" : "Tap to select"}
    >
      <Text
        className={`font-bodyBold text-sm text-center ${
          selected ? 'text-background' : 'text-textSecondary'
        }`}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}
