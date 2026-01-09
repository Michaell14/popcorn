import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

interface SegmentedControlProps {
  options: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
  counts?: number[];
}

export default function SegmentedControl({
  options,
  selectedIndex,
  onChange,
  counts,
}: SegmentedControlProps) {
  return (
    <View className="flex-row bg-card rounded-lg p-1">
      {options.map((option, index) => {
        const isSelected = index === selectedIndex;
        const count = counts?.[index];

        return (
          <TouchableOpacity
            key={option}
            onPress={() => onChange(index)}
            className={`flex-1 py-2 px-3 rounded-lg items-center justify-center ${
              isSelected ? 'bg-tabActive' : 'bg-transparent'
            }`}
            activeOpacity={0.7}
          >
            <Text
              className={`text-sm font-bodyBold ${
                isSelected ? 'text-white' : 'text-textSecondary'
              }`}
              numberOfLines={1}
            >
              {option}
              {count !== undefined && ` ${count}`}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
