import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, ActionSheetIOS, Alert, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Movie, UserMovie } from '../../types';
import { SPACING } from '../../constants/spacing';
import RatingBadge from '../ui/RatingBadge';

interface MovieListItemCompactProps {
  movie: Movie;
  userMovie: UserMovie;
  listType: 'watched' | 'bookmarked' | 'avoided';
  onPress: () => void;
  onRemove: () => void;
  onUpdateRating?: () => void;
  onMoveToList?: (targetList: 'watched' | 'bookmarked' | 'avoided') => void;
}

export default function MovieListItemCompact({
  movie,
  userMovie,
  listType,
  onPress,
  onRemove,
  onUpdateRating,
  onMoveToList,
}: MovieListItemCompactProps) {
  const { rating } = userMovie;
  const [menuVisible, setMenuVisible] = useState(false);

  const handleMenuPress = () => {
    if (Platform.OS === 'ios') {
      showIOSActionSheet();
    } else {
      setMenuVisible(true);
    }
  };

  const showIOSActionSheet = () => {
    const options: string[] = [];
    const callbacks: (() => void)[] = [];

    // Edit Rating (for watched movies, or bookmarked movies with a rating)
    if ((listType === 'watched' || (listType === 'bookmarked' && rating)) && onUpdateRating) {
      options.push('Edit Rating');
      callbacks.push(handleEditRating);
    }

    // Move to other lists (only for watched and avoided, not bookmarked)
    if (listType === 'avoided' && onMoveToList) {
      options.push('Move to Watched');
      callbacks.push(() => onMoveToList('watched'));
    }

    if (listType === 'watched' && onMoveToList) {
      options.push('Move to Avoided');
      callbacks.push(() => onMoveToList('avoided'));
    }

    // Remove/Unbookmark from list
    if (listType === 'bookmarked') {
      options.push('Unbookmark');
    } else {
      options.push('Remove from List');
    }
    callbacks.push(handleRemoveConfirmation);

    // Cancel
    options.push('Cancel');

    const destructiveButtonIndex = options.length - 2; // "Remove from List" or "Unbookmark"
    const cancelButtonIndex = options.length - 1;

    ActionSheetIOS.showActionSheetWithOptions(
      {
        options,
        destructiveButtonIndex,
        cancelButtonIndex,
        title: movie.title,
      },
      (buttonIndex) => {
        if (buttonIndex < callbacks.length) {
          callbacks[buttonIndex]();
        }
      }
    );
  };

  const handleEditRating = () => {
    if (!onUpdateRating) return;
    onUpdateRating();
  };

  const handleRemoveConfirmation = () => {
    const title = listType === 'bookmarked' ? 'Unbookmark Movie' : 'Remove Movie';
    const message = listType === 'bookmarked' 
      ? `Remove "${movie.title}" from your bookmarks?`
      : `Remove "${movie.title}" from ${listType} list?`;
    const buttonText = listType === 'bookmarked' ? 'Unbookmark' : 'Remove';
    
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: buttonText,
          style: 'destructive',
          onPress: onRemove,
        },
      ]
    );
  };

  const handleAndroidMenuAction = (action: string) => {
    setMenuVisible(false);
    setTimeout(() => {
      switch (action) {
        case 'editRating':
          handleEditRating();
          break;
        case 'moveToWatched':
          onMoveToList?.('watched');
          break;
        case 'moveToAvoided':
          onMoveToList?.('avoided');
          break;
        case 'remove':
          handleRemoveConfirmation();
          break;
      }
    }, 300);
  };

  return (
    <View>
      <TouchableOpacity
        onPress={onPress}
        className="bg-card border-b border-border/30 flex-row items-center"
        style={styles.container}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${movie.title}${rating ? `, your rating ${rating}` : ''}`}
        accessibilityHint="View movie details"
      >
      {/* Movie Title */}
      <View className="flex-1 mr-3">
        <Text className="text-text font-bodyMedium text-[15px]" numberOfLines={1}>
          {movie.title}
        </Text>
      </View>

      {/* User Rating (if available) */}
      {rating && (
        <View className="mr-3">
          <RatingBadge rating={rating} size="small" />
        </View>
      )}

      {/* More Options Button */}
      <TouchableOpacity
        onPress={(e) => {
          e.stopPropagation();
          handleMenuPress();
        }}
        className="p-2 -mr-2"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="More options"
        accessibilityHint="Open menu to edit or remove this movie"
      >
        <Ionicons name="ellipsis-vertical" size={20} color="#a3a3a3" />
      </TouchableOpacity>
    </TouchableOpacity>

    {/* Android Action Menu Modal */}
    {Platform.OS === 'android' && (
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          className="flex-1 bg-black/50 justify-end"
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View className="bg-card rounded-t-3xl">
            {/* Header */}
            <View className="p-4 border-b border-border/30">
              <Text className="text-text font-bodyBold text-lg" numberOfLines={2}>
                {movie.title}
              </Text>
            </View>

            {/* Menu Options */}
            <View className="pb-4">
              {/* Edit Rating (for watched movies, or bookmarked movies with a rating) */}
              {(listType === 'watched' || (listType === 'bookmarked' && rating)) && onUpdateRating && (
                <TouchableOpacity
                  className="px-4 py-4 border-b border-border/30"
                  onPress={() => handleAndroidMenuAction('editRating')}
                  activeOpacity={0.7}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="star-outline" size={20} color="#ffffff" />
                    <Text className="text-text text-base ml-3">Edit Rating</Text>
                  </View>
                </TouchableOpacity>
              )}

              {/* Move to Watched (only for avoided list) */}
              {listType === 'avoided' && onMoveToList && (
                <TouchableOpacity
                  className="px-4 py-4 border-b border-border/30"
                  onPress={() => handleAndroidMenuAction('moveToWatched')}
                  activeOpacity={0.7}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="checkmark-circle-outline" size={20} color="#ffffff" />
                    <Text className="text-text text-base ml-3">Move to Watched</Text>
                  </View>
                </TouchableOpacity>
              )}

              {/* Move to Avoided (only for watched list) */}
              {listType === 'watched' && onMoveToList && (
                <TouchableOpacity
                  className="px-4 py-4 border-b border-border/30"
                  onPress={() => handleAndroidMenuAction('moveToAvoided')}
                  activeOpacity={0.7}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="close-circle-outline" size={20} color="#ffffff" />
                    <Text className="text-text text-base ml-3">Move to Avoided</Text>
                  </View>
                </TouchableOpacity>
              )}

              {/* Remove/Unbookmark from List */}
              <TouchableOpacity
                className="px-4 py-4 border-b border-border/30"
                onPress={() => handleAndroidMenuAction('remove')}
                activeOpacity={0.7}
              >
                <View className="flex-row items-center">
                  <Ionicons name={listType === 'bookmarked' ? 'bookmark-outline' : 'trash-outline'} size={20} color="#ef4444" />
                  <Text className="text-error text-base ml-3">
                    {listType === 'bookmarked' ? 'Unbookmark' : 'Remove from List'}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Cancel */}
              <TouchableOpacity
                className="px-4 py-4"
                onPress={() => setMenuVisible(false)}
                activeOpacity={0.7}
              >
                <Text className="text-textSecondary text-base text-center">Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.listItemPadding,
    paddingVertical: SPACING.listItemGap,
  },
});
