import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { usePostComments, useAddComment } from '../hooks/useSocial';
import { useAuth } from '../contexts/AuthContext';
import { ActivityFeedItem } from '../components/social/ActivityFeedItem';
import { formatRelativeDate } from '../utils/formatting';
import type { PostComment } from '../types';
import { logger } from '../utils/logger';

type PostDetailsParams = {
  activityId: string;
};

type Props = NativeStackScreenProps<{ PostDetails: PostDetailsParams }, 'PostDetails'>;

export default function PostDetailsScreen({ route, navigation }: Props) {
  const { activityId } = route.params;
  const { userProfile } = useAuth();
  const userId = userProfile?.id || '';

  const [commentText, setCommentText] = useState('');

  const { data: comments = [], isLoading } = usePostComments(activityId);
  const { mutate: addComment, isPending: isSubmitting } = useAddComment(activityId, userId);

  const handleSubmitComment = () => {
    if (!commentText.trim()) return;

    if (!userId) {
      Alert.alert('Sign in required', 'Please sign in to comment');
      return;
    }

    addComment(commentText.trim(), {
      onSuccess: () => {
        setCommentText('');
      },
      onError: (error: any) => {
        Alert.alert('Error', 'Failed to post comment');
        logger.error('[PostDetails] Comment error:', error);
      },
    });
  };

  const renderComment = (comment: PostComment) => {
    const getUserInitials = () => {
      const name = comment.users?.display_name || comment.users?.username || 'U';
      const parts = name.split(' ');
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return name.substring(0, 2).toUpperCase();
    };

    return (
      <View key={comment.id} className="flex-row mb-4 px-4">
        {/* User Avatar */}
        <View className="mr-3">
          {comment.users?.avatar_url ? (
            <Image
              source={{ uri: comment.users.avatar_url }}
              className="w-8 h-8 rounded-full"
            />
          ) : (
            <View className="w-8 h-8 rounded-full bg-primary items-center justify-center">
              <Text className="text-background font-bold text-xs">
                {getUserInitials()}
              </Text>
            </View>
          )}
        </View>

        {/* Comment Content */}
        <View className="flex-1">
          <View className="flex-row items-center mb-1">
            <Text className="text-text font-semibold text-sm">
              {comment.users?.display_name || comment.users?.username || 'User'}
            </Text>
            <Text className="text-textTertiary text-xs ml-2">
              {formatRelativeDate(comment.created_at)}
            </Text>
          </View>
          <Text className="text-textSecondary text-sm leading-5">
            {comment.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-white/10">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="mr-3"
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-text text-lg font-bodyBold">Post</Text>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          {/* Comments Section */}
          <View className="mt-4">
            <Text className="text-text text-base font-bodyBold mb-3 px-4">
              Comments
            </Text>

            {isLoading ? (
              <View className="py-8 items-center">
                <ActivityIndicator size="large" color="#ffffff" />
              </View>
            ) : comments.length > 0 ? (
              comments.map(renderComment)
            ) : (
              <View className="py-8 items-center">
                <Ionicons name="chatbubbles-outline" size={48} color="#6b7280" />
                <Text className="text-textSecondary text-sm mt-3">
                  No comments yet
                </Text>
                <Text className="text-textTertiary text-xs mt-1">
                  Be the first to comment
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Fixed Comment Input */}
        <View className="border-t border-white/10 p-4 bg-card">
          <View className="flex-row items-center">
            {/* User Avatar */}
            <View className="mr-3">
              {userProfile?.avatar_url ? (
                <Image
                  source={{ uri: userProfile.avatar_url }}
                  className="w-8 h-8 rounded-full"
                />
              ) : (
                <View className="w-8 h-8 rounded-full bg-primary items-center justify-center">
                  <Text className="text-background font-bold text-xs">
                    {userProfile?.display_name?.[0]?.toUpperCase() || 'U'}
                  </Text>
                </View>
              )}
            </View>

            {/* Text Input */}
            <View className="flex-1 flex-row items-center bg-background rounded-full px-4 py-2 border border-white/10">
              <TextInput
                className="flex-1 text-textSecondary text-sm"
                placeholder="Add a comment..."
                placeholderTextColor="#6b7280"
                value={commentText}
                onChangeText={setCommentText}
                multiline
                maxLength={500}
                editable={!isSubmitting}
              />

              {/* Submit Button */}
              {commentText.trim().length > 0 && (
                <TouchableOpacity
                  onPress={handleSubmitComment}
                  disabled={isSubmitting}
                  activeOpacity={0.7}
                  className="ml-2"
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Ionicons name="send" size={20} color="#ffffff" />
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
