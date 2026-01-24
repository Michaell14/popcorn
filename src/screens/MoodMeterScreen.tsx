import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MoodSelector from '../components/mood/MoodSelector';
import MoodPickerModal from '../components/mood/MoodPickerModal';
import FilterPill from '../components/ui/FilterPill';
import { MoodOption } from '../constants/moods';
import { generateRecommendations } from '../services/recommendations';
import { MovieRecommendation } from '../types/recommendation';
import { sanitizeCustomInstructions } from '../utils/sanitization';
import { logger } from '../utils/logger';

type MoodStackParamList = {
  MoodMeterMain: undefined;
  Suggestions: { recommendations: MovieRecommendation[] };
};

type MoodMeterScreenProps = {
  navigation: NativeStackNavigationProp<MoodStackParamList, 'MoodMeterMain'>;
};

export default function MoodMeterScreen({ navigation }: MoodMeterScreenProps) {
  // Mood state - no default selection
  const [currentMood, setCurrentMood] = useState<MoodOption | null>(null);
  const [desiredMood, setDesiredMood] = useState<MoodOption | null>(null);

  // Modal state
  const [showCurrentMoodPicker, setShowCurrentMoodPicker] = useState(false);
  const [showDesiredMoodPicker, setShowDesiredMoodPicker] = useState(false);

  // Filter state
  const [whoWith, setWhoWith] = useState<string[]>(['Friends']);
  const [customWhoWithOptions, setCustomWhoWithOptions] = useState<string[]>([]);
  const [rating, setRating] = useState<string[]>(['PG']);
  const [duration, setDuration] = useState<string[]>(['~2 hours']);
  const [type, setType] = useState<string[]>(['Popular hit']);

  // Custom option modal state
  const [showAddCustomModal, setShowAddCustomModal] = useState(false);
  const [customOptionInput, setCustomOptionInput] = useState('');

  // Custom instructions
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const maxChars = 500;

  // Loading state
  const [loading, setLoading] = useState(false);

  // Recommendations state
  const [recommendations, setRecommendations] = useState<MovieRecommendation[] | null>(null);

  const toggleWhoWith = (option: string) => {
    if (whoWith.includes(option)) {
      setWhoWith(whoWith.filter((w) => w !== option));
    } else {
      setWhoWith([...whoWith, option]);
    }
  };

  const toggleRating = (option: string) => {
    if (rating.includes(option)) {
      setRating(rating.filter((r) => r !== option));
    } else {
      setRating([...rating, option]);
    }
  };

  const toggleDuration = (option: string) => {
    if (duration.includes(option)) {
      setDuration(duration.filter((d) => d !== option));
    } else {
      setDuration([...duration, option]);
    }
  };

  const toggleType = (option: string) => {
    if (type.includes(option)) {
      setType(type.filter((t) => t !== option));
    } else {
      setType([...type, option]);
    }
  };

  const handleAddCustomOption = () => {
    const trimmedInput = customOptionInput.trim();
    if (!trimmedInput) {
      Alert.alert('Error', 'Please enter a valid option');
      return;
    }

    const allOptions = ['Myself', 'Friends', 'Partner', 'Family', ...customWhoWithOptions];
    if (allOptions.includes(trimmedInput)) {
      Alert.alert('Error', 'This option already exists');
      return;
    }

    setCustomWhoWithOptions([...customWhoWithOptions, trimmedInput]);
    setWhoWith([...whoWith, trimmedInput]);
    setCustomOptionInput('');
    setShowAddCustomModal(false);
  };

  const handleGenerate = async () => {
    // Validate form
    if (!currentMood || !desiredMood) {
      Alert.alert('Error', 'Please select both your current and desired mood');
      return;
    }

    // Create mood session object with sanitized custom instructions
    const sanitizedInstructions = sanitizeCustomInstructions(customInstructions);

    const moodSession = {
      current_mood: currentMood.value,
      desired_mood: desiredMood.value,
      who_with: whoWith,
      rating,
      duration,
      type,
      custom_instructions: sanitizedInstructions,
    };

    logger.debug('[MoodMeter] Mood Session:', moodSession);

    // Generate recommendations
    setLoading(true);
    try {
      const { data, error } = await generateRecommendations(moodSession);

      if (error || !data) {
        Alert.alert('Error', error || 'Failed to generate recommendations');
        return;
      }

      setRecommendations(data);
      logger.debug('[MoodMeter] Recommendations:', data);

      // Navigate to Suggestions screen
      navigation.navigate('Suggestions', {
        recommendations: data,
      });
    } catch (error: any) {
      logger.error('[MoodMeter] Error generating recommendations:', error);
      Alert.alert('Error', error.message || 'Failed to generate recommendations');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-background"
    >
      <ScrollView
        className="flex-1 px-4"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View className="mt-8 mb-6">
          <Text className="text-text text-2xl font-headingBold">
            Find Your Perfect Movie
          </Text>
          <Text className="text-textSecondary text-sm mt-1">
            Tell us your mood and preferences
          </Text>
        </View>

        {/* Mood Selector */}
        <MoodSelector
          currentMood={currentMood}
          desiredMood={desiredMood}
          onPressCurrentMood={() => setShowCurrentMoodPicker(true)}
          onPressDesiredMood={() => setShowDesiredMoodPicker(true)}
        />

        {/* Who are you with? */}
        <View className="mb-6">
          <Text className="text-text text-base mb-3 font-bodyBold">
            Who are you with?
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {['Myself', 'Friends', 'Partner', 'Family', ...customWhoWithOptions].map((option) => (
              <FilterPill
                key={option}
                label={option}
                selected={whoWith.includes(option)}
                onPress={() => toggleWhoWith(option)}
                selectedColor="#f9a8d4"
              />
            ))}
            <TouchableOpacity
              className="rounded-full px-4 h-9 bg-card border border-border/30 items-center justify-center"
              onPress={() => setShowAddCustomModal(true)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Add custom option"
              accessibilityHint="Add a custom option for who you're watching with"
            >
              <Ionicons name="add" size={20} color="#a3a3a3" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Rating */}
        <View className="mb-6">
          <Text className="text-text text-base mb-3 font-bodyBold">
            Rating
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {['G', 'PG', 'PG-13', 'R'].map((option) => (
              <FilterPill
                key={option}
                label={option}
                selected={rating.includes(option)}
                onPress={() => toggleRating(option)}
                selectedColor="#93c5fd"
              />
            ))}
          </View>
        </View>

        {/* How long */}
        <View className="mb-6">
          <Text className="text-text text-base mb-3 font-bodyBold">
            How long
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {['<90 mins', '~2 hours', '>2 hours'].map((option) => (
              <FilterPill
                key={option}
                label={option}
                selected={duration.includes(option)}
                onPress={() => toggleDuration(option)}
                selectedColor="#86efac"
              />
            ))}
          </View>
        </View>

        {/* Type */}
        <View className="mb-6">
          <Text className="text-text text-base mb-3 font-bodyBold">
            Type
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {['Hidden gem', 'Popular hit'].map((option) => (
              <FilterPill
                key={option}
                label={option}
                selected={type.includes(option)}
                onPress={() => toggleType(option)}
                selectedColor="#c4b5fd"
              />
            ))}
          </View>
        </View>

        {/* Custom Instructions */}
        <View className="mb-6">
          <Text className="text-text text-base mb-3 font-bodyBold">
            Custom instructions
          </Text>
          <View className="bg-card rounded-2xl border border-border/30 overflow-hidden">
            <TextInput
              className="text-text p-4"
              placeholder="I enjoy comedy movies, especially ones with quirky humor. I love clowns, circuses, or birthday party settings!"
              placeholderTextColor="#737373"
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              maxLength={maxChars}
              value={customInstructions}
              onChangeText={setCustomInstructions}
              style={{ minHeight: 120 }}
              accessible={true}
              accessibilityLabel="Custom instructions"
              accessibilityHint="Enter additional preferences for movie recommendations"
            />
            <View className="px-4 pb-3">
              <Text className="text-textSecondary text-xs text-right">
                {customInstructions.length}/{maxChars}
              </Text>
            </View>
          </View>
        </View>

        {/* Generate Button */}
        <TouchableOpacity
          onPress={handleGenerate}
          disabled={loading}
          className="rounded-2xl py-4 items-center mb-8"
          style={{ backgroundColor: '#93c5fd' }}
          activeOpacity={0.9}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Generate movie suggestions"
          accessibilityHint="Get personalized movie recommendations based on your mood"
          accessibilityState={{ disabled: loading }}
        >
          {loading ? (
            <ActivityIndicator color="#1a1a1a" />
          ) : (
            <View className="flex-row items-center">
              <Ionicons name="sparkles" size={24} color="#1a1a1a" />
              <Text className="text-background font-bodyBold text-lg ml-2">
                Generate Suggestions
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Mood Picker Modals */}
      <MoodPickerModal
        visible={showCurrentMoodPicker}
        onClose={() => setShowCurrentMoodPicker(false)}
        onSelectMood={(mood) => setCurrentMood(mood)}
        title="How are you feeling now?"
      />

      <MoodPickerModal
        visible={showDesiredMoodPicker}
        onClose={() => setShowDesiredMoodPicker(false)}
        onSelectMood={(mood) => setDesiredMood(mood)}
        title="How do you want to feel?"
      />

      {/* Add Custom Option Modal */}
      <Modal
        visible={showAddCustomModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowAddCustomModal(false)}
      >
        <Pressable
          className="flex-1 bg-black/50 items-center justify-center"
          onPress={() => setShowAddCustomModal(false)}
        >
          <Pressable className="bg-background rounded-2xl p-6 mx-6 w-4/5 max-w-sm">
            <Text className="text-text text-xl font-headingBold mb-4">
              Add Custom Option
            </Text>

            <Text className="text-textSecondary text-sm mb-2">
              Who are you watching with?
            </Text>

            <TextInput
              className="bg-card text-text rounded-lg px-4 py-3 border border-border mb-4"
              placeholder="e.g., Kids, Coworkers"
              placeholderTextColor="#737373"
              value={customOptionInput}
              onChangeText={setCustomOptionInput}
              autoFocus
              maxLength={20}
              accessible={true}
              accessibilityLabel="Custom option name"
              accessibilityHint="Enter who you're watching with"
            />

            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => {
                  setCustomOptionInput('');
                  setShowAddCustomModal(false);
                }}
                className="flex-1 bg-card border border-border rounded-lg py-3"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                accessibilityHint="Close modal without adding option"
              >
                <Text className="text-textSecondary text-center font-bodyBold">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleAddCustomOption}
                className="flex-1 bg-primary rounded-lg py-3"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Add option"
                accessibilityHint="Add this custom option to the list"
              >
                <Text className="text-background text-center font-bodyBold">
                  Add
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}
