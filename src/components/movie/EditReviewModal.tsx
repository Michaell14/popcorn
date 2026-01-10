import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  GestureResponderEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUpdateActivityReview } from '../../hooks/useActivityFeed';
import { sanitizeReview } from '../../utils/sanitization';
import { getRatingColors } from '../../utils/ratingColors';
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
  const [selectedRating, setSelectedRating] = useState<number | null>(initialRating || null);
  const [reviewText, setReviewText] = useState(initialReview);
  const { mutate: updateReview, isPending } = useUpdateActivityReview(activityId, userId);
  const sliderRef = useRef<View>(null);
  const sliderLayout = useRef({ x: 0, width: 0 });

  // Get colors based on current rating (using pastel 300-level colors)
  const colors = useMemo(() => {
    if (!selectedRating) return { background: '#fcd34d', text: '#1a1a1a' }; // Default yellow-300
    return getRatingColors(selectedRating);
  }, [selectedRating]);

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setSelectedRating(initialRating || null);
      setReviewText(initialReview);
    }
  }, [visible, initialRating, initialReview]);

  // Calculate rating from touch position
  const calculateRatingFromTouch = (pageX: number) => {
    const { x, width } = sliderLayout.current;
    if (width === 0) return null;
    
    const relativeX = pageX - x;
    const percentage = Math.max(0, Math.min(1, relativeX / width));
    const rating = Math.ceil(percentage * 10);
    return Math.max(1, Math.min(10, rating));
  };

  const handleSliderTouch = (event: GestureResponderEvent) => {
    if (isPending) return;
    const rating = calculateRatingFromTouch(event.nativeEvent.pageX);
    if (rating) setSelectedRating(rating);
  };

  const handleSave = () => {
    if (!selectedRating || selectedRating < 1 || selectedRating > 10) {
      Alert.alert('Invalid Rating', 'Please select a rating between 1 and 10');
      return;
    }

    // Sanitize review text before submitting
    const sanitizedReview = reviewText ? sanitizeReview(reviewText) : '';

    updateReview(
      { rating: selectedRating, review: sanitizedReview },
      {
        onSuccess: () => {
          logger.debug('[EditReviewModal] Review updated successfully');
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
            <View>
              {/* Header */}
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-text text-xl font-headingBold flex-1">
                  Edit Review
                </Text>
                <TouchableOpacity onPress={onClose} disabled={isPending}>
                  <Ionicons name="close" size={24} color="#a3a3a3" />
                </TouchableOpacity>
              </View>

              {/* Movie Title */}
              <Text className="text-textSecondary text-sm mb-6" numberOfLines={2}>
                {movieTitle}
              </Text>

              {/* Rating Slider */}
              <View className="mb-6">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-textSecondary text-sm">
                    Your Rating
                  </Text>
                  <View className="flex-row items-center">
                    <Ionicons name="star" size={18} color="#fbbf24" />
                    <Text className="text-primary text-xl font-headingBold ml-1">
                      {selectedRating || '-'}
                    </Text>
                    <Text className="text-textSecondary text-sm">/10</Text>
                  </View>
                </View>
                
                {/* Custom Slider Track - Draggable */}
                <View 
                  ref={sliderRef}
                  className="h-12 bg-background rounded-xl overflow-hidden flex-row"
                  onLayout={(event) => {
                    sliderRef.current?.measureInWindow((x, _y, width) => {
                      sliderLayout.current = { x, width };
                    });
                  }}
                  onStartShouldSetResponder={() => !isPending}
                  onMoveShouldSetResponder={() => !isPending}
                  onResponderGrant={handleSliderTouch}
                  onResponderMove={handleSliderTouch}
                  onResponderTerminationRequest={() => false}
                  onResponderRelease={() => {}}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => (
                    <View
                      key={value}
                      className="flex-1 items-center justify-center"
                      style={{
                        backgroundColor: selectedRating && value <= selectedRating
                          ? colors.background
                          : 'transparent',
                      }}
                    >
                      <Text
                        className="font-bodyBold text-sm"
                        style={{
                          color: selectedRating && value <= selectedRating
                            ? colors.text
                            : '#737373',
                        }}
                      >
                        {value}
                      </Text>
                    </View>
                  ))}
                </View>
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
                  editable={!isPending}
                />
                <Text className="text-textTertiary text-xs mt-1 text-right">
                  {reviewText.length}/500
                </Text>
              </View>

              {/* Action Buttons */}
              <View className="flex-row gap-3">
                <TouchableOpacity
                  onPress={onClose}
                  className="flex-1 bg-background border border-border rounded-xl py-3"
                  disabled={isPending}
                >
                  <Text className="text-textSecondary text-center font-bodyBold">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  className="flex-1 rounded-xl py-3"
                  disabled={isPending || !selectedRating}
                  style={{
                    backgroundColor: colors.background,
                    opacity: isPending || !selectedRating ? 0.5 : 1,
                  }}
                >
                  {isPending ? (
                    <ActivityIndicator size="small" color={colors.text} />
                  ) : (
                    <Text
                      className="text-center font-bodyBold"
                      style={{ color: colors.text }}
                    >
                      Save
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
}
