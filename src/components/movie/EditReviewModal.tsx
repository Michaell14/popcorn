import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUpdateActivityReview } from '../../hooks/useActivityFeed';
import { logger } from '../../utils/logger';

interface EditReviewModalProps {
  visible: boolean;
  activityId: string;
  userId: string;
  movieTitle: string;
  initialRating?: number;
  initialReview?: string;
  onClose: () => void;
}

export default function EditReviewModal({
  visible,
  activityId,
  userId,
  movieTitle,
  initialRating = 0,
  initialReview = '',
  onClose,
}: EditReviewModalProps) {
  const [rating, setRating] = useState(initialRating);
  const [review, setReview] = useState(initialReview);
  const { mutate: updateReview, isPending } = useUpdateActivityReview(activityId, userId);

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setRating(initialRating);
      setReview(initialReview);
    }
  }, [visible, initialRating, initialReview]);

  const handleSave = () => {
    if (rating < 1 || rating > 10) {
      Alert.alert('Invalid Rating', 'Please select a rating between 1 and 10');
      return;
    }

    updateReview(
      { rating, review },
      {
        onSuccess: () => {
          logger.debug('[EditReviewModal] Review updated successfully');
          Alert.alert('Success', 'Review updated');
          onClose();
        },
        onError: (error: any) => {
          Alert.alert('Error', 'Failed to update review');
          logger.error('[EditReviewModal] Update error:', error);
        },
      }
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView className="flex-1 bg-background">
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-border/30">
          <TouchableOpacity onPress={onClose} disabled={isPending}>
            <Text className="text-primary text-base">Cancel</Text>
          </TouchableOpacity>
          <Text className="text-text font-bodyBold text-lg">Edit Review</Text>
          <TouchableOpacity onPress={handleSave} disabled={isPending || rating < 1}>
            {isPending ? (
              <ActivityIndicator size="small" color="#fbbf24" />
            ) : (
              <Text
                className="text-primary text-base font-bodyBold"
                style={{ opacity: rating < 1 ? 0.5 : 1 }}
              >
                Save
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1 p-4">
          {/* Movie Title */}
          <View className="mb-6">
            <Text className="text-text font-bodyBold text-lg text-center" numberOfLines={2}>
              {movieTitle}
            </Text>
          </View>

          {/* Rating Selector */}
          <View className="mb-6">
            <Text className="text-text font-bodyBold mb-3">Rating</Text>
            <View className="flex-row flex-wrap">
              {Array.from({ length: 10 }).map((_, i) => {
                const value = i + 1;
                const isSelected = rating === value;

                return (
                  <TouchableOpacity
                    key={value}
                    onPress={() => setRating(value)}
                    className={`w-14 h-14 items-center justify-center rounded-lg mr-2 mb-2 ${
                      isSelected ? 'bg-primary' : 'bg-card'
                    }`}
                    activeOpacity={0.7}
                  >
                    <Text
                      className={`${
                        isSelected ? 'text-background font-bodyBold' : 'text-text'
                      } text-base`}
                    >
                      {value}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {rating > 0 && (
              <View className="flex-row items-center mt-2">
                <Ionicons name="star" size={20} color="#fbbf24" />
                <Text className="text-primary font-bodyBold text-lg ml-2">
                  {rating}/10
                </Text>
              </View>
            )}
          </View>

          {/* Review Text Input */}
          <View className="mb-6">
            <Text className="text-text font-bodyBold mb-2">Review (Optional)</Text>
            <TextInput
              value={review}
              onChangeText={setReview}
              placeholder="Share your thoughts about this movie..."
              placeholderTextColor="#737373"
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              className="bg-card text-text p-4 rounded-lg"
              style={{ minHeight: 150, maxHeight: 300 }}
              editable={!isPending}
            />
            <Text className="text-textTertiary text-xs mt-2">
              {review.length} characters
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
