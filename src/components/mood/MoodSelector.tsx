import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MoodOption } from '../../constants/moods';

interface MoodSelectorProps {
  currentMood: MoodOption | null;
  desiredMood: MoodOption | null;
  onPressCurrentMood: () => void;
  onPressDesiredMood: () => void;
}

export default function MoodSelector({
  currentMood,
  desiredMood,
  onPressCurrentMood,
  onPressDesiredMood,
}: MoodSelectorProps) {
  return (
    <View className="flex-row items-center gap-3 mb-8">
      {/* Current Mood Pill */}
      <TouchableOpacity
        onPress={onPressCurrentMood}
        style={{
          backgroundColor: currentMood?.color || '#2a2a2a',
        }}
        className="flex-1 rounded-2xl p-4"
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`Current mood: ${currentMood?.label || 'Not selected'}`}
        accessibilityHint="Select how you're feeling now"
      >
        <Text className={currentMood ? 'text-background/70 text-xs font-bodyMedium mb-1' : 'text-textSecondary text-xs font-bodyMedium mb-1'}>
          I'm feeling
        </Text>
        <Text className={currentMood ? 'text-background text-lg font-headingBold' : 'text-text text-lg font-headingBold'}>
          {currentMood?.label || 'Select'}
        </Text>
      </TouchableOpacity>

      {/* Arrow */}
      <Ionicons name="arrow-forward" size={24} color="#ffffff" />

      {/* Desired Mood Pill */}
      <TouchableOpacity
        onPress={onPressDesiredMood}
        style={{
          backgroundColor: desiredMood?.color || '#2a2a2a',
        }}
        className="flex-1 rounded-2xl p-4"
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`Desired mood: ${desiredMood?.label || 'Not selected'}`}
        accessibilityHint="Select how you want to feel"
      >
        <Text className={desiredMood ? 'text-background/70 text-xs font-bodyMedium mb-1' : 'text-textSecondary text-xs font-bodyMedium mb-1'}>
          I want to feel
        </Text>
        <Text className={desiredMood ? 'text-background text-lg font-headingBold' : 'text-text text-lg font-headingBold'}>
          {desiredMood?.label || 'Select'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
