import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActionSheetIOS,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Movie, UserMovie } from '../../types';
import { getPosterUrl, formatRuntime, formatReleaseDate } from '../../services/tmdb';
import { formatRelativeDate } from '../../utils/formatting';
import { SPACING } from '../../constants/spacing';

interface MovieListItemProps {
  movie: Movie;
  userMovie: UserMovie;
  listType: 'watched' | 'bookmarked' | 'avoided';
  onPress: () => void;
  onRemove: () => void;
  onUpdateRating?: (rating: number) => void;
  onMoveToList?: (targetList: 'watched' | 'bookmarked' | 'avoided') => void;
}

export default function MovieListItem({
  movie,
  userMovie,
  listType,
  onPress,
  onRemove,
  onUpdateRating,
  onMoveToList,
}: MovieListItemProps) {
  const { status, rating, watched_date, created_at } = userMovie;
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

    // Edit Rating (only for watched movies)
    if (listType === 'watched' && onUpdateRating) {
      options.push('Edit Rating');
      callbacks.push(handleEditRating);
    }

    // Move to other lists
    if (listType !== 'bookmarked' && onMoveToList) {
      options.push('Move to Bookmarked');
      callbacks.push(() => onMoveToList('bookmarked'));
    }

    if (listType !== 'watched' && onMoveToList) {
      options.push('Move to Watched');
      callbacks.push(() => onMoveToList('watched'));
    }

    if (listType !== 'avoided' && onMoveToList) {
      options.push('Move to Avoided');
      callbacks.push(() => onMoveToList('avoided'));
    }

    // Remove from list
    options.push('Remove from List');
    callbacks.push(handleRemoveConfirmation);

    // Cancel
    options.push('Cancel');

    const destructiveButtonIndex = options.length - 2; // "Remove from List"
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

    Alert.prompt(
      'Edit Rating',
      'Enter a rating from 1-10',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: (value) => {
            const numRating = parseFloat(value || '0');
            if (numRating >= 1 && numRating <= 10) {
              onUpdateRating(numRating);
            } else {
              Alert.alert('Invalid Rating', 'Please enter a number between 1 and 10');
            }
          },
        },
      ],
      'plain-text',
      rating?.toString() || ''
    );
  };

  const handleRemoveConfirmation = () => {
    Alert.alert(
      'Remove Movie',
      `Remove "${movie.title}" from ${listType} list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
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
        case 'moveToBookmarked':
          onMoveToList?.('bookmarked');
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
    <>
      <TouchableOpacity
        onPress={onPress}
        className="bg-card rounded-xl flex-row"
        style={styles.cardContainer}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${movie.title}, ${formatReleaseDate(movie.release_date)}`}
        accessibilityHint="View movie details"
      >
        {/* Poster */}
        <View className="rounded-lg overflow-hidden bg-card mr-3" style={styles.posterContainer}>
          {movie.poster_path ? (
            <Image
              source={{ uri: getPosterUrl(movie.poster_path, 'small') }}
              style={styles.posterImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.posterPlaceholder}>
              <Ionicons name="film-outline" size={24} color="#737373" />
            </View>
          )}
        </View>

        {/* Details */}
        <View className="flex-1">
          {/* Title */}
          <Text className="text-text font-bodyBold text-base" numberOfLines={2}>
            {movie.title}
          </Text>

          {/* Year | Runtime */}
          <Text className="text-textSecondary text-xs mt-1">
            {formatReleaseDate(movie.release_date)}
            {movie.runtime > 0 && ` | ${formatRuntime(movie.runtime)}`}
          </Text>

          {/* Genres */}
          {movie.genres && movie.genres.length > 0 && (
            <Text className="text-textSecondary text-xs mt-0.5" numberOfLines={1}>
              {movie.genres.slice(0, 2).join(', ')}
            </Text>
          )}

          {/* Status-specific info */}
          <View className="mt-2">
            {status === 'watched' && watched_date && (
              <Text className="text-textTertiary text-xs">
                Watched {formatRelativeDate(watched_date)}
              </Text>
            )}

            {status === 'bookmarked' && (
              <Text className="text-textTertiary text-xs">
                Added {formatRelativeDate(created_at)}
              </Text>
            )}

            {status === 'avoided' && created_at && (
              <Text className="text-textTertiary text-xs">
                Avoided {formatRelativeDate(created_at)}
              </Text>
            )}
          </View>
        </View>

        {/* Right side - Rating + Menu */}
        <View className="items-end justify-between ml-2" style={styles.rightColumn}>
          {/* Rating badge */}
          {rating && (
            <View className="bg-primary/10 px-2.5 py-1.5 rounded-full flex-row items-center">
              <Ionicons name="star" size={14} color="#fbbf24" />
              <Text className="text-text font-bodyBold text-sm ml-1">
                {rating}
              </Text>
            </View>
          )}

          {/* Three-dot menu */}
          <TouchableOpacity
            onPress={handleMenuPress}
            className="p-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="More options"
            accessibilityHint="Open menu to edit or remove this movie"
          >
            <Ionicons name="ellipsis-vertical" size={20} color="#a3a3a3" />
          </TouchableOpacity>
        </View>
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
                {/* Edit Rating */}
                {listType === 'watched' && onUpdateRating && (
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

                {/* Move to Bookmarked */}
                {listType !== 'bookmarked' && onMoveToList && (
                  <TouchableOpacity
                    className="px-4 py-4 border-b border-border/30"
                    onPress={() => handleAndroidMenuAction('moveToBookmarked')}
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-center">
                      <Ionicons name="bookmark-outline" size={20} color="#ffffff" />
                      <Text className="text-text text-base ml-3">Move to Bookmarked</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Move to Watched */}
                {listType !== 'watched' && onMoveToList && (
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

                {/* Move to Avoided */}
                {listType !== 'avoided' && onMoveToList && (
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

                {/* Remove from List */}
                <TouchableOpacity
                  className="px-4 py-4 border-b border-border/30"
                  onPress={() => handleAndroidMenuAction('remove')}
                  activeOpacity={0.7}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    <Text className="text-error text-base ml-3">Remove from List</Text>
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
    </>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    padding: SPACING.cardPadding,
    marginBottom: SPACING.cardMargin,
    marginHorizontal: SPACING.screenHorizontal,
  },
  posterContainer: {
    width: SPACING.posterWidth,
    height: SPACING.posterHeight,
    alignSelf: 'flex-start',
  },
  posterImage: {
    width: SPACING.posterWidth,
    height: SPACING.posterHeight,
  },
  posterPlaceholder: {
    width: SPACING.posterWidth,
    height: SPACING.posterHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightColumn: {
    minHeight: SPACING.posterHeight,
  },
});
