import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MOOD_OPTIONS, MoodOption } from '../../constants/moods';

interface MoodPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectMood: (mood: MoodOption) => void;
  title: string;
}

export default function MoodPickerModal({
  visible,
  onClose,
  onSelectMood,
  title,
}: MoodPickerModalProps) {
  const handleSelectMood = (mood: MoodOption) => {
    onSelectMood(mood);
    onClose();
  };

  const renderMoodZone = (
    zoneName: string,
    moods: MoodOption[]
  ) => (
    <View key={zoneName} className="mb-6">
      <View className="flex-row flex-wrap gap-3">
        {moods.map((mood) => (
          <TouchableOpacity
            key={mood.value}
            onPress={() => handleSelectMood(mood)}
            style={{ backgroundColor: mood.color }}
            className="rounded-xl py-3 px-4 min-w-[70px] items-center"
          >
            <Text className="text-background font-bodyBold text-sm">
              {mood.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50">
        <Pressable className="flex-1" onPress={onClose} />

        <View className="bg-background rounded-t-3xl max-h-[80%]">
          {/* Header */}
          <View className="flex-row items-center justify-between p-6 border-b border-border">
            <Text className="text-text text-xl font-headingBold flex-1">
              {title}
            </Text>
            <TouchableOpacity onPress={onClose} className="ml-4">
              <Ionicons name="close" size={28} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Mood Grid */}
          <ScrollView className="p-6" showsVerticalScrollIndicator={false}>
            {renderMoodZone('Red Zone', MOOD_OPTIONS.red)}
            {renderMoodZone('Yellow Zone', MOOD_OPTIONS.yellow)}
            {renderMoodZone('Blue Zone', MOOD_OPTIONS.blue)}
            {renderMoodZone('Green Zone', MOOD_OPTIONS.green)}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
