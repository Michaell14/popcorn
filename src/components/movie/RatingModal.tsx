import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { sanitizeReview } from '../../utils/sanitization';

interface RatingModalProps {
  visible: boolean;
  movieTitle: string;
  onClose: () => void;
  onSubmit: (rating?: number, review?: string) => void;
}

export default function RatingModal({
  visible,
  movieTitle,
  onClose,
  onSubmit,
}: RatingModalProps) {
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [reviewText, setReviewText] = useState('');

  const handleSubmit = () => {
    // Sanitize review text before submitting
    const sanitizedReview = reviewText ? sanitizeReview(reviewText) : undefined;
    onSubmit(selectedRating || undefined, sanitizedReview);
    // Reset state
    setSelectedRating(null);
    setReviewText('');
  };

  const handleSkip = () => {
    onSubmit(undefined, undefined);
    // Reset state
    setSelectedRating(null);
    setReviewText('');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <TouchableOpacity
          className="flex-1 bg-black/70 justify-center items-center px-6"
          activeOpacity={1}
          onPress={onClose}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
            className="bg-card rounded-2xl p-6 w-full max-w-md"
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Header */}
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-text text-xl font-headingBold flex-1">
                  Rate this movie
                </Text>
                <TouchableOpacity onPress={onClose}>
                  <Ionicons name="close" size={24} color="#a3a3a3" />
                </TouchableOpacity>
              </View>

              {/* Movie Title */}
              <Text className="text-textSecondary text-sm mb-6" numberOfLines={2}>
                {movieTitle}
              </Text>

              {/* Star Rating */}
              <View className="mb-6">
                <Text className="text-textSecondary text-sm mb-3">
                  Your Rating
                </Text>
                <View className="flex-row justify-center items-center">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
                    <TouchableOpacity
                      key={star}
                      onPress={() => setSelectedRating(star)}
                      className="px-1"
                    >
                      <Ionicons
                        name={selectedRating && star <= selectedRating ? 'star' : 'star-outline'}
                        size={28}
                        color={selectedRating && star <= selectedRating ? '#fbbf24' : '#737373'}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                {selectedRating && (
                  <Text className="text-primary text-center mt-2 font-bodyBold">
                    {selectedRating}/10
                  </Text>
                )}
              </View>

              {/* Review Input */}
              <View className="mb-6">
                <Text className="text-textSecondary text-sm mb-2">
                  Review (Optional)
                </Text>
                <TextInput
                  value={reviewText}
                  onChangeText={setReviewText}
                  placeholder="Write your thoughts about this movie..."
                  placeholderTextColor="#737373"
                  multiline
                  maxLength={500}
                  numberOfLines={4}
                  className="bg-background rounded-lg p-3 text-text text-sm"
                  style={{ minHeight: 100, textAlignVertical: 'top' }}
                />
                <Text className="text-textTertiary text-xs mt-1 text-right">
                  {reviewText.length}/500
                </Text>
              </View>

              {/* Action Buttons */}
              <View className="flex-row gap-3">
                <TouchableOpacity
                  onPress={handleSkip}
                  className="flex-1 bg-background border border-border rounded-xl py-3"
                >
                  <Text className="text-textSecondary text-center font-bodyBold">
                    Skip
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSubmit}
                  className="flex-1 bg-primary rounded-xl py-3"
                >
                  <Text className="text-background text-center font-bodyBold">
                    Save
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
}
